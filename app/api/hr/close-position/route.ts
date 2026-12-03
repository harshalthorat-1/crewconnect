import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

function isAuthorizedHRUser(user: {
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}): boolean {
  const metaType = String(user.user_metadata?.account_type ?? '').toLowerCase();
  const metaRole = String(user.user_metadata?.role ?? '').toLowerCase();
  const email = (user.email ?? '').toLowerCase();
  return metaType === 'hr' || metaRole === 'hr' || email === 'hr.cc@gmail.com';
}

export async function POST(req: Request) {
  try {
    const serverClient = await createSupabaseServerClient();
    const {
      data: { user },
    } = await serverClient.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .single();

    if (!isAuthorizedHRUser(user) && profile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Only Corporate HR can record hiring closures (Close).' },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      companyId?: string;
      designationName?: string;
      closeQty?: number;
      note?: string;
    };

    const companyId = body.companyId?.trim() ?? '';
    const designationName = body.designationName?.trim() ?? '';
    const requestedClose = Math.floor(Number(body.closeQty) || 0);
    const note = body.note?.trim() ?? '';

    if (!companyId || !designationName || requestedClose <= 0) {
      return NextResponse.json(
        { error: 'Valid unit, designation, and close quantity (> 0) are required.' },
        { status: 400 }
      );
    }

    const { data: company } = await admin
      .from('companies')
      .select('id, name')
      .eq('id', companyId)
      .single();

    const { data: reqRows, error: fetchErr } = await admin
      .from('requirements')
      .select('id, designation_name, required_qty, fulfilled_qty, status, created_at')
      .eq('requester_company_id', companyId)
      .neq('status', 'Fulfilled')
      .order('created_at', { ascending: true });

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    }

    const matching = (reqRows ?? []).filter(
      (r) =>
        String(r.designation_name).toLowerCase() === designationName.toLowerCase() &&
        Number(r.required_qty) > Number(r.fulfilled_qty)
    );

    const totalOpen = matching.reduce(
      (sum, r) => sum + Math.max(0, Number(r.required_qty) - Number(r.fulfilled_qty)),
      0
    );

    if (totalOpen <= 0) {
      return NextResponse.json(
        { error: `No open positions found for ${designationName} at this unit.` },
        { status: 400 }
      );
    }

    if (requestedClose > totalOpen) {
      return NextResponse.json(
        { error: `Cannot close ${requestedClose}; only ${totalOpen} open positions remain.` },
        { status: 400 }
      );
    }

    let remainingToClose = requestedClose;
    for (const row of matching) {
      if (remainingToClose <= 0) break;
      const openHere = Number(row.required_qty) - Number(row.fulfilled_qty);
      const addHere = Math.min(openHere, remainingToClose);
      const newFulfilled = Number(row.fulfilled_qty) + addHere;
      const newStatus =
        newFulfilled >= Number(row.required_qty) ? 'Fulfilled' : 'Partially Fulfilled';

      const { error: updErr } = await admin
        .from('requirements')
        .update({ fulfilled_qty: newFulfilled, status: newStatus })
        .eq('id', row.id);

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 500 });
      }

      remainingToClose -= addHere;
    }

    const unitLabel = company?.name ?? 'Unit';
    const actorName = profile?.full_name || 'Corporate HR';
    const suffix = note ? ` (${note})` : '';

    await Promise.all([
      admin.from('notifications').insert({
        company_id: companyId,
        for_admin: false,
        title: 'Position Closed by HR',
        message: `${actorName} hired & closed ${requestedClose} ${designationName} position(s) for ${unitLabel}${suffix}.`,
        is_read: false,
      }),
      admin.from('activities').insert({
        actor: actorName,
        summary: `Closed ${requestedClose} ${designationName} position(s) for ${unitLabel}${suffix}`,
      }),
    ]);

    return NextResponse.json({
      ok: true,
      closedQty: requestedClose,
      remainingOpen: totalOpen - requestedClose,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to close position.' },
      { status: 500 }
    );
  }
}
