import { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function TrocarSenha({ onClose }: { onClose: () => void }) {
  const [nova, setNova] = useState('');
  const [repetir, setRepetir] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'ok'; texto: string } | null>(null);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nova.length < 6) return setMsg({ tipo: 'erro', texto: 'A senha precisa ter pelo menos 6 caracteres.' });
    if (nova !== repetir) return setMsg({ tipo: 'erro', texto: 'As senhas não são iguais.' });
    setSalvando(true);
    const { error } = await supabase.auth.updateUser({ password: nova });
    setSalvando(false);
    if (error) return setMsg({ tipo: 'erro', texto: error.message });
    setMsg({ tipo: 'ok', texto: 'Senha alterada!' });
    setNova('');
    setRepetir('');
  };

  const input = 'w-full border border-[#D8E4F0] rounded-lg px-3 py-2.5 text-[14px] outline-none focus:border-[#2D6FAA] mb-3';

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4 print:hidden">
      <form onSubmit={salvar} className="w-full max-w-sm bg-white rounded-xl p-5 shadow-xl">
        <div className="flex items-start justify-between mb-4">
          <h2 className="text-[16px] font-semibold text-[#0F2942]">Trocar senha</h2>
          <button type="button" onClick={onClose} className="p-1 text-[#8FA3B8]" aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <label className="block text-[12px] font-medium text-[#5A6B80] mb-1.5">Nova senha</label>
        <input type="password" autoComplete="new-password" className={input} value={nova} onChange={(e) => setNova(e.target.value)} />
        <label className="block text-[12px] font-medium text-[#5A6B80] mb-1.5">Repita a nova senha</label>
        <input type="password" autoComplete="new-password" className={input} value={repetir} onChange={(e) => setRepetir(e.target.value)} />
        {msg && (
          <div
            className={`mb-3 text-[13px] rounded-lg px-3 py-2 border ${
              msg.tipo === 'ok' ? 'text-green-700 bg-green-50 border-green-200' : 'text-red-600 bg-red-50 border-red-200'
            }`}
          >
            {msg.texto}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2.5 text-[14px] text-[#5A6B80] rounded-lg hover:bg-[#F0F4F9]">
            Fechar
          </button>
          <button type="submit" disabled={salvando} className="px-4 py-2.5 bg-[#1A4A7A] text-white rounded-lg text-[14px] font-medium disabled:opacity-60">
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );
}
