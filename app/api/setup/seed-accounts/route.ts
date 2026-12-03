import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { SEEDED_ACCOUNTS } from '@/lib/auth/credentials';

export async function GET() {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  const hasServiceKey = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes('your-supabase-service-role-key')
  );

  if (!isConfigured) {
    return NextResponse.json({
      configured: false,
      hasServiceKey,
      schemaReady: false,
      seededCount: 0,
    });
  }

  try {
    const client = hasServiceKey
      ? createSupabaseAdminClient()
      : createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

    const { error: compErr } = await client.from('companies').select('id').limit(1);

    let seededCount = 0;
    if (hasServiceKey) {
      const { count } = await client
        .from('profiles')
        .select('*', { count: 'exact', head: true });
      seededCount = count ?? 0;
    }

    // PostgREST returns PGRST205 / 42P01 when table doesn't exist; RLS/empty table has no schema error
    const schemaMissing =
      compErr &&
      (compErr.code === 'PGRST205' ||
        compErr.code === '42P01' ||
        compErr.message.toLowerCase().includes('could not find the table') ||
        compErr.message.toLowerCase().includes('does not exist'));

    return NextResponse.json({
      configured: true,
      hasServiceKey,
      schemaReady: !schemaMissing,
      seededCount,
      schemaError: schemaMissing ? compErr.message : undefined,
    });
  } catch (err) {
    return NextResponse.json({
      configured: true,
      hasServiceKey,
      schemaReady: false,
      seededCount: 0,
      error: err instanceof Error ? err.message : 'Connection error',
    });
  }
}

export async function POST() {
  try {
    const admin = createSupabaseAdminClient();

    const { data: companies, error: compErr } = await admin
      .from('companies')
      .select('id, code, name');

    if (compErr) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Database schema not initialized. Run supabase/schema.sql in Supabase SQL Editor first.',
        },
        { status: 400 }
      );
    }

    const companyMap = new Map(
      (companies ?? []).map((c: { id: string; code: string; name: string }) => [c.code, c.id])
    );

    const { data: listRes } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
    const existingByEmail = new Map(
      (listRes?.users ?? []).map((u) => [u.email?.toLowerCase() ?? '', u.id])
    );

    const provisioned: Array<{ email: string; role: string; status: string }> = [];

    for (const acc of SEEDED_ACCOUNTS) {
      const lowerEmail = acc.email.toLowerCase();
      const lowerLegacy = acc.legacyEmail.toLowerCase();
      let userId = existingByEmail.get(lowerEmail);
      const legacyId = existingByEmail.get(lowerLegacy);

      if (!userId && legacyId) {
        // Migrate existing seeded account to the shorter @gmail.com email
        const { error: updErr } = await admin.auth.admin.updateUserById(legacyId, {
          email: acc.email,
          password: acc.password,
          email_confirm: true,
          user_metadata: {
            full_name: acc.fullName,
            role: acc.role,
            account_type: acc.accountType ?? acc.role,
          },
        });
        if (updErr) {
          return NextResponse.json({ ok: false, error: updErr.message }, { status: 500 });
        }
        userId = legacyId;
      }

      if (!userId) {
        const { data: created, error: createErr } = await admin.auth.admin.createUser({
          email: acc.email,
          password: acc.password,
          email_confirm: true,
          user_metadata: {
            full_name: acc.fullName,
            role: acc.role,
            account_type: acc.accountType ?? acc.role,
          },
        });
        if (createErr || !created.user) {
          return NextResponse.json(
            { ok: false, error: createErr?.message ?? `Failed creating ${acc.email}` },
            { status: 500 }
          );
        }
        userId = created.user.id;
      } else if (acc.accountType) {
        await admin.auth.admin.updateUserById(userId, {
          user_metadata: {
            full_name: acc.fullName,
            role: acc.role,
            account_type: acc.accountType,
          },
        });
      }

      const companyId = acc.companyCode ? companyMap.get(acc.companyCode) ?? null : null;

      const { error: profErr } = await admin.from('profiles').upsert(
        {
          id: userId,
          email: acc.email,
          full_name: acc.fullName,
          role: acc.role,
          company_id: companyId,
        },
        { onConflict: 'id' }
      );

      if (profErr) {
        return NextResponse.json({ ok: false, error: profErr.message }, { status: 500 });
      }

      provisioned.push({
        email: acc.email,
        role: acc.role,
        status: existingByEmail.has(lowerEmail) ? 'verified' : 'created',
      });
    }

    return NextResponse.json({ ok: true, provisioned });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Provisioning failed.' },
      { status: 500 }
    );
  }
}
