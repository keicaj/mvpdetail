
import { Worker } from './queues';
import { connection } from './queues';
import mediaIngest from './processors/mediaIngest';
import mediaProcess from './processors/mediaProcess';
import mediaTranscode from './processors/mediaTranscode';
import mediaTimelapse from './processors/mediaTimelapse';

new Worker('media.ingest', mediaIngest as any, { connection });
new Worker('media.process', mediaProcess as any, { connection });
new Worker('media.transcode', mediaTranscode as any, { connection });
new Worker('media.timelapse', mediaTimelapse as any, { connection });

console.log('Workers running...');
