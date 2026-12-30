-- Eliminar sección Aulas
ALTER TABLE public.assignments DROP COLUMN IF EXISTS aula_id;
DROP TABLE IF EXISTS public.aulas CASCADE;

-- Módulos horarios personalizables por curso
DELETE FROM public.modulos;
ALTER TABLE public.modulos ADD COLUMN curso text NOT NULL DEFAULT '';
ALTER TABLE public.modulos ALTER COLUMN curso DROP DEFAULT;
CREATE UNIQUE INDEX IF NOT EXISTS modulos_owner_curso_codigo
  ON public.modulos(owner_id, curso, codigo);
