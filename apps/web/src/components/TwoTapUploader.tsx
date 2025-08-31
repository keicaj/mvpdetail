'use client';
import { useState } from 'react';

export default function TwoTapUploader({ orderId, stageId }: { orderId: string; stageId: string }){
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const push = (m: string)=> setLog(l=>[m, ...l].slice(0,40));

  async function handleFile(file: File){
    setBusy(true);
    try{
      const r = await fetch('/api/media:init', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderId, stage_id: stageId, type: file.type.startsWith('video')?'video':'photo', mime: file.type, capture_time: new Date().toISOString() })
      });
      if(!r.ok) throw new Error('init failed');
      const { media_id, upload_url, storage_key } = await r.json();

      const put = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
      if(!put.ok) throw new Error('upload failed');

      await fetch('/api/media:uploaded', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ media_id, storage_key, mime: file.type })
      });
      push(`Wysłano: ${file.name}`);
    }catch(e:any){
      push(`Błąd: ${e.message}`);
    }finally{
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-800 p-4">
      <div className="flex items-center justify-between">
        <div className="font-medium">Uploader 2‑tap</div>
        <label className="inline-block cursor-pointer text-sm px-3 py-2 rounded-lg bg-white text-black">
          <input type="file" className="hidden" accept="image/*,video/*" onChange={(e)=>{ const f=e.target.files?.[0]; if(f) handleFile(f); }} />
          {busy ? 'Wysyłam…' : 'Wybierz plik'}
        </label>
      </div>
      <ul className="mt-3 space-y-1 text-xs text-zinc-400">
        {log.map((l,i)=> (<li key={i}>• {l}</li>))}
      </ul>
    </div>
  );
}
