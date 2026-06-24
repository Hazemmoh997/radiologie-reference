import { supabaseAdmin, isAuthorized } from '../../../../lib/supabaseAdmin';

export async function PUT(request, { params }) {
  if (!isAuthorized(request)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }
  const { id } = await params;
  const body = await request.json();
  const { modality, title_ar, title_de, rows } = body;

  const { data, error } = await supabaseAdmin
    .from('cases')
    .update({ modality, title_ar, title_de, rows })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
  return Response.json(data);
}

export async function DELETE(request, { params }) {
  if (!isAuthorized(request)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }
  const { id } = await params;

  const { error } = await supabaseAdmin.from('cases').delete().eq('id', id);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
  return Response.json({ ok: true });
}
