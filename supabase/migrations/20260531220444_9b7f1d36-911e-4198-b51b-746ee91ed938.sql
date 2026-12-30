DROP INDEX IF EXISTS public.modulos_owner_curso_codigo;

ALTER TABLE public.modulos
  DROP CONSTRAINT IF EXISTS modulos_owner_id_codigo_key;

CREATE UNIQUE INDEX IF NOT EXISTS modulos_owner_curso_codigo
  ON public.modulos(owner_id, curso, codigo);