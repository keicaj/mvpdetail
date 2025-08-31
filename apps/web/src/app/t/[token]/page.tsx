async function fetchOrder(token: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || ''}/api/public/orders/${token}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Order not found');
  return res.json();
}

function StagePill({ name, status, progress }: { name: string; status: string; progress: number }) {
  const color = status === 'DONE' ? 'bg-emerald-500' : status === 'ACTIVE' ? 'bg-blue-500' : 'bg-zinc-700';
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-full text-white ${color}`}>
      <span className="text-sm font-medium">{name}</span>
      <span className="text-xs opacity-80">{progress ?? 0}%</span>
    </div>
  );
}

export default async function PublicOrderPage({ params }: any) {
  const { token } = params;
  const data = await fetchOrder(token);
  const cdn = process.env.NEXT_PUBLIC_CDN_BASE || '';
  const media = (data.media || []).slice().reverse();

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Status zlecenia</h1>
          <div className="text-right text-sm opacity-80">
            <div>ETA: {data.eta ? new Date(data.eta).toLocaleString() : '—'}</div>
            <div className="uppercase tracking-wide text-xs">{data.status}</div>
          </div>
        </header>

        <section className="mt-6 flex flex-wrap gap-2">
          {(data.stages || []).map((s: any) => (
            <StagePill key={s.id} name={s.name} status={s.status} progress={s.progress ?? 0} />
          ))}
        </section>

        <section className="mt-8">
          <h2 className="text-lg mb-3 font-medium">Galeria</h2>
          {media.length === 0 ? (
            <div className="text-sm opacity-70">Brak materiałów jeszcze. Odśwież za chwilę.</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {media.map((m: any) => {
                const isPhoto = m.type === 'photo' || (typeof m.url === 'string' && m.url.match(/\.(jpg|jpeg|png|webp)$/i));
                const url = m.url?.startsWith('http') ? m.url : `${cdn}/${m.url}`;
                return (
                  <div key={m.id} className="relative aspect-square overflow-hidden rounded-xl bg-zinc-900">
                    {isPhoto ? (
                      <img src={url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <video src={url} className="h-full w-full object-cover" controls />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
