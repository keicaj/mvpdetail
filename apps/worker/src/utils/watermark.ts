import sharp from 'sharp';

export async function applyWatermark(input: Buffer){
  const text = process.env.WATERMARK_TEXT;
  const base = sharp(input);
  const { width=1000 } = await base.metadata();
  const wmRatio = 0.03;
  if (text) {
    const svg = Buffer.from(`<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='200'>
      <text x='98%' y='70%' text-anchor='end' font-family='Arial' font-size='${Math.round(width*wmRatio)}' fill='rgba(255,255,255,0.7)'>${text}</text>
    </svg>`);
    return base.composite([{ input: svg, gravity: 'southeast' }]).toBuffer();
  }
  return input;
}
