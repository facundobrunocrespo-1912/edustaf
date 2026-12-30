import { describe, test, expect } from "bun:test";
import { teacherSchedule, slotsInRange, validTimeRange } from "../lib/teacher-schedule";

const assignments = [
  { id: "a", teacherId: "t", curso: "1A", modulo: "M1", dia: "Lunes", materia: "Historia", horas: 1 },
  { id: "b", teacherId: "otro", curso: "1A", modulo: "M1", dia: "Martes", materia: "Química", horas: 1 },
  { id: "c", teacherId: "t", curso: "2A", modulo: "M1", dia: "Martes", materia: "Historia", horas: 1 },
];
const modulos = [{ id: "M1", curso: "1A", inicio: "07:30", fin: "08:30" }, { id: "M1", curso: "2A", inicio: "08:00", fin: "09:00" }];
describe("Grilla docente", () => {
  test("muestra solo ese docente y respeta el horario de cada curso", () => {
    const { slots } = teacherSchedule("t", assignments, modulos, []);
    expect(slots.map((s) => [s.id, s.dia, s.inicio, s.fin])).toEqual([["a", "Lunes", "07:30", "08:30"], ["c", "Martes", "08:00", "09:00"]]);
  });
  test("incorpora clases externas por día y hora, conservando cargas antiguas", () => {
    const cargas = [{ id: "e", institucion: "Otro colegio", materia: "Biología", curso: "3A", horas: 2, horarios: [{ dia: "Lunes", inicio: "08:00", fin: "10:00" }] }, { id: "vieja", dias: "Lun", horas: 3 }];
    const { slots, rows } = teacherSchedule("t", assignments, modulos, cargas);
    expect(slots).toHaveLength(3);
    expect(rows).toEqual([{ inicio: "07:30", fin: "08:00" }, { inicio: "08:00", fin: "08:30" }, { inicio: "08:30", fin: "09:00" }, { inicio: "09:00", fin: "10:00" }]);
    expect(slotsInRange(slots, "Lunes", "08:00", "08:30")).toHaveLength(2);
    expect(slotsInRange(slots, "Lunes", "08:30", "09:00").map((s) => s.id)).toEqual(["e-0"]);
    expect(cargas[1]).toEqual({ id: "vieja", dias: "Lun", horas: 3 });
  });
  test("rechaza horas vacías, inválidas o fin anterior al inicio", () => {
    for (const [inicio, fin] of [["", "10:00"], ["25:00", "26:00"], ["09:00", "08:00"], ["09:00", "09:00"]]) expect(validTimeRange(inicio, fin)).toBe(false);
    expect(validTimeRange("07:30", "08:30")).toBe(true);
  });
  test("informa asignaciones sin módulo en vez de inventar su horario", () => {
    const { slots, unresolved } = teacherSchedule("t", assignments, [], []);
    expect(slots).toEqual([]);
    expect(unresolved.map((a) => a.id)).toEqual(["a", "c"]);
    expect(teacherSchedule(undefined, assignments, modulos, []).rows).toEqual([]);
  });
});