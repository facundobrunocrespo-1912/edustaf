import type { Assignment, Modulo, Teacher } from "@/lib/hr-store";
import { DIAS } from "@/lib/hr-store";

function teacherName(t?: Teacher) {
  return t ? `${t.apellido} ${t.nombre}`.trim() : "";
}

function horasInternas(t: Teacher, assignments: Assignment[]) {
  return assignments.filter((a) => a.teacherId === t.id).reduce((s, a) => s + a.horas, 0);
}

function legajoRows(teachers: Teacher[], assignments: Assignment[]) {
  return teachers.map((t) => {
    const interna = horasInternas(t, assignments);
    const externa = t.cargaExterna.reduce((s, c) => s + (Number(c.horas) || 0), 0);
    const docs = t.documentos.length
      ? t.documentos.map((d) => `${d.nombre}: ${d.entregado ? "Entregado" : "Pendiente"}`).join("; ")
      : "";
    return {
      Apellido: t.apellido, Nombre: t.nombre, Legajo: t.legajo, DNI: t.dni,
      "Fecha nac.": t.fechaNacimiento, Email: t.email, "Teléfono": t.telefono,
      Domicilio: t.domicilio ?? "", Especialidad: t.especialidad,
      "Horas colegio": interna, "Horas externas": externa, "Horas totales": interna + externa,
      "Horas máximas": t.horasMaximas, Documentos: docs, Notas: t.notas ?? "",
    };
  });
}

function gridMatrix(curso: string, modulos: Modulo[], assignments: Assignment[], teachers: Teacher[]) {
  const byId = Object.fromEntries(teachers.map((t) => [t.id, t]));
  const head = ["Módulo", "Horario", ...DIAS];
  const body = modulos.map((m) => {
    const isBreak = !/^M/i.test(m.id);
    return [
      m.label, `${m.inicio} - ${m.fin}`,
      ...DIAS.map((d) => isBreak ? "—" : assignments
        .filter((a) => a.curso === curso && a.dia === d && a.modulo === m.id)
        .map((a) => [a.materia, teacherName(byId[a.teacherId])].filter(Boolean).join(" · "))
        .join("\n")),
    ];
  });
  return { head, body };
}

function safe(s: string) { return s.replace(/[^\w\-áéíóúñÁÉÍÓÚÑ ]+/g, "_").trim() || "curso"; }
function sheetName(s: string) { return s.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Hoja"; }

export async function exportLegajosExcel(teachers: Teacher[], assignments: Assignment[]) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(legajoRows(teachers, assignments)), "Legajos");
  const ext = teachers.flatMap((t) => t.cargaExterna.map((c) => ({
    Docente: teacherName(t), "Institución": c.institucion, Materia: c.materia,
    Curso: c.curso ?? "", Horas: c.horas, "Días": c.dias ?? "",
  })));
  if (ext.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ext), "Carga externa");
  XLSX.writeFile(wb, "legajos-edustaff.xlsx");
}

export async function exportLegajosPdf(teachers: Teacher[], assignments: Assignment[]) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(14); doc.text("EduStaff — Legajos del personal", 14, 14);
  const rows = legajoRows(teachers, assignments);
  const cols = ["Apellido", "Nombre", "Legajo", "DNI", "Fecha nac.", "Email", "Teléfono", "Especialidad", "Horas colegio", "Horas externas", "Horas totales", "Documentos"] as const;
  autoTable(doc, {
    startY: 20, head: [cols as unknown as string[]],
    body: rows.map((r) => cols.map((c) => String(r[c] ?? ""))),
    styles: { fontSize: 7 }, headStyles: { fillColor: [30, 64, 175] },
  });
  doc.save("legajos-edustaff.pdf");
}

type GridInput = { cursos: string[]; modulosFor: (c: string) => Modulo[]; assignments: Assignment[]; teachers: Teacher[] };

export async function exportGrillasExcel({ cursos, modulosFor, assignments, teachers }: GridInput) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const used = new Set<string>();
  cursos.forEach((c) => {
    const { head, body } = gridMatrix(c, modulosFor(c), assignments, teachers);
    const ws = XLSX.utils.aoa_to_sheet([[`Curso: ${c}`], head, ...body]);
    ws["!cols"] = [{ wch: 10 }, { wch: 14 }, ...DIAS.map(() => ({ wch: 32 }))];
    let n = sheetName(c); let i = 2;
    while (used.has(n)) n = sheetName(`${c} ${i++}`);
    used.add(n);
    XLSX.utils.book_append_sheet(wb, ws, n);
  });
  XLSX.writeFile(wb, cursos.length === 1 ? `grilla-${safe(cursos[0])}.xlsx` : "grillas-edustaff.xlsx");
}

export async function exportGrillasPdf({ cursos, modulosFor, assignments, teachers }: GridInput) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "landscape" });
  cursos.forEach((c, i) => {
    if (i > 0) doc.addPage();
    doc.setFontSize(14); doc.text(`EduStaff — Grilla horaria: ${c}`, 14, 14);
    const { head, body } = gridMatrix(c, modulosFor(c), assignments, teachers);
    autoTable(doc, {
      startY: 20, head: [head], body,
      styles: { fontSize: 9, cellPadding: 2, valign: "middle" },
      headStyles: { fillColor: [30, 64, 175] },
      columnStyles: { 0: { cellWidth: 20 }, 1: { cellWidth: 28 } },
    });
  });
  doc.save(cursos.length === 1 ? `grilla-${safe(cursos[0])}.pdf` : "grillas-edustaff.pdf");
}
