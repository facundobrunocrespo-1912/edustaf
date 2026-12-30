import { describe, test, expect } from "bun:test";
import { emptyStudent, studentSchema } from "../lib/students";

describe("Legajos de alumnos", () => {
  test("nombre y apellido son obligatorios", () => {
    expect(studentSchema.safeParse({ ...emptyStudent, nombre: "  ", apellido: "Pérez" }).success).toBe(false);
    expect(studentSchema.safeParse({ ...emptyStudent, nombre: "Ana", apellido: "  " }).success).toBe(false);
  });
  test("los datos adicionales pueden completarse más adelante", () => {
    expect(studentSchema.parse({ ...emptyStudent, nombre: " Ana ", apellido: " Pérez " }).nombre).toBe("Ana");
  });
  test("conserva datos del responsable, documentos y salud", () => {
    const form = { ...emptyStudent, nombre: "Ana", apellido: "Pérez", responsable: "María Pérez", email_responsable: "maria@example.com", salud: "Alergia informada", documentos: [{ nombre: "DNI", entregado: true }, { nombre: "Ficha médica", entregado: false }] };
    expect(studentSchema.parse(form)).toEqual(form);
  });
  test("rechaza email inválido y documentos sin nombre", () => {
    const base = { ...emptyStudent, nombre: "Ana", apellido: "Pérez" };
    expect(studentSchema.safeParse({ ...base, email_responsable: "inválido" }).success).toBe(false);
    expect(studentSchema.safeParse({ ...base, documentos: [{ nombre: " ", entregado: false }] }).success).toBe(false);
  });
});