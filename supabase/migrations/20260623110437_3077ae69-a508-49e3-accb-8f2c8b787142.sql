
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM public, anon, authenticated;
GRANT USAGE ON SCHEMA private TO postgres, service_role;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO postgres, service_role;

-- Drop the public version (cascades dependent policies, recreated below)
DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role) CASCADE;

-- Recreate user_roles policies
DROP POLICY IF EXISTS "user_roles: ver propios roles" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles: admins gestionan roles" ON public.user_roles;

CREATE POLICY "user_roles: ver propios roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR private.has_role(auth.uid(), 'admin'));

CREATE POLICY "user_roles: admins gestionan roles"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (private.has_role(auth.uid(), 'admin'))
  WITH CHECK (private.has_role(auth.uid(), 'admin'));

-- Recreate edustaff admin storage policies (any old name was dropped by CASCADE)
DROP POLICY IF EXISTS "Admins can read all edustaff files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can manage all edustaff files" ON storage.objects;
DROP POLICY IF EXISTS "edustaff: admins read all files" ON storage.objects;
DROP POLICY IF EXISTS "edustaff: admins manage all files" ON storage.objects;

CREATE POLICY "edustaff: admins read all files"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'edustaff' AND private.has_role(auth.uid(), 'admin'));

CREATE POLICY "edustaff: admins manage all files"
ON storage.objects FOR ALL
TO authenticated
USING (bucket_id = 'edustaff' AND private.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'edustaff' AND private.has_role(auth.uid(), 'admin'));
