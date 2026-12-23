import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { apagarFotos } from '@/lib/fotos';
import { supabase, type Perfil, type TabelaRegistro } from '@/lib/supabase';

interface Props {
  perfil: Perfil;
  tabela: TabelaRegistro;
  id: string;
  descricao: string; // ex.: "este Flash Report" / "a OS OS-2026-0025"
  onCancel: () => void;
  onDeleted: (id: string) => void;
}

// Pode apagar: admin (tudo) ou técnico (só o que ele criou). Visitante nunca.
export const podeExcluir = (perfil: Perfil, createdBy?: string | null) =>
  perfil.papel === 'admin' || (perfil.papel === 'tecnico' && !!createdBy && createdBy === perfil.id);

export default function ConfirmarExclusao({ perfil, tabela, id, descricao, onCancel, onDeleted }: Props) {
  const isAdmin = perfil.papel === 'admin';
  const [senha, setSenha] = useState('');
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAdmin && !senha) {
      setErro('Digite sua senha para confirmar.');
      return;
    }
    setApagando(true);
    setErro(null);
    // Guarda a lista de fotos antes, para limpar o Storage depois que o registro sair
    const { data: reg } = tabela === 'ordens_servico'
      ? await supabase.from('ordens_servico').select('fotos').eq('id', id).maybeSingle()
      : await supabase.from('flash_reports').select('foto1, foto2, foto3').eq('id', id).maybeSingle();
    // A regra de quem pode apagar e a checagem da senha ficam no banco (função excluir_registro).
    const { error } = await supabase.rpc('excluir_registro', {
      p_tabela: tabela,
      p_id: id,
      p_senha: isAdmin ? senha : null,
    });
    setApagando(false);
    if (error) {
      setErro(error.message);
      return;
    }
    apagarFotos(Object.values((reg ?? {}) as Record<string, string[] | null>).flatMap((x) => x ?? []));
    onDeleted(id);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4 print:hidden">
      <form onSubmit={confirmar} className="w-full max-w-sm bg-white rounded-xl p-5 shadow-xl">
        <div className="flex items-start justify-between mb-3">
          <h2 className="text-[16px] font-semibold text-[#0F2942]">Excluir registro</h2>
          <button type="button" onClick={onCancel} className="p-1 text-[#8FA3B8]" aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <p className="text-[13px] text-[#5A6B80] mb-4">
          Tem certeza que deseja excluir {descricao}? Isso não pode ser desfeito.
        </p>

        {isAdmin && (
          <>
            <label className="block text-[12px] font-medium text-[#5A6B80] mb-1.5">Sua senha</label>
            <input
              type="password"
              autoFocus
              autoComplete="current-password"
              className="w-full border border-[#D8E4F0] rounded-lg px-3 py-2.5 text-[14px] outline-none focus:border-[#2D6FAA] mb-4"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </>
        )}

        {erro && (
          <div className="mb-4 text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{erro}</div>
        )}

        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onCancel} className="px-4 py-2.5 text-[14px] text-[#5A6B80] rounded-lg hover:bg-[#F0F4F9]">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={apagando}
            className="px-4 py-2.5 bg-red-600 text-white rounded-lg text-[14px] font-medium hover:bg-red-700 disabled:opacity-60 inline-flex items-center gap-2"
          >
            <Trash2 size={15} />
            {apagando ? 'Excluindo…' : 'Excluir'}
          </button>
        </div>
      </form>
    </div>
  );
}
