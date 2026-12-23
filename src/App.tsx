import { useState, useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Plus, List, FileText, ClipboardList, LogOut, KeyRound } from 'lucide-react';
import OSForm from '@/components/OSForm';
import OSList from '@/components/OSList';
import FlashReportForm from '@/components/FlashReportForm';
import FlashReportList from '@/components/FlashReportList';
import MoverFotos from '@/components/MoverFotos';
import Login from '@/components/Login';
import TrocarSenha from '@/components/TrocarSenha';
import { supabase, type OrdemServico, type FlashReport, type Perfil } from '@/lib/supabase';

type Modulo = 'os' | 'flash';
type View = 'form' | 'list';

function App() {
  // ---- Login ----
  const [session, setSession] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [carregandoAuth, setCarregandoAuth] = useState(true);
  const [erroPerfil, setErroPerfil] = useState<string | null>(null);
  const [trocandoSenha, setTrocandoSenha] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCarregandoAuth(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      setPerfil(null);
      return;
    }
    setErroPerfil(null);
    supabase
      .from('perfis')
      .select('id, usuario, nome, papel')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setErroPerfil(error.message);
        else if (!data) setErroPerfil('Este usuário não tem acesso liberado. Fale com o administrador.');
        else setPerfil(data as Perfil);
      });
  }, [userId]);

  const sair = () => supabase.auth.signOut();

  const [modulo, setModulo] = useState<Modulo>('os');
  const [viewEscolhida, setView] = useState<View>('form');
  // Visitante só visualiza: sempre fica nas listas
  const somenteLeitura = perfil?.papel === 'visitante';
  const view: View = somenteLeitura ? 'list' : viewEscolhida;
  const [editingOS, setEditingOS] = useState<OrdemServico | null>(null);
  const [editingFlash, setEditingFlash] = useState<FlashReport | null>(null);

  const trocarModulo = (m: Modulo) => {
    setModulo(m);
    setView('form');
    setEditingOS(null);
    setEditingFlash(null);
  };

  const goToNewForm = () => {
    setEditingOS(null);
    setEditingFlash(null);
    setView('form');
  };

  const handleEditOS = (os: OrdemServico) => {
    setEditingOS(os);
    setView('form');
  };

  const handleEditFlash = (r: FlashReport) => {
    setEditingFlash(r);
    setView('form');
  };

  const handleSaved = () => {
    setEditingOS(null);
    setEditingFlash(null);
    setView('list');
  };

  if (carregandoAuth) {
    return <div className="min-h-screen bg-[#F0F4F9] flex items-center justify-center text-[14px] text-[#5A6B80]">Carregando…</div>;
  }
  if (!session) return <Login />;
  if (!perfil) {
    return (
      <div className="min-h-screen bg-[#F0F4F9] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="text-[14px] text-[#5A6B80]">{erroPerfil ?? 'Carregando…'}</div>
        {erroPerfil && (
          <button onClick={sair} className="px-4 py-2 bg-[#1A4A7A] text-white rounded-lg text-[14px]">Sair</button>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F4F9]">
      {trocandoSenha && <TrocarSenha onClose={() => setTrocandoSenha(false)} />}
      {/* Topbar */}
      <div className="bg-[#0F2942] px-4 sm:px-6 py-3.5 flex items-center justify-between print:block">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#C8A84B] rounded-md flex items-center justify-center text-[13px] font-semibold text-[#0F2942]">
            LIA
          </div>
          <div className="text-[15px] font-medium text-white">
            {modulo === 'os' ? 'Ordem de Serviço' : 'Flash Report'}
            <span className="block text-[11px] font-light text-white/50 mt-0.5">
              Locações Inteligentes da Amazônia · V.POWER
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          {somenteLeitura ? (
            <span className="text-[11px] text-white/60 px-2">Somente visualização</span>
          ) : modulo === 'os' ? (
            <>
              <button
                onClick={goToNewForm}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all ${
                  view === 'form' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white/90'
                }`}
              >
                <Plus size={14} />
                Nova OS
              </button>
              <button
                onClick={() => { setEditingOS(null); setView('list'); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all ${
                  view === 'list' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white/90'
                }`}
              >
                <List size={14} />
                OS Salvas
              </button>
            </>
          ) : (
            <>
              <button
                onClick={goToNewForm}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all ${
                  view === 'form' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white/90'
                }`}
              >
                <Plus size={14} />
                Novo Flash
              </button>
              <button
                onClick={() => { setEditingFlash(null); setView('list'); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all ${
                  view === 'list' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white/90'
                }`}
              >
                <List size={14} />
                Flash Salvos
              </button>
            </>
          )}
        </div>
      </div>

      {/* Seletor de módulo */}
      <div className="bg-white border-b border-[#D8E4F0] px-4 sm:px-6 print:hidden">
        <div className="max-w-[760px] mx-auto flex gap-1 -mb-px">
          <button
            onClick={() => trocarModulo('os')}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-medium border-b-2 transition-all ${
              modulo === 'os' ? 'border-[#1A4A7A] text-[#1A4A7A]' : 'border-transparent text-[#8FA3B8] hover:text-[#5A6B80]'
            }`}
          >
            <ClipboardList size={15} />
            OS Digital
          </button>
          <button
            onClick={() => trocarModulo('flash')}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-medium border-b-2 transition-all ${
              modulo === 'flash' ? 'border-[#1A4A7A] text-[#1A4A7A]' : 'border-transparent text-[#8FA3B8] hover:text-[#5A6B80]'
            }`}
          >
            <FileText size={15} />
            Flash Report
          </button>
          <div className="ml-auto flex items-center gap-1 text-[12px] text-[#5A6B80]">
            <span className="hidden sm:inline mr-1">
              {perfil.nome}
              {perfil.papel === 'admin' && <span className="ml-1 text-[#C8A84B] font-medium">(admin)</span>}
              {perfil.papel === 'visitante' && <span className="ml-1 text-[#8FA3B8]">(visitante)</span>}
            </span>
            <button onClick={() => setTrocandoSenha(true)} className="p-2 rounded-lg hover:bg-[#F0F4F9]" title="Trocar senha">
              <KeyRound size={15} />
            </button>
            <button onClick={sair} className="p-2 rounded-lg hover:bg-[#F0F4F9]" title="Sair">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="pt-6">
        {/* Só no site oficial: a versão antiga, ainda no ar durante os testes, não abre fotos do Storage */}
        {perfil.papel === 'admin' && location.hostname === 'os-lia.netlify.app' && <MoverFotos />}
        {modulo === 'os' ? (
          view === 'form' ? (
            <OSForm
              key={editingOS?.id ?? 'nova'}
              userId={perfil.id}
              onSaved={handleSaved}
              editingOS={editingOS}
              onCancelEdit={() => { setEditingOS(null); setView('list'); }}
            />
          ) : (
            <OSList onBack={goToNewForm} onEdit={handleEditOS} perfil={perfil} />
          )
        ) : view === 'form' ? (
          <FlashReportForm
            key={editingFlash?.id ?? 'novo'}
            userId={perfil.id}
            onSaved={handleSaved}
            editingReport={editingFlash}
            onCancelEdit={() => { setEditingFlash(null); setView('list'); }}
          />
        ) : (
          <FlashReportList onBack={goToNewForm} onEdit={handleEditFlash} perfil={perfil} />
        )}
      </div>
    </div>
  );
}

export default App;
