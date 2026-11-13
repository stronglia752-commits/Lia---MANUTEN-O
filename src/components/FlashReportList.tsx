import { useState, useEffect, useCallback } from 'react';
import { Eye, Trash2, ArrowLeft, Search, FileText, Pencil, Printer } from 'lucide-react';
import { supabase, type FlashReport } from '@/lib/supabase';
import type { Perfil } from '@/lib/supabase';
import ConfirmarExclusao, { podeExcluir } from './ConfirmarExclusao';

interface FlashReportListProps {
  onBack: () => void;
  onEdit: (r: FlashReport) => void;
  perfil: Perfil;
}

export default function FlashReportList({ onBack, onEdit, perfil }: FlashReportListProps) {
  const [reports, setReports] = useState<FlashReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<FlashReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Lista sem as fotos (foto1/2/3), que são pesadas e causavam "statement timeout"
      const { data, error: err } = await supabase
        .from('flash_reports')
        .select('id, cliente, data, tecnico, hora_inicio, hora_final, horimetro, gerador, regiao, empresa, resp_info, cons_real, cons_pot, tipo_desvio, descricao, acoes, observacoes, resp_com, cargo, foto1_label, foto2_label, foto3_label, created_at, created_by')
        .order('created_at', { ascending: false })
        .limit(200);
      if (err) throw err;
      setReports((data ?? []) as FlashReport[]);
    } catch (err) {
      setError(`Erro ao carregar: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  // Ao abrir um relatório, busca o registro completo (com fotos)
  const [opening, setOpening] = useState(false);
  const openReport = async (id: string) => {
    setOpening(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.from('flash_reports').select('*').eq('id', id).single();
      if (err) throw err;
      setSelected(data as FlashReport);
    } catch (err) {
      setError(`Erro ao abrir: ${(err as Error).message}`);
    } finally {
      setOpening(false);
    }
  };

  useEffect(() => { fetchReports(); }, [fetchReports]);

  // Exclusão: abre a janela de confirmação (admin digita a senha)
  const [excluindo, setExcluindo] = useState<{ id: string; descricao: string } | null>(null);
  const handleDelete = (id: string, descricao: string) => setExcluindo({ id, descricao });
  const aposExcluir = (id: string) => {
    setReports((prev) => prev.filter((x) => x.id !== id));
    if (selected?.id === id) setSelected(null);
    setExcluindo(null);
  };
  const modalExclusao = excluindo && (
    <ConfirmarExclusao
      perfil={perfil}
      tabela="flash_reports"
      id={excluindo.id}
      descricao={excluindo.descricao}
      onCancel={() => setExcluindo(null)}
      onDeleted={aposExcluir}
    />
  );

  const filtered = reports.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.tecnico?.toLowerCase().includes(q) ||
      r.regiao?.toLowerCase().includes(q) ||
      r.tipo_desvio?.toLowerCase().includes(q)
    );
  });

  if (selected) {
    const grupos = [
      { titulo: selected.foto1_label || 'Foto 1 — Local da Falha', fotos: selected.foto1 ?? [] },
      { titulo: selected.foto2_label || 'Foto 2 — Identificação do Equipamento', fotos: selected.foto2 ?? [] },
      { titulo: selected.foto3_label || 'Foto 3', fotos: selected.foto3 ?? [] },
    ].filter((g) => g.fotos.length > 0);

    return (
      <div className="max-w-[760px] mx-auto px-4 pb-16">
        <button onClick={() => setSelected(null)} className="flex items-center gap-2 text-[#1A4A7A] hover:text-[#2D6FAA] mb-4 text-[14px] font-medium">
          <ArrowLeft size={18} />Voltar para lista
        </button>

        <div className="bg-white rounded-xl border border-[#D8E4F0] overflow-hidden mb-4">
          <div className="px-5 py-3 bg-[#F7F9FC] border-b border-[#D8E4F0] flex items-center gap-2.5">
            <FileText size={14} className="text-[#1A4A7A]" />
            <div className="text-[12px] font-semibold text-[#1A4A7A] tracking-wide">{selected.tecnico}</div>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DetailRow label="Data" value={selected.data ? new Date(selected.data + 'T00:00:00').toLocaleDateString('pt-BR') : null} />
              <DetailRow label="Região" value={selected.regiao} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <DetailRow label="Hora Início" value={selected.hora_inicio} />
              <DetailRow label="Hora Final" value={selected.hora_final} />
              <DetailRow label="Gerador" value={selected.gerador} />
              <DetailRow label="Horímetro Atual" value={selected.horimetro} />
            </div>
            <DetailRow label="Consequência Real" value={selected.cons_real} />
            <DetailRow label="Consequência Potencial" value={selected.cons_pot} />
            <DetailRow label="Tipo / Causa do Desvio" value={selected.tipo_desvio} />
            <DetailRow label="Descrição do Evento" value={selected.descricao} />
            <DetailRow label="Ações Imediatas" value={selected.acoes} />
            <DetailRow label="Observações" value={selected.observacoes} />
            <DetailRow label="Responsável pela Comunicação" value={selected.resp_com} />

            {grupos.map((g, gi) => (
              <div key={gi}>
                <div className="text-[11.5px] font-medium text-[#5A6B80] mb-2">{g.titulo}</div>
                <div className="flex flex-wrap gap-3">
                  {g.fotos.map((f, i) => (
                    <img key={i} src={f} alt={`${g.titulo} ${i + 1}`} className="w-24 h-24 object-cover rounded-lg border border-[#D8E4F0]" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3 justify-center flex-wrap">
          {perfil.papel !== 'visitante' && (
            <button onClick={() => onEdit(selected)} className="px-6 py-3 bg-white text-[#1A4A7A] border border-[#1A4A7A] rounded-lg text-[14px] font-medium hover:bg-[#E8F0FA] transition-colors inline-flex items-center gap-2">
              <Pencil size={16} />Editar
            </button>
          )}
          <button onClick={() => window.print()} className="px-6 py-3 bg-[#0F2942] text-white rounded-lg text-[14px] font-medium hover:bg-[#1A4A7A] transition-colors inline-flex items-center gap-2">
            <Printer size={16} />Gerar PDF
          </button>
          {podeExcluir(perfil, selected.created_by) && (
            <button onClick={() => handleDelete(selected.id, 'este Flash Report')} className="px-6 py-3 bg-white text-red-500 border border-red-200 rounded-lg text-[14px] font-medium hover:bg-red-50 transition-colors inline-flex items-center gap-2">
              <Trash2 size={16} />Excluir
            </button>
          )}
        </div>
        {modalExclusao}
      </div>
    );
  }

  return (
    <div className="max-w-[760px] mx-auto px-4 pb-16">
      {modalExclusao}
      {perfil.papel !== 'visitante' && (
        <button onClick={onBack} className="flex items-center gap-2 text-[#1A4A7A] hover:text-[#2D6FAA] mb-4 text-[14px] font-medium">
          <ArrowLeft size={18} />Voltar para formulário
        </button>
      )}

      <div className="relative mb-4">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8FA3B8]" />
        <input
          type="text"
          placeholder="Buscar por técnico, região, tipo de desvio..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-[#D8E4F0] rounded-lg text-[13px] outline-none focus:border-[#2D6FAA] focus:shadow-[0_0_0_3px_rgba(45,111,170,.1)] transition-all"
        />
      </div>

      {error && <div className="p-3 rounded-lg text-[13px] bg-red-50 text-red-700 border border-red-200 mb-4">{error}</div>}

      {loading ? (
        <div className="text-center py-12 text-[#8FA3B8] text-[14px]">Carregando Flash Reports...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-[#8FA3B8] text-[14px]">
          {reports.length === 0 ? 'Nenhum Flash Report salvo ainda.' : 'Nenhum resultado encontrado.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div key={r.id} className="bg-white rounded-xl border border-[#D8E4F0] p-4 hover:border-[#2D6FAA] transition-all">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <span className="text-[14px] font-semibold text-[#0F2942]">{r.tecnico}</span>
                  {r.tipo_desvio && <div className="text-[13px] font-medium text-[#1A4A7A] mt-1">{r.tipo_desvio}</div>}
                  <div className="text-[12px] text-[#5A6B80] mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>Região: {r.regiao}</span>
                    <span>{r.data ? new Date(r.data + 'T00:00:00').toLocaleDateString('pt-BR') : ''}</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => openReport(r.id)} disabled={opening} className="p-2 text-[#1A4A7A] hover:bg-[#E8F0FA] rounded-lg transition-colors" title="Visualizar">
                    <Eye size={18} />
                  </button>
                  {podeExcluir(perfil, r.created_by) && (
                    <button onClick={() => handleDelete(r.id, 'este Flash Report')} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Excluir">
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div>
      <div className="text-[11.5px] font-medium text-[#5A6B80]">{label}</div>
      <div className="text-[13px] text-[#1A2535] mt-0.5">{value}</div>
    </div>
  );
}
