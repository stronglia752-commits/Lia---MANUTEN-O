import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useUrls } from '@/lib/fotos';

interface GaleriaProps {
  fotos: string[];
  titulo?: string;
  onRemove?: (index: number) => void;
}

// Miniaturas; tocar em uma abre a foto em tela cheia, com zoom.
export default function Galeria({ fotos, titulo = 'Foto', onRemove }: GaleriaProps) {
  const urls = useUrls(fotos);
  const [aberta, setAberta] = useState<number | null>(null);

  return (
    <>
      <div className="flex flex-wrap gap-2.5">
        {urls.map((url, i) => (
          <div key={fotos[i].slice(-60) + i} className="relative">
            <button type="button" onClick={() => setAberta(i)} title="Ampliar foto" className="block cursor-zoom-in">
              {url ? (
                <img src={url} alt={`${titulo} ${i + 1}`} className="w-24 h-24 object-cover rounded-lg border border-[#D8E4F0]" />
              ) : (
                <span className="w-24 h-24 rounded-lg border border-[#D8E4F0] bg-[#F0F4F9] block" />
              )}
            </button>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(i)}
                aria-label={`Remover ${titulo} ${i + 1}`}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center print:hidden"
              >
                <X size={13} />
              </button>
            )}
          </div>
        ))}
      </div>
      {aberta !== null && urls[aberta] && (
        <TelaCheia
          key={aberta}
          url={urls[aberta]}
          legenda={`${titulo} · ${aberta + 1} de ${urls.length}`}
          onFechar={() => setAberta(null)}
          onAnterior={aberta > 0 ? () => setAberta(aberta - 1) : undefined}
          onProxima={aberta < urls.length - 1 ? () => setAberta(aberta + 1) : undefined}
        />
      )}
    </>
  );
}

const MAX_ZOOM = 6;

function TelaCheia({ url, legenda, onFechar, onAnterior, onProxima }: {
  url: string; legenda: string; onFechar: () => void; onAnterior?: () => void; onProxima?: () => void;
}) {
  const [v, setV] = useState({ zoom: 1, x: 0, y: 0 });
  const area = useRef<HTMLDivElement>(null);
  const dedos = useRef(new Map<number, { x: number; y: number }>());

  // Zoom mantendo parado o ponto (px, py) da tela
  const ampliar = (fator: number, px = innerWidth / 2, py = innerHeight / 2) => setV((a) => {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, a.zoom * fator));
    if (zoom === 1) return { zoom, x: 0, y: 0 };
    const k = zoom / a.zoom;
    const cx = px - innerWidth / 2;
    const cy = py - innerHeight / 2;
    return { zoom, x: cx - (cx - a.x) * k, y: cy - (cy - a.y) * k };
  });

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
      if (e.key === 'ArrowLeft') onAnterior?.();
      if (e.key === 'ArrowRight') onProxima?.();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  useEffect(() => {
    const el = area.current!;
    // O React registra "wheel" como passivo, e aqui é preciso bloquear a rolagem da página
    const roda = (e: WheelEvent) => { e.preventDefault(); ampliar(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); };
    el.addEventListener('wheel', roda, { passive: false });
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { el.removeEventListener('wheel', roda); document.body.style.overflow = antes; };
  }, []);

  const mover = (e: React.PointerEvent) => {
    const antes = dedos.current.get(e.pointerId);
    if (!antes) return;
    const agora = { x: e.clientX, y: e.clientY };
    const outro = [...dedos.current].find(([id]) => id !== e.pointerId)?.[1];
    dedos.current.set(e.pointerId, agora);
    if (outro) {
      const dist = (p: { x: number; y: number }) => Math.hypot(p.x - outro.x, p.y - outro.y) || 1;
      ampliar(dist(agora) / dist(antes), (agora.x + outro.x) / 2, (agora.y + outro.y) / 2);
    } else {
      setV((a) => (a.zoom === 1 ? a : { ...a, x: a.x + agora.x - antes.x, y: a.y + agora.y - antes.y }));
    }
  };
  const soltar = (e: React.PointerEvent) => dedos.current.delete(e.pointerId);

  const botao = 'w-11 h-11 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 disabled:opacity-30';
  return (
    <div role="dialog" aria-modal="true" aria-label={legenda} className="fixed inset-0 z-50 bg-black/95 print:hidden">
      <div
        ref={area}
        className={`absolute inset-0 overflow-hidden touch-none select-none ${v.zoom > 1 ? 'cursor-grab' : 'cursor-zoom-in'}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onDoubleClick={(e) => ampliar(v.zoom > 1 ? 0 : 2.5, e.clientX, e.clientY)}
      >
        <img
          src={url}
          alt={legenda}
          draggable={false}
          className="w-full h-full object-contain"
          style={{ transform: `translate(${v.x}px, ${v.y}px) scale(${v.zoom})` }}
        />
      </div>
      <div className="absolute top-3 left-4 right-3 flex items-center justify-between gap-3 pointer-events-none">
        <span className="text-white text-[13px] bg-black/60 rounded-full px-3 py-1.5 truncate">{legenda}</span>
        <button type="button" onClick={onFechar} aria-label="Fechar" className={`${botao} pointer-events-auto flex-shrink-0`}><X size={22} /></button>
      </div>
      <div className="absolute bottom-5 inset-x-0 flex justify-center gap-3 pointer-events-none [&>button]:pointer-events-auto">
        <button type="button" onClick={onAnterior} disabled={!onAnterior} aria-label="Foto anterior" className={botao}><ChevronLeft size={22} /></button>
        <button type="button" onClick={() => ampliar(1 / 1.5)} disabled={v.zoom === 1} aria-label="Diminuir" className={botao}><ZoomOut size={20} /></button>
        <button type="button" onClick={() => ampliar(1.5)} disabled={v.zoom === MAX_ZOOM} aria-label="Ampliar" className={botao}><ZoomIn size={20} /></button>
        <button type="button" onClick={onProxima} disabled={!onProxima} aria-label="Próxima foto" className={botao}><ChevronRight size={22} /></button>
      </div>
    </div>
  );
}
