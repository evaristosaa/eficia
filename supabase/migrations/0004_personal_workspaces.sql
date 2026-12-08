-- EficIA: crea de forma idempotente el espacio de trabajo inicial del usuario.
create or replace function public.ensure_my_workspace()
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  workspace_id uuid;
  workspace_name text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select organization_id into workspace_id
  from public.memberships
  where user_id = auth.uid()
  order by created_at
  limit 1;

  if workspace_id is not null then
    return workspace_id;
  end if;

  select coalesce(
    nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''),
    nullif(trim(p.full_name), ''),
    split_part(u.email, '@', 1),
    'Mi espacio EficIA'
  ) into workspace_name
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.id = auth.uid();

  insert into public.organizations(name, kind)
  values (workspace_name, 'certifier')
  returning id into workspace_id;

  insert into public.memberships(organization_id, user_id, role)
  values (workspace_id, auth.uid(), 'certifier_admin');

  return workspace_id;
end;
$$;

revoke all on function public.ensure_my_workspace() from public;
grant execute on function public.ensure_my_workspace() to authenticated;
