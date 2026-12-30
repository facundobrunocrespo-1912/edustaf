CREATE TABLE public.students (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL,
 nombre text NOT NULL,
 apellido text NOT NULL,
 legajo text NOT NULL DEFAULT '',
 dni text NOT NULL DEFAULT '',
 fecha_nacimiento text NOT NULL DEFAULT '',
 curso text NOT NULL DEFAULT '',
 domicilio text NOT NULL DEFAULT '',
 responsable text NOT NULL DEFAULT '',
 telefono_responsable text NOT NULL DEFAULT '',
 email_responsable text NOT NULL DEFAULT '',
 notas text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;
GRANT ALL ON public.students TO service_role;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
CREATE POLICY "students select own" ON public.students FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "students insert own" ON public.students FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "students update own" ON public.students FOR UPDATE TO authenticated USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "students delete own" ON public.students FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));
CREATE INDEX students_owner_name_idx ON public.students (owner_id, apellido, nombre);
CREATE TRIGGER students_touch_updated_at BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();