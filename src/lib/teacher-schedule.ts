import type { Assignment, CargaExterna, Dia, Modulo } from "./hr-store";

export type TeacherSlot = {
  id: string; dia: Dia; inicio: string; fin: string;
  materia: string; curso: string; institucion: string; externa: boolean;
};

export function validTimeRange(inicio: string, fin: string) {
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  return time.test(inicio) && time.test(fin) && inicio < fin;
}

export function teacherSchedule(teacherId: string | undefined, assignments: Assignment[], modulos: Modulo[], cargas: CargaExterna[]) {
  const slots: TeacherSlot[] = [];
  const unresolved: Assignment[] = [];
  for (const a of assignments.filter((a) => teacherId && a.teacherId === teacherId)) {
    const m = modulos.find((m) => m.curso === a.curso && m.id === a.modulo);
    if (!m || !validTimeRange(m.inicio, m.fin)) { unresolved.push(a); continue; }
    slots.push({ id: a.id, dia: a.dia, inicio: m.inicio, fin: m.fin, materia: a.materia, curso: a.curso, institucion: "Este colegio", externa: false });
  }
  for (const c of cargas) {
    (c.horarios ?? []).forEach((h, i) => {
      if (validTimeRange(h.inicio, h.fin)) slots.push({ id: `${c.id}-${i}`, ...h, materia: c.materia, curso: c.curso ?? "", institucion: c.institucion, externa: true });
    });
  }
  const times = [...new Set(slots.flatMap((s) => [s.inicio, s.fin]))].sort();
  const rows = times.slice(0, -1).map((inicio, i) => ({ inicio, fin: times[i + 1] }));
  return { slots, rows, unresolved };
}

export function slotsInRange(slots: TeacherSlot[], dia: Dia, inicio: string, fin: string) {
  return slots.filter((s) => s.dia === dia && s.inicio < fin && s.fin > inicio);
}