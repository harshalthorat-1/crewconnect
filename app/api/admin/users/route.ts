import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'admin') return null;
  return user;
}

export async function GET() {
  const caller = await requireAdmin();
  if (!caller) {
    return NextResponse.json({ ok: false, error: 'Admin access required.' }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('profiles')
    .select('id, email, full_name, role, company_id, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, users: data ?? [] });
}

export async function POST(request: Request) {
  const caller = await requireAdmin();
  if (!caller) {
    return NextResponse.json({ ok: false, error: 'Admin access required.' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      fullName?: string;
      role?: 'admin' | 'manager';
      companyId?: string;
    };

    const email = body.email?.trim().toLowerCase() ?? '';
    const password = body.password ?? '';
    const fullName = body.fullName?.trim() ?? '';
    const role = body.role === 'admin' ? 'admin' : 'manager';
    const companyId = role === 'manager' ? body.companyId : null;

    if (!email || password.length < 6 || !fullName) {
      return NextResponse.json(
        { ok: false, error: 'Email, full name, and password (6+ chars) are required.' },
        { status: 400 }
      );
    }
    if (role === 'manager' && !companyId) {
      return NextResponse.json(
        { ok: false, error: 'Select a company for manager accounts.' },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role },
    });

    if (createErr || !created.user) {
      return NextResponse.json(
        { ok: false, error: createErr?.message ?? 'Failed to create user.' },
        { status: 400 }
      );
    }

    const { error: profErr } = await admin.from('profiles').insert({
      id: created.user.id,
      email,
      full_name: fullName,
      role,
      company_id: companyId,
    });

    if (profErr) {
      await admin.auth.admin.deleteUser(created.user.id);
      return NextResponse.json({ ok: false, error: profErr.message }, { status: 500 });
    }

    await admin.from('activities').insert({
      actor: 'Admin',
      summary: `Created ${role} login for ${fullName} (${email})`,
    });

    return NextResponse.json({ ok: true, userId: created.user.id });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to create user.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const caller = await requireAdmin();
  if (!caller) {
    return NextResponse.json({ ok: false, error: 'Admin access required.' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      userId?: string;
      email?: string;
      password?: string;
      fullName?: string;
    };

    const userId = body.userId?.trim() ?? '';
    const email = body.email?.trim().toLowerCase() ?? '';
    const password = body.password ?? '';
    const fullName = body.fullName?.trim() ?? '';

    if (!userId || !email || !fullName) {
      return NextResponse.json(
        { ok: false, error: 'User ID, email, and full name are required.' },
        { status: 400 }
      );
    }
    if (password && password.length < 6) {
      return NextResponse.json(
        { ok: false, error: 'New password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    const updatePayload: {
      email: string;
      email_confirm: boolean;
      user_metadata: { full_name: string };
      password?: string;
    } = {
      email,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    };
    if (password) {
      updatePayload.password = password;
    }

    const { error: authErr } = await admin.auth.admin.updateUserById(userId, updatePayload);
    if (authErr) {
      return NextResponse.json({ ok: false, error: authErr.message }, { status: 400 });
    }

    const { error: profErr } = await admin
      .from('profiles')
      .update({ email, full_name: fullName })
      .eq('id', userId);

    if (profErr) {
      return NextResponse.json({ ok: false, error: profErr.message }, { status: 500 });
    }

    await admin.from('activities').insert({
      actor: 'Admin',
      summary: `Updated login credentials for ${fullName} (${email})`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to update user.' },
      { status: 500 }
    );
  }
}
