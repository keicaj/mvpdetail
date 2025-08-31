import ffmpeg from 'fluent-ffmpeg';
import { tmpdir } from 'os';
import { join } from 'path';
import { createWriteStream, readFileSync } from 'fs';

export async function transcodeToMp4(inputBuffer: Buffer, maxH = 1080){
  const inPath = join(tmpdir(), `in-${Date.now()}.bin`);
  const outPath = join(tmpdir(), `out-${Date.now()}.mp4`);
  await new Promise<void>((resolve, reject)=>{
    const ws = createWriteStream(inPath);
    ws.on('finish', resolve); ws.on('error', reject);
    ws.end(inputBuffer);
  });
  return new Promise<Buffer>((resolve, reject)=>{
    ffmpeg(inPath)
      .videoCodec('libx264')
      .size(f'?x{maxH}')
      .outputOptions(['-preset veryfast','-crf 23','-pix_fmt yuv420p'])
      .on('end', ()=>{
        const buf = readFileSync(outPath);
        resolve(buf);
      })
      .on('error', reject)
      .save(outPath);
  });
}
