
import { pool } from '../db';
import { getObjectStream, putObject } from '../s3';
import { resizeWebp, thumbnail } from '../utils/image';
import { applyWatermark } from '../utils/watermark';

export default async function mediaProcess(job: any){
  const { media_id, bucket, key, destPrefix } = job.data as { media_id: string; bucket: string; key: string; destPrefix: string };
  const cdn = process.env.PUBLIC_CDN_BASE?.replace(/\/$/, '') || '';

  const { rows } = await pool.query(`select mime from media where id=$1`, [media_id]);
  if(rows.length===0) throw new Error('media not found');
  const mime = rows[0].mime as string;

  const stream = await getObjectStream(bucket, key);
  const chunks: Buffer[] = []; for await (const c of stream) chunks.push(c as Buffer);
  const original = Buffer.concat(chunks);

  if (!mime.startsWith('image/')) {
    // only images here; videos go to transcode queue
    return 'skip';
  }

  const maxSide = parseInt(process.env.MAX_IMAGE_SIDE || '2560', 10);
  const thSide = parseInt(process.env.THUMB_SIDE || '512', 10);
  const webp = await resizeWebp(original, maxSide);
  const water = await applyWatermark(webp);
  const thumb = await thumbnail(water, thSide);

  const pubKey = `${destPrefix}.webp`;
  const thKey  = `${destPrefix}.thumb.webp`;
  await putObject(bucket, pubKey, water, 'image/webp');
  await putObject(bucket, thKey, thumb, 'image/webp');

  await pool.query(`update media set url_public=$1, transcode='done' where id=$2`, [pubKey, media_id]);
  return { url: `${cdn}/${pubKey}` };
}
