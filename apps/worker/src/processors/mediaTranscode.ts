
import { pool } from '../db';
import { getObjectStream, putObject } from '../s3';
import { transcodeToMp4 } from '../utils/video';

export default async function mediaTranscode(job: any){
  const { media_id, bucket, key, destPrefix } = job.data;
  const cdn = process.env.PUBLIC_CDN_BASE?.replace(/\/$/, '') || '';

  const st = await pool.query(`select mime from media where id=$1`, [media_id]);
  if(st.rowCount===0) throw new Error('media not found');

  const stream = await getObjectStream(bucket, key);
  const parts: Buffer[] = []; for await (const c of stream) parts.push(c as Buffer);
  const input = Buffer.concat(parts);

  const mp4 = await transcodeToMp4(input, parseInt(process.env.VIDEO_MAX_H || '1080', 10));
  const pubKey = `${destPrefix}.mp4`;
  await putObject(bucket, pubKey, mp4, 'video/mp4');

  await pool.query(`update media set url_public=$1, transcode='done' where id=$2`, [pubKey, media_id]);
  return { url: `${cdn}/${pubKey}` };
}
