import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export type Student = Database["public"]["Tables"]["students"]["Row"];
export const studentSchema = z.object({
  nombre: z.string().trim().min(1, "Ingresá el nombre").max(100),
  apellido: z.string().trim().min(1, "Ingresá el apellido").max(100),
  legajo: z.string().trim().max(100),
  dni: z.string().trim().max(30),
  fecha_nacimiento: z.string().max(10),
  curso: z.string().trim().max(100),
  domicilio: z.string().trim().max(250),
  responsable: z.string().trim().max(150),
  telefono_responsable: z.string().trim().max(50),
  email_responsable: z.union([z.string().trim().email("Email del responsable inválido"), z.literal("")]),
  notas: z.string().trim().max(5000),
  salud: z.string().trim().max(5000),
  documentos: z.array(z.object({ nombre: z.string().trim().min(1, "Ingresá el nombre del documento").max(150), entregado: z.boolean() })).max(100),
});
export type StudentForm = z.infer<typeof studentSchema>;
export const emptyStudent: StudentForm = {
  nombre: "", apellido: "", legajo: "", dni: "", fecha_nacimiento: "", curso: "",
  domicilio: "", responsable: "", telefono_responsable: "", email_responsable: "", notas: "", salud: "", documentos: [],
};
