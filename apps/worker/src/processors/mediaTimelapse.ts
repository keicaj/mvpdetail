
export default async function mediaTimelapse(job: any){
  const { stage_id } = job.data;
  // TODO: collect media for the stage and build a 30-120s timelapse with ffmpeg
  return { ok: true, stage_id };
}
