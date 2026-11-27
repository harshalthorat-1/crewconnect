import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      fullName?: string;
      companyName?: string;
      location?: string;
    };

    const email = body.email?.trim().toLowerCase() ?? '';
    const password = body.password ?? '';
    const fullName = body.fullName?.trim() ?? '';
    const companyName = body.companyName?.trim() ?? '';
    const location = body.location?.trim() ?? '';

    if (!email || !password || password.length < 6 || !fullName || !companyName || !location) {
      return NextResponse.json(
        { ok: false, error: 'All fields are required (password minimum 6 characters).' },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();

    // Create auth user
    const { data: createdUser, error: userErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role: 'manager' },
    });

    if (userErr || !createdUser.user) {
      return NextResponse.json(
        { ok: false, error: userErr?.message ?? 'Could not create manager account.' },
        { status: 400 }
      );
    }

    const slug = `${companyName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString(36)}`;

    const { data: company, error: compErr } = await admin
      .from('companies')
      .insert({
        code: slug,
        name: companyName,
        location,
        is_active: true,
      })
      .select('id')
      .single();

    if (compErr || !company) {
      await admin.auth.admin.deleteUser(createdUser.user.id);
      return NextResponse.json(
        { ok: false, error: compErr?.message ?? 'Could not create company.' },
        { status: 500 }
      );
    }

    const { error: profErr } = await admin.from('profiles').insert({
      id: createdUser.user.id,
      email,
      full_name: fullName,
      role: 'manager',
      company_id: company.id,
    });

    if (profErr) {
      await admin.from('companies').delete().eq('id', company.id);
      await admin.auth.admin.deleteUser(createdUser.user.id);
      return NextResponse.json({ ok: false, error: profErr.message }, { status: 500 });
    }

    await admin.from('activities').insert({
      actor: companyName,
      summary: `Manager ${fullName} registered ${companyName} (${location})`,
    });

    return NextResponse.json({ ok: true, userId: createdUser.user.id, companyId: company.id });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Registration failed.' },
      { status: 500 }
    );
  }
}
