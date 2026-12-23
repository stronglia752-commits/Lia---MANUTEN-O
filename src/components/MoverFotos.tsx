import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { subirFotos } from '@/lib/fotos';

// TEMPORÁRIO: passa as fotos antigas (base64 nas tabelas) para o Storage. Apagar depois de usar.
const TABELAS = [
  { nome: 'ordens_servico', campos: ['fotos'] },
  { nome: 'flash_reports', campos: ['foto1', 'foto2', 'foto3'] },
];

const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

// Baixa a cópia e compara com a original, byte a byte
async function conferir(original: string, caminho: string) {
  const { data, error } = await supabase.storage.from('fotos').download(caminho);
  if (error) throw error;
  const [a, b] = await Promise.all([bytes(await (await fetch(original)).blob()), bytes(data)]);
  if (a.length !== b.length || a.some((x, i) => x !== b[i])) throw new Error('a cópia de uma foto ficou diferente da original');
}

export default function MoverFotos() {
  const [msg, setMsg] = useState('');
  const [rodando, setRodando] = useState(false);

  const mover = async () => {
    if (!confirm('Passar as fotos antigas para o Storage? Deixe esta página aberta até terminar.')) return;
    setRodando(true);
    let fotos = 0;
    try {
      for (const { nome, campos } of TABELAS) {
        const { data: ids, error } = await supabase.from(nome).select('id').limit(1000);
        if (error) throw error;
        for (const [i, { id }] of ids.entries()) {
          setMsg(`${nome === 'ordens_servico' ? 'OS' : 'Flash Reports'}: ${i + 1} de ${ids.length} (${fotos} fotos movidas)`);
          const { data, error: e1 } = await supabase.from(nome).select(campos.join(',')).eq('id', id).single();
          if (e1) throw e1;
          const novo: Record<string, string[]> = {};
          for (const campo of campos) {
            const antes = (data as unknown as Record<string, string[] | null>)[campo] ?? [];
            if (!antes.some((f) => f.startsWith('data:'))) continue;
            const depois = await subirFotos(antes);
            for (const [k, f] of antes.entries()) if (f !== depois[k]) { await conferir(f, depois[k]); fotos++; }
            novo[campo] = depois;
          }
          if (!Object.keys(novo).length) continue;
          // Só troca no registro depois que todas as cópias dele conferiram
          const { data: ok, error: e2 } = await supabase.from(nome).update(novo).eq('id', id).select('id');
          if (e2) throw e2;
          if (!ok.length) throw new Error('um registro não aceitou a mudança');
        }
      }
      setMsg(`Pronto: ${fotos} fotos movidas e conferidas.`);
    } catch (err) {
      setMsg(`Parou com ${fotos} fotos copiadas: ${(err as Error).message}. Nada foi perdido; clique de novo para continuar.`);
    } finally {
      setRodando(false);
    }
  };

  return (
    <div className="max-w-[760px] mx-auto px-4 mb-4 print:hidden">
      <div className="p-3 rounded-lg text-[13px] bg-[#E8F0FA] text-[#1A4A7A] border border-[#B8D0E8] flex items-center justify-between gap-3">
        <span>{msg || 'Fotos antigas ainda estão no banco (aviso só para admin).'}</span>
        <button onClick={mover} disabled={rodando} className="font-medium underline flex-shrink-0 disabled:opacity-50">{rodando ? 'Movendo…' : 'Mover fotos antigas'}</button>
      </div>
    </div>
  );
}
