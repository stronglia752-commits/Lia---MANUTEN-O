import { useEffect, useState } from 'react';
import { supabase } from './supabase';

// Cada foto é um texto: "data:..." (foto nova ou registro antigo) ou o caminho no bucket "fotos".
const BUCKET = 'fotos';
const noStorage = (f: string) => !f.startsWith('data:');

export const comprimirFoto = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(reader.error);
  reader.onload = () => {
    const img = new Image();
    img.onerror = () => reject(new Error('Não foi possível ler a imagem'));
    img.onload = () => {
      const escala = Math.min(1, 1920 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(reader.result as string); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.75));
    };
    img.src = reader.result as string;
  };
  reader.readAsDataURL(file);
});

// Envia as fotos novas e devolve a lista só com caminhos (as que já estão no Storage passam direto).
export const subirFotos = (fotos: string[]): Promise<string[]> => Promise.all(fotos.map(async (f) => {
  if (noStorage(f)) return f;
  const blob = await (await fetch(f)).blob();
  const caminho = `${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(caminho, blob, { contentType: blob.type });
  if (error) throw new Error(`falha ao enviar foto (${error.message})`);
  return caminho;
}));

// Limpeza: se falhar, sobra só um arquivo sem uso, então não interrompe quem chamou.
export const apagarFotos = async (fotos: string[]) => {
  const caminhos = fotos.filter(noStorage);
  if (caminhos.length) await supabase.storage.from(BUCKET).remove(caminhos).catch(() => {});
};

// Endereços para exibir; '' enquanto carrega ou se a foto não abrir.
export function useUrls(fotos: string[]): string[] {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const faltam = fotos.filter((f) => noStorage(f) && !(f in urls)).join('|');
  useEffect(() => {
    if (!faltam) return;
    let ativo = true;
    const caminhos = faltam.split('|');
    supabase.storage.from(BUCKET).createSignedUrls(caminhos, 6 * 3600).then(({ data }) => {
      if (!ativo) return;
      const novas = Object.fromEntries(caminhos.map((c, i) => [c, data?.[i]?.signedUrl ?? '']));
      setUrls((prev) => ({ ...prev, ...novas }));
    });
    return () => { ativo = false; };
  }, [faltam]);
  return fotos.map((f) => (noStorage(f) ? urls[f] ?? '' : f));
}
