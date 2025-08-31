import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function GET(_req: NextRequest, { params }: { params: { token: string } }) {
  const token = params.token;
  const client = await pool.connect();
  try {
    const { rows } = await client.query(
      `select id, status::text as status, eta,
        (select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'status', s.status::text, 'progress', s.progress))
          from stage s where s.order_id=o.id order by s.order_index) as stages,
        (select jsonb_agg(jsonb_build_object('id', m.id, 'type', m.type::text, 'url', m.url_public, 'stage_id', m.stage_id))
          from media m where m.order_id=o.id and m.url_public is not null) as media,
        (select jsonb_build_array()) as checklist,
        (select jsonb_build_array()) as invoices
       from "order" o
       where o.secret_token=$1 and (o.secret_expires_at is null or o.secret_expires_at > now())
       limit 1`,
      [token]
    );
    if (rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  } finally {
    client.release();
  }
}
