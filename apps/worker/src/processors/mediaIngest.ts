import { pool } from '../db';
export default async function mediaIngest(job: any){
  const { media_id } = job.data;
  await pool.query(`update media set transcode='processing' where id=$1`, [media_id]);
}
