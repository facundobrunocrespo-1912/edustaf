-- Fix has_role: add SECURITY DEFINER to bypass RLS safely
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$function$;

-- Add RLS policies for edustaff storage bucket: only owner accesses their own files (path prefix = auth.uid())
CREATE POLICY "edustaff: users read own files"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'edustaff' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "edustaff: users upload own files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'edustaff' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "edustaff: users update own files"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'edustaff' AND auth.uid()::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'edustaff' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "edustaff: users delete own files"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'edustaff' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "edustaff: admins manage all files"
ON storage.objects FOR ALL
TO authenticated
USING (bucket_id = 'edustaff' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'edustaff' AND public.has_role(auth.uid(), 'admin'));