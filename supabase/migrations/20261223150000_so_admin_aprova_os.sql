-- Só admin (ryan, matheus, geovana) pode pôr, trocar ou tirar a assinatura do gerente na OS.
create or replace function public.so_admin_aprova_os() returns trigger
language plpgsql set search_path to '' as $$
begin
  if auth.uid() is not null and not public.is_admin() and (
    tg_op = 'INSERT' and coalesce(new.sig_cliente_img, new.sig_cliente_data::text, new.sig_cliente, '') <> ''
    or tg_op = 'UPDATE' and (new.sig_cliente, new.sig_cliente_cargo, new.sig_cliente_img, new.sig_cliente_data)
      is distinct from (old.sig_cliente, old.sig_cliente_cargo, old.sig_cliente_img, old.sig_cliente_data)
  ) then
    raise exception 'Só um administrador pode aprovar a OS';
  end if;
  return new;
end $$;

create trigger so_admin_aprova_os before insert or update on public.ordens_servico
  for each row execute function public.so_admin_aprova_os();
