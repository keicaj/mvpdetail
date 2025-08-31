import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis(process.env.REDIS_URL!);
const qProcess = new Queue('media.process', { connection });
const qTranscode = new Queue('media.transcode', { connection });

export async function POST(req: NextRequest){
  const { media_id, storage_key, mime } = await req.json();
  if(!media_id || !storage_key || !mime) return NextResponse.json({ error: 'missing' }, { status: 400 });

  const { rows } = await pool.query(`select id from media where id=$1`, [media_id]);
  if (rows.length===0) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const bucket = process.env.S3_BUCKET!;
  const destPrefix = storage_key.replace(/\.[^.]+$/, '');

  if (mime.startsWith('image/')) {
    await qProcess.add('img', { media_id, bucket, key: storage_key, destPrefix });
  } else if (mime.startsWith('video/')) {
    await qTranscode.add('vid', { media_id, bucket, key: storage_key, destPrefix });
  }
  return NextResponse.json({ ok: true });
}
