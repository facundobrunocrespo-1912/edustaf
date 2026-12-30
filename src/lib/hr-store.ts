import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

export type DocumentoItem = {
  id: string;
  nombre: string;
  entregado: boolean;
  fechaEntrega?: string;
  observaciones?: string;
};

export type CargaExterna = {
  id: string;
  institucion: string;
  materia: string;
  curso?: string;
  horas: number;
  dias?: string;
  horarios?: { dia: Dia; inicio: string; fin: string }[];
};

export type Teacher = {
  id: string;
  nombre: string;
  apellido: string;
  legajo: string;
  dni: string;
  fechaNacimiento: string;
  email: string;
  telefono: string;
  domicilio?: string;
  especialidad: string;
  horasMaximas: number;
  documentos: DocumentoItem[];
  cargaExterna: CargaExterna[];
  notas?: string;
};

export type Dia = "Lunes" | "Martes" | "Miércoles" | "Jueves" | "Viernes";

export type Assignment = {
  id: string;
  teacherId: string;
  materia: string;
  curso: string;
  dia: Dia;
  modulo: string;
  horas: number;
};

/** Módulo horario perteneciente a un curso. `id` UI = codigo (M1, M2…) */
export type Modulo = { id: string; curso: string; label: string; inicio: string; fin: string };

export type Required = { id: string; curso: string; materia: string; horas: number };

export type HRState = {
  teachers: Teacher[];
  assignments: Assignment[];
  modulos: Modulo[];
  cursos: string[];
  required: Required[];
  loaded: boolean;
  ownerId: string | null;
};

export const DIAS: Dia[] = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

export const MODULOS_DEFAULT: Omit<Modulo, "curso">[] = [
  { id: "M1", label: "M1", inicio: "07:30", fin: "08:30" },
  { id: "M2", label: "M2", inicio: "08:30", fin: "09:30" },
  { id: "R1", label: "Recreo", inicio: "09:30", fin: "09:40" },
  { id: "M3", label: "M3", inicio: "09:40", fin: "10:40" },
  { id: "R2", label: "Recreo", inicio: "10:40", fin: "10:50" },
  { id: "M4", label: "M4", inicio: "10:50", fin: "11:50" },
  { id: "R3", label: "Recreo", inicio: "11:50", fin: "12:00" },
  { id: "M5", label: "M5", inicio: "12:00", fin: "13:00" },
];

const empty: HRState = {
  teachers: [],
  assignments: [],
  modulos: [],
  cursos: [],
  required: [],
  loaded: false,
  ownerId: null,
};

let state: HRState = empty;
const listeners = new Set<() => void>();

// dbId por (curso, codigo) y por nombre de curso
const moduloDbId = new Map<string, string>(); // key = `${curso}__${codigo}`
const cursoDbIdByNombre = new Map<string, string>();

function emit() {
  listeners.forEach((l) => l());
}

function mapTeacher(row: any): Teacher {
  return {
    id: row.id,
    nombre: row.nombre ?? "",
    apellido: row.apellido ?? "",
    legajo: row.legajo ?? "",
    dni: row.dni ?? "",
    fechaNacimiento: row.fecha_nacimiento ?? "",
    email: row.email ?? "",
    telefono: row.telefono ?? "",
    domicilio: row.domicilio ?? "",
    especialidad: row.especialidad ?? "",
    horasMaximas: row.horas_maximas ?? 0,
    documentos: (row.documentos ?? []) as DocumentoItem[],
    cargaExterna: (row.carga_externa ?? []) as CargaExterna[],
    notas: row.notas ?? "",
  };
}

function teacherToRow(t: Omit<Teacher, "id">, ownerId: string) {
  return {
    owner_id: ownerId,
    nombre: t.nombre,
    apellido: t.apellido,
    legajo: t.legajo,
    dni: t.dni,
    fecha_nacimiento: t.fechaNacimiento,
    email: t.email,
    telefono: t.telefono,
    domicilio: t.domicilio ?? null,
    especialidad: t.especialidad,
    horas_maximas: t.horasMaximas,
    documentos: t.documentos as any,
    carga_externa: t.cargaExterna as any,
    notas: t.notas ?? null,
  };
}

function defaultRowsForCurso(ownerId: string, curso: string) {
  return MODULOS_DEFAULT.map((m, i) => ({
    owner_id: ownerId,
    curso,
    codigo: m.id,
    label: m.label,
    inicio: m.inicio,
    fin: m.fin,
    orden: i,
  }));
}

function modulosMatchDefault(curso: string, modulos: Modulo[]) {
  const cm = modulos.filter((m) => m.curso === curso);
  if (cm.length !== MODULOS_DEFAULT.length) return false;
  return MODULOS_DEFAULT.every((d, i) => {
    const x = cm[i];
    return x && x.id === d.id && x.inicio === d.inicio && x.fin === d.fin && x.label === d.label;
  });
}

async function bootstrap(userId: string) {
  state = { ...empty, ownerId: userId };
  emit();
  await refreshAll(userId);

  // 1) Cursos sin módulos → sembrar el horario base
  const cursosSinModulos = state.cursos.filter((c) => !state.modulos.some((m) => m.curso === c));
  // 2) Cursos con módulos antiguos pero SIN asignaciones → reemplazar por el base
  const cursosDesactualizados = state.cursos.filter(
    (c) =>
      state.modulos.some((m) => m.curso === c) &&
      !modulosMatchDefault(c, state.modulos) &&
      !state.assignments.some((a) => a.curso === c),
  );

  let dirty = false;
  if (cursosDesactualizados.length > 0) {
    await supabase
      .from("modulos")
      .delete()
      .eq("owner_id", userId)
      .in("curso", cursosDesactualizados);
    dirty = true;
  }
  const aSembrar = [...cursosSinModulos, ...cursosDesactualizados];
  if (aSembrar.length > 0) {
    const rows = aSembrar.flatMap((c) => defaultRowsForCurso(userId, c));
    const { error } = await supabase.from("modulos").upsert(rows, {
      onConflict: "owner_id,curso,codigo",
    });
    if (error) console.error("No se pudieron crear los horarios base", error);
    dirty = true;
  }
  if (dirty) await refreshAll(userId);
}

async function refreshAll(userId: string) {
  const [t, m, c, asg, req] = await Promise.all([
    supabase.from("teachers").select("*").eq("owner_id", userId).order("apellido"),
    supabase.from("modulos").select("*").eq("owner_id", userId).order("orden"),
    supabase.from("cursos").select("*").eq("owner_id", userId).order("nombre"),
    supabase.from("assignments").select("*").eq("owner_id", userId),
    supabase.from("required_hours").select("*").eq("owner_id", userId),
  ]);

  moduloDbId.clear();
  (m.data ?? []).forEach((r: any) => moduloDbId.set(`${r.curso}__${r.codigo}`, r.id));
  cursoDbIdByNombre.clear();
  (c.data ?? []).forEach((r: any) => cursoDbIdByNombre.set(r.nombre, r.id));

  state = {
    ownerId: userId,
    loaded: true,
    teachers: (t.data ?? []).map(mapTeacher),
    modulos: (m.data ?? []).map((r: any) => ({
      id: r.codigo,
      curso: r.curso,
      label: r.label,
      inicio: r.inicio,
      fin: r.fin,
    })),
    cursos: (c.data ?? []).map((r: any) => r.nombre),
    assignments: (asg.data ?? []).map((r: any) => ({
      id: r.id,
      teacherId: r.teacher_id,
      materia: r.materia,
      curso: r.curso,
      dia: r.dia as Dia,
      modulo: r.modulo,
      horas: r.horas ?? 1,
    })),
    required: (req.data ?? []).map((r: any) => ({
      id: r.id,
      curso: r.curso,
      materia: r.materia,
      horas: r.horas,
    })),
  };
  emit();
}

if (typeof window !== "undefined") {
  supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) bootstrap(data.session.user.id);
  });
  supabase.auth.onAuthStateChange((_evt, session) => {
    if (session?.user) {
      if (session.user.id !== state.ownerId) bootstrap(session.user.id);
    } else {
      state = empty;
      moduloDbId.clear();
      cursoDbIdByNombre.clear();
      emit();
    }
  });
}

function requireOwner(): string {
  if (!state.ownerId) throw new Error("Sin sesión");
  return state.ownerId;
}

function check({ error }: { error: unknown }) {
  if (error) throw error;
}

export const hrStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot() {
    return state;
  },
  getServerSnapshot() {
    return empty;
  },

  async addTeacher(t: Omit<Teacher, "id">) {
    const owner = requireOwner();
    const { error } = await supabase.from("teachers").insert(teacherToRow(t, owner));
    if (error) throw error;
    await refreshAll(owner);
  },
  async updateTeacher(id: string, t: Omit<Teacher, "id">) {
    const owner = requireOwner();
    const { error } = await supabase.from("teachers").update(teacherToRow(t, owner)).eq("id", id);
    if (error) throw error;
    await refreshAll(owner);
  },
  async deleteTeacher(id: string) {
    const owner = requireOwner();
    const { error } = await supabase.from("teachers").delete().eq("id", id);
    if (error) throw error;
    await refreshAll(owner);
  },

  async findOrCreateTeacherByName(name: string): Promise<string> {
    const owner = requireOwner();
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Nombre del docente requerido");
    const existing = state.teachers.find(
      (t) =>
        `${t.apellido} ${t.nombre}`.trim().toLowerCase() === trimmed.toLowerCase() ||
        t.apellido.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) return existing.id;
    const { data, error } = await supabase
      .from("teachers")
      .insert({ owner_id: owner, apellido: trimmed, nombre: "" })
      .select("id")
      .single();
    if (error) throw error;
    await refreshAll(owner);
    return (data as { id: string }).id;
  },

  async addAssignment(a: Omit<Assignment, "id">) {
    const owner = requireOwner();
    const { error } = await supabase.from("assignments").insert({
      owner_id: owner,
      teacher_id: a.teacherId,
      materia: a.materia,
      curso: a.curso,
      dia: a.dia,
      modulo: a.modulo,
      horas: a.horas,
    });
    if (error) throw error;
    await refreshAll(owner);
  },
  async updateAssignment(id: string, patch: Partial<Omit<Assignment, "id">>) {
    const owner = requireOwner();
    const dbPatch: any = {};
    if (patch.teacherId !== undefined) dbPatch.teacher_id = patch.teacherId;
    if (patch.materia !== undefined) dbPatch.materia = patch.materia;
    if (patch.curso !== undefined) dbPatch.curso = patch.curso;
    if (patch.dia !== undefined) dbPatch.dia = patch.dia;
    if (patch.modulo !== undefined) dbPatch.modulo = patch.modulo;
    if (patch.horas !== undefined) dbPatch.horas = patch.horas;
    const { error } = await supabase.from("assignments").update(dbPatch).eq("id", id);
    if (error) throw error;
    await refreshAll(owner);
  },
  async deleteAssignment(id: string) {
    const owner = requireOwner();
    const { error } = await supabase.from("assignments").delete().eq("id", id);
    if (error) throw error;
    await refreshAll(owner);
  },

  async addModulo(curso: string, m: Omit<Modulo, "id" | "curso"> & { id?: string }) {
    const owner = requireOwner();
    if (!curso) throw new Error("Curso requerido");
    const existing = state.modulos.filter((x) => x.curso === curso);
    const codigo = m.id?.trim() || `M${existing.length + 1}`;
    if (existing.some((x) => x.id === codigo)) return;
    const { error } = await supabase.from("modulos").insert({
      owner_id: owner,
      curso,
      codigo,
      label: m.label || codigo,
      inicio: m.inicio,
      fin: m.fin,
      orden: existing.length,
    });
    if (error) throw error;
    await refreshAll(owner);
  },
  async updateModulo(curso: string, codigo: string, patch: Partial<Omit<Modulo, "id" | "curso">>) {
    const owner = requireOwner();
    const dbId = moduloDbId.get(`${curso}__${codigo}`);
    if (!dbId) return;
    const dbPatch: any = {};
    if (patch.label !== undefined) dbPatch.label = patch.label;
    if (patch.inicio !== undefined) dbPatch.inicio = patch.inicio;
    if (patch.fin !== undefined) dbPatch.fin = patch.fin;
    const { error } = await supabase.from("modulos").update(dbPatch).eq("id", dbId);
    if (error) throw error;
    await refreshAll(owner);
  },
  async deleteModulo(curso: string, codigo: string) {
    const owner = requireOwner();
    const dbId = moduloDbId.get(`${curso}__${codigo}`);
    if (!dbId) return;
    check(
      await supabase
        .from("assignments")
        .delete()
        .eq("owner_id", owner)
        .eq("curso", curso)
        .eq("modulo", codigo),
    );
    const { error } = await supabase.from("modulos").delete().eq("id", dbId);
    if (error) throw error;
    await refreshAll(owner);
  },
  async resetModulos(curso: string) {
    const owner = requireOwner();
    check(await supabase.from("assignments").delete().eq("owner_id", owner).eq("curso", curso));
    check(await supabase.from("modulos").delete().eq("owner_id", owner).eq("curso", curso));
    check(
      await supabase.from("modulos").upsert(defaultRowsForCurso(owner, curso), {
        onConflict: "owner_id,curso,codigo",
      }),
    );
    await refreshAll(owner);
  },
  async resetModulosAll() {
    const owner = requireOwner();
    const cursos = Array.from(
      new Set([
        ...state.cursos,
        ...state.required.map((r) => r.curso),
        ...state.assignments.map((a) => a.curso),
      ]),
    ).filter(Boolean);
    if (cursos.length === 0) return;
    check(await supabase.from("assignments").delete().eq("owner_id", owner).in("curso", cursos));
    check(await supabase.from("modulos").delete().eq("owner_id", owner).in("curso", cursos));
    const rows = cursos.flatMap((c) => defaultRowsForCurso(owner, c));
    if (rows.length > 0) {
      check(await supabase.from("modulos").upsert(rows, { onConflict: "owner_id,curso,codigo" }));
    }
    await refreshAll(owner);
  },

  async addCurso(nombre: string) {
    const owner = requireOwner();
    const n = nombre.trim();
    if (!n || state.cursos.includes(n)) return;
    const { error } = await supabase.from("cursos").insert({ owner_id: owner, nombre: n });
    if (error) throw error;
    // Sembrar módulos por defecto para el nuevo curso
    check(
      await supabase.from("modulos").upsert(defaultRowsForCurso(owner, n), {
        onConflict: "owner_id,curso,codigo",
      }),
    );
    await refreshAll(owner);
  },
  async deleteCurso(nombre: string) {
    const owner = requireOwner();
    const dbId = cursoDbIdByNombre.get(nombre);
    if (!dbId) return;
    check(await supabase.from("modulos").delete().eq("owner_id", owner).eq("curso", nombre));
    const { error } = await supabase.from("cursos").delete().eq("id", dbId);
    if (error) throw error;
    await refreshAll(owner);
  },

  async addRequired(curso: string, materia: string, horas = 3) {
    const owner = requireOwner();
    const c = curso.trim();
    const m = materia.trim();
    if (!c || !m) return;
    if (state.required.some((r) => r.curso === c && r.materia === m)) return;
    const { error } = await supabase.from("required_hours").insert({
      owner_id: owner,
      curso: c,
      materia: m,
      horas,
    });
    if (error) throw error;
    await refreshAll(owner);
  },
  async addRequiredToAll(materia: string, horas = 3) {
    const owner = requireOwner();
    const m = materia.trim();
    if (!m) return;
    const allCursos = new Set<string>(state.cursos);
    state.required.forEach((r) => allCursos.add(r.curso));
    state.assignments.forEach((a) => allCursos.add(a.curso));
    const rows = Array.from(allCursos)
      .filter((c) => !state.required.some((r) => r.curso === c && r.materia === m))
      .map((c) => ({ owner_id: owner, curso: c, materia: m, horas }));
    if (rows.length === 0) return;
    const { error } = await supabase.from("required_hours").insert(rows);
    if (error) throw error;
    await refreshAll(owner);
  },
  async updateRequired(id: string, patch: Partial<Pick<Required, "horas" | "materia">>) {
    const owner = requireOwner();
    const { error } = await supabase.from("required_hours").update(patch).eq("id", id);
    if (error) throw error;
    await refreshAll(owner);
  },
  async deleteRequired(id: string) {
    const owner = requireOwner();
    const { error } = await supabase.from("required_hours").delete().eq("id", id);
    if (error) throw error;
    await refreshAll(owner);
  },

  async refresh() {
    if (state.ownerId) await refreshAll(state.ownerId);
  },
};

export function useHR(): HRState {
  return useSyncExternalStore(hrStore.subscribe, hrStore.getSnapshot, hrStore.getServerSnapshot);
}
