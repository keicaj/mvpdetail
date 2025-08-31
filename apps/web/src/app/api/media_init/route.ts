import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { pool } from '@/lib/db';
import { presignPut } from '@/lib/s3';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { order_id, stage_id, type, mime, capture_time } = body ?? {};
  if (!order_id || !stage_id || !type || !mime) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  const client = await pool.connect();
  try {
    const { rows: st } = await client.query(
      `select s.id, s.order_id, o.workshop_id from stage s join "order" o on o.id=s.order_id where s.id=$1 and o.id=$2`,
      [stage_id, order_id]
    );
    if (st.length === 0) return NextResponse.json({ error: 'Stage not found' }, { status: 404 });

    const media_id = randomUUID();
    const ext = mime.includes('jpeg') ? 'jpg' : mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'bin';
    const key = `workshops/${st[0].workshop_id}/orders/${order_id}/stages/${stage_id}/media/${media_id}.${ext}`;

    await client.query(
      `insert into media (id, workshop_id, order_id, stage_id, type, mime, url_original, transcode, created_at)
       values ($1,$2,$3,$4,$5,$6,$7,'queued', now())`,
      [media_id, st[0].workshop_id, order_id, stage_id, type, mime, key]
    );

    const upload_url = await presignPut({
      bucket: process.env.S3_BUCKET!,
      key,
      contentType: mime,
    });

    return NextResponse.json({ media_id, upload_url, storage_key: key });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  } finally {
    client.release();
  }
}
