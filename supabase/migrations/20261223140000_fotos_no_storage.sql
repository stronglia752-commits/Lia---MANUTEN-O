-- Fotos das OS e dos Flash Reports saem das tabelas e vão para um bucket privado.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 10485760, array['image/*'])
on conflict (id) do nothing;

create policy "fotos: membros leem" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and public.is_membro());
create policy "fotos: editores enviam" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.is_editor());
create policy "fotos: dono ou admin apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and public.is_editor()
         and (owner_id = (select auth.uid())::text or public.is_admin()));
