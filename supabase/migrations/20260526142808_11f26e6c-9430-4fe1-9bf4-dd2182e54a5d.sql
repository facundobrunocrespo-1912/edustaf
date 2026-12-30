
-- Update handle_new_user: every new signup is admin of their own school
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  insert into public.profiles (id, nombre, apellido, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', ''),
    coalesce(new.raw_user_meta_data ->> 'apellido', ''),
    new.email
  );

  insert into public.user_roles (user_id, role)
  values (new.id, 'admin'::public.app_role);

  return new;
end;
$function$;

-- Ensure trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ========== teachers ==========
CREATE TABLE public.teachers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL,
  nombre TEXT NOT NULL,
  apellido TEXT NOT NULL,
  legajo TEXT NOT NULL DEFAULT '',
  dni TEXT NOT NULL DEFAULT '',
  fecha_nacimiento TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  telefono TEXT NOT NULL DEFAULT '',
  domicilio TEXT,
  especialidad TEXT NOT NULL DEFAULT '',
  horas_maximas INT NOT NULL DEFAULT 0,
  documentos JSONB NOT NULL DEFAULT '[]'::jsonb,
  carga_externa JSONB NOT NULL DEFAULT '[]'::jsonb,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teachers TO authenticated;
GRANT ALL ON public.teachers TO service_role;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "teachers select own" ON public.teachers FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "teachers insert own" ON public.teachers FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "teachers update own" ON public.teachers FOR UPDATE TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "teachers delete own" ON public.teachers FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX idx_teachers_owner ON public.teachers(owner_id);
CREATE TRIGGER trg_teachers_touch BEFORE UPDATE ON public.teachers FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ========== aulas ==========
CREATE TABLE public.aulas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL,
  nombre TEXT NOT NULL,
  tipo TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.aulas TO authenticated;
GRANT ALL ON public.aulas TO service_role;
ALTER TABLE public.aulas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "aulas select own" ON public.aulas FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "aulas insert own" ON public.aulas FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "aulas update own" ON public.aulas FOR UPDATE TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "aulas delete own" ON public.aulas FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX idx_aulas_owner ON public.aulas(owner_id);
CREATE TRIGGER trg_aulas_touch BEFORE UPDATE ON public.aulas FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ========== modulos ==========
CREATE TABLE public.modulos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL,
  codigo TEXT NOT NULL,
  label TEXT NOT NULL,
  inicio TEXT NOT NULL,
  fin TEXT NOT NULL,
  orden INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_id, codigo)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.modulos TO authenticated;
GRANT ALL ON public.modulos TO service_role;
ALTER TABLE public.modulos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "modulos select own" ON public.modulos FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "modulos insert own" ON public.modulos FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "modulos update own" ON public.modulos FOR UPDATE TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "modulos delete own" ON public.modulos FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX idx_modulos_owner ON public.modulos(owner_id);
CREATE TRIGGER trg_modulos_touch BEFORE UPDATE ON public.modulos FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ========== cursos ==========
CREATE TABLE public.cursos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL,
  nombre TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_id, nombre)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cursos TO authenticated;
GRANT ALL ON public.cursos TO service_role;
ALTER TABLE public.cursos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cursos select own" ON public.cursos FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "cursos insert own" ON public.cursos FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "cursos update own" ON public.cursos FOR UPDATE TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "cursos delete own" ON public.cursos FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX idx_cursos_owner ON public.cursos(owner_id);
CREATE TRIGGER trg_cursos_touch BEFORE UPDATE ON public.cursos FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ========== assignments ==========
CREATE TABLE public.assignments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  materia TEXT NOT NULL,
  curso TEXT NOT NULL,
  dia TEXT NOT NULL,
  modulo TEXT NOT NULL,
  aula_id UUID REFERENCES public.aulas(id) ON DELETE SET NULL,
  horas INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assignments TO authenticated;
GRANT ALL ON public.assignments TO service_role;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assignments select own" ON public.assignments FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "assignments insert own" ON public.assignments FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "assignments update own" ON public.assignments FOR UPDATE TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "assignments delete own" ON public.assignments FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX idx_assignments_owner ON public.assignments(owner_id);
CREATE TRIGGER trg_assignments_touch BEFORE UPDATE ON public.assignments FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ========== required_hours ==========
CREATE TABLE public.required_hours (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL,
  curso TEXT NOT NULL,
  materia TEXT NOT NULL,
  horas INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.required_hours TO authenticated;
GRANT ALL ON public.required_hours TO service_role;
ALTER TABLE public.required_hours ENABLE ROW LEVEL SECURITY;
CREATE POLICY "required select own" ON public.required_hours FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "required insert own" ON public.required_hours FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "required update own" ON public.required_hours FOR UPDATE TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "required delete own" ON public.required_hours FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX idx_required_owner ON public.required_hours(owner_id);
CREATE TRIGGER trg_required_touch BEFORE UPDATE ON public.required_hours FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
