import TwoTapUploader from '@/components/TwoTapUploader';

export default function DevUploaderPage({ params }: any){
  const { orderId, stageId } = params;
  return (
    <div className="min-h-screen bg-black text-white p-6">
      <h1 className="text-xl font-semibold mb-4">Dev Uploader</h1>
      <TwoTapUploader orderId={orderId} stageId={stageId} />
      <p className="mt-4 opacity-70 text-sm">Podmień na docelowy edytor zlecenia w panelu.</p>
    </div>
  );
}
