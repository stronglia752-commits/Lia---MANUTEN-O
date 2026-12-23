import { useCallback, useEffect, useRef, useState } from 'react';

// Rascunho fica no aparelho, em IndexedDB (as fotos não cabem no localStorage).
let banco: Promise<IDBDatabase> | null = null;
const abrir = () => (banco ??= new Promise((ok, erro) => {
  const r = indexedDB.open('os-lia', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('rascunhos');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => erro(r.error);
}));
const usar = async <T,>(modo: IDBTransactionMode, acao: (s: IDBObjectStore) => IDBRequest): Promise<T> => {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const r = acao(db.transaction('rascunhos', modo).objectStore('rascunhos'));
    r.onsuccess = () => ok(r.result as T);
    r.onerror = () => erro(r.error);
  });
};

/**
 * Guarda `dados` sozinho a cada mudança e chama `restaurar` se havia rascunho ao abrir.
 * `chave` null desliga (edição de registro já salvo). `dados` precisa vir de useMemo.
 */
export function useRascunho<T>(chave: string | null, dados: T, restaurar: (d: T) => void) {
  const [recuperado, setRecuperado] = useState(false);
  const pronto = useRef(false);
  const ignorarProxima = useRef(false);
  const pendente = useRef<T | null>(null);
  const timer = useRef<number>();
  const restaurarRef = useRef(restaurar);
  restaurarRef.current = restaurar;

  const gravar = useCallback(() => {
    clearTimeout(timer.current);
    const d = pendente.current;
    pendente.current = null;
    if (chave && d) usar('readwrite', (s) => s.put(d, chave)).catch(() => {});
  }, [chave]);

  useEffect(() => {
    if (!chave) return;
    let ativo = true;
    usar<T | undefined>('readonly', (s) => s.get(chave))
      .then((d) => {
        if (!ativo || !d) return;
        restaurarRef.current(d);
        setRecuperado(true);
      })
      .catch(() => {})
      .finally(() => { if (ativo) pronto.current = true; });
    // No celular o app pode ser fechado sem aviso: grava ao sair da tela
    const aoSair = () => { if (document.visibilityState === 'hidden') gravar(); };
    document.addEventListener('visibilitychange', aoSair);
    window.addEventListener('pagehide', gravar);
    return () => {
      ativo = false;
      pronto.current = false;
      document.removeEventListener('visibilitychange', aoSair);
      window.removeEventListener('pagehide', gravar);
      gravar();
    };
  }, [chave, gravar]);

  useEffect(() => {
    if (!pronto.current) return;
    if (ignorarProxima.current) { ignorarProxima.current = false; return; }
    pendente.current = dados;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(gravar, 500);
  }, [dados, gravar]);

  // 'limpo': o formulário vai ser esvaziado em seguida. 'salvo': o registro foi para o banco.
  const apagar = useCallback((motivo: 'limpo' | 'salvo') => {
    clearTimeout(timer.current);
    pendente.current = null;
    if (motivo === 'salvo') pronto.current = false;
    else ignorarProxima.current = true;
    setRecuperado(false);
    if (chave) usar('readwrite', (s) => s.delete(chave)).catch(() => {});
  }, [chave]);

  return { recuperado, apagar };
}
