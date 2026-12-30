
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
declare
  has_admin boolean;
  assigned_role public.app_role;
begin
  insert into public.profiles (id, nombre, apellido, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', ''),
    coalesce(new.raw_user_meta_data ->> 'apellido', ''),
    new.email
  );

  select exists(select 1 from public.user_roles where role = 'admin') into has_admin;
  if has_admin then
    assigned_role := 'docente'::public.app_role;
  else
    assigned_role := 'admin'::public.app_role;
  end if;

  insert into public.user_roles (user_id, role)
  values (new.id, assigned_role);

  return new;
end;
$$;

-- Downgrade every currently-existing admin except the earliest one to 'docente'
WITH first_admin AS (
  SELECT user_id FROM public.user_roles WHERE role = 'admin'
  ORDER BY created_at ASC LIMIT 1
)
DELETE FROM public.user_roles
WHERE role = 'admin'
  AND user_id NOT IN (SELECT user_id FROM first_admin);

INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'docente'::public.app_role
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.id
)
ON CONFLICT DO NOTHING;
