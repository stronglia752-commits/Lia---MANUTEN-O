import { useState } from 'react';
import { LogIn, Eye, EyeOff } from 'lucide-react';
import { supabase, usuarioParaEmail } from '@/lib/supabase';

export default function Login() {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario.trim() || !senha) {
      setErro('Preencha usuário e senha.');
      return;
    }
    setEntrando(true);
    setErro(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: usuarioParaEmail(usuario),
      password: senha,
    });
    if (error) {
      setErro(
        error.message.toLowerCase().includes('invalid')
          ? 'Usuário ou senha incorretos.'
          : `Não foi possível entrar: ${error.message}`
      );
    }
    setEntrando(false);
  };

  const input =
    'w-full border border-[#D8E4F0] rounded-lg px-3 py-2.5 text-[14px] outline-none focus:border-[#2D6FAA] focus:shadow-[0_0_0_3px_rgba(45,111,170,.1)] transition-all';

  return (
    <div className="min-h-screen bg-[#F0F4F9] flex flex-col">
      <div className="bg-[#0F2942] px-4 sm:px-6 py-3.5 flex items-center gap-3">
        <div className="w-8 h-8 bg-[#C8A84B] rounded-md flex items-center justify-center text-[13px] font-semibold text-[#0F2942]">
          LIA
        </div>
        <div className="text-[15px] font-medium text-white">
          OS Digital · Flash Report
          <span className="block text-[11px] font-light text-white/50 mt-0.5">
            Locações Inteligentes da Amazônia · V.POWER
          </span>
        </div>
      </div>

      <div className="flex-1 flex items-start sm:items-center justify-center px-4 py-10">
        <form onSubmit={entrar} className="w-full max-w-sm bg-white border border-[#D8E4F0] rounded-xl p-6 shadow-sm">
          <h1 className="text-[18px] font-semibold text-[#0F2942] mb-1">Entrar</h1>
          <p className="text-[13px] text-[#5A6B80] mb-5">Você só precisa entrar uma vez neste aparelho.</p>

          <label className="block text-[12px] font-medium text-[#5A6B80] mb-1.5">Usuário</label>
          <input
            className={`${input} mb-4`}
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="username"
            placeholder="ex.: laercio"
          />

          <label className="block text-[12px] font-medium text-[#5A6B80] mb-1.5">Senha</label>
          <div className="relative mb-4">
            <input
              className={`${input} pr-10`}
              type={mostrar ? 'text' : 'password'}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setMostrar((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#8FA3B8]"
              aria-label={mostrar ? 'Esconder senha' : 'Mostrar senha'}
            >
              {mostrar ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {erro && (
            <div className="mb-4 text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{erro}</div>
          )}

          <button
            type="submit"
            disabled={entrando}
            className="w-full py-3 bg-[#1A4A7A] text-white rounded-lg text-[14px] font-medium hover:bg-[#2D6FAA] disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            <LogIn size={16} />
            {entrando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
