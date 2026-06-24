import { supabase } from '../../../lib/supabaseClient';
import { supabaseAdmin, isAuthorized } from '../../../lib/supabaseAdmin';

export async function GET() {
  const { data, error } = await supabase
    .from('cases')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  const grouped = { xray: [], mri: [], ct: [] };
  for (const row of data) {
    if (!grouped[row.modality]) grouped[row.modality] = [];
    grouped[row.modality].push({
      id: row.id,
      title: { ar: row.title_ar, de: row.title_de },
      rows: row.rows,
    });
  }
  return Response.json(grouped);
}

export async function POST(request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }
  const body = await request.json();
  const { modality, title_ar, title_de, rows } = body;

  if (!['xray', 'mri', 'ct'].includes(modality)) {
    return Response.json({ error: 'invalid modality' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('cases')
    .insert({ modality, title_ar, title_de, rows })
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
  return Response.json(data);
}
