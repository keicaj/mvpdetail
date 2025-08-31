import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';

export const s3 = new S3Client({
  region: process.env.S3_REGION || 'us-east-1',
  endpoint: process.env.S3_ENDPOINT,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY!,
    secretAccessKey: process.env.S3_SECRET_KEY!,
  },
});

export async function getObjectStream(Bucket: string, Key: string){
  const res = await s3.send(new GetObjectCommand({ Bucket, Key }));
  return res.Body as Readable;
}

export async function putObject(Bucket: string, Key: string, Body: Buffer, ContentType: string){
  await s3.send(new PutObjectCommand({ Bucket, Key, Body, ContentType }));
}
