import sharp from 'sharp';

export async function resizeWebp(input: Buffer, maxSide: number){
  const img = sharp(input).rotate();
  const meta = await img.metadata();
  const width = meta.width || maxSide;
  const height = meta.height || maxSide;
  const scale = Math.min(maxSide / Math.max(width, height), 1);
  return img.resize({ width: Math.round(width * scale) }).webp({ quality: 82 }).toBuffer();
}

export async function thumbnail(input: Buffer, side: number){
  return sharp(input).resize(side, side, { fit: 'cover' }).webp({ quality: 80 }).toBuffer();
}
