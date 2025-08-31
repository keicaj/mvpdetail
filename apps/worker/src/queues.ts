import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';

export const connection = new IORedis(process.env.REDIS_URL!);

export const qIngest = new Queue('media.ingest', { connection });
export const qProcess = new Queue('media.process', { connection });
export const qTranscode = new Queue('media.transcode', { connection });
export const qTimelapse = new Queue('media.timelapse', { connection });

export { Worker };
