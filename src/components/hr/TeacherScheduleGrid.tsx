import { DIAS, type Assignment, type CargaExterna, type Modulo } from "@/lib/hr-store";
import { slotsInRange, teacherSchedule } from "@/lib/teacher-schedule";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export function TeacherScheduleGrid({ teacherId, assignments, modulos, cargas }: {
  teacherId?: string; assignments: Assignment[]; modulos: Modulo[]; cargas: CargaExterna[];
}) {
  const { slots, rows, unresolved } = teacherSchedule(teacherId, assignments, modulos, cargas);
  return (
    <section className="min-w-0 space-y-3" aria-label="Grilla semanal del docente">
      <h4 className="text-sm font-semibold">Grilla semanal del docente</h4>
      <p className="text-xs text-muted-foreground">Las clases de este colegio se toman de la grilla de cursos. Las externas se completan debajo. Cada bloque muestra su horario original.</p>
      <div className="flex flex-wrap gap-2"><Badge>Este colegio</Badge><Badge variant="outline">Otros colegios</Badge></div>
      {rows.length === 0 ? <p className="rounded-md border p-4 text-sm text-muted-foreground">Sin horarios registrados. Asigná clases en la grilla de cursos o agregá horarios externos.</p> : (
        <div className="rounded-md border">
          <Table className="min-w-[700px] table-fixed" aria-label="Horarios semanales del docente">
            <TableHeader><TableRow className="bg-muted"><TableHead className="w-28 text-foreground">Horario</TableHead>{DIAS.map((dia) => <TableHead key={dia} className="text-foreground">{dia}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{rows.map(({ inicio, fin }) => <TableRow key={inicio}>
              <TableHead scope="row" className="align-top text-xs tabular-nums text-foreground">{inicio} – {fin}</TableHead>
              {DIAS.map((dia) => {
                const matches = slotsInRange(slots, dia, inicio, fin);
                return <TableCell key={dia} className="border-l align-top">
                  {matches.length === 0 ? <span className="text-muted-foreground">—</span> : <div className="space-y-2">
                    {matches.map((s) => <div key={s.id} className={`rounded-md border p-2 text-xs ${s.externa ? "bg-muted" : "border-primary/30 bg-primary/10"}`}>
                      <p className="font-semibold break-words">{s.materia || "Sin materia"}</p>
                      <p className="break-words">{s.curso || "Sin curso"}</p>
                      <p className="break-words text-muted-foreground">{s.institucion || "Otra institución"}</p>
                      <p className="mt-1 tabular-nums">{s.inicio} – {s.fin}</p>
                    </div>)}
                    {matches.length > 1 && <p className="font-medium text-xs text-destructive">Horarios superpuestos</p>}
                  </div>}
                </TableCell>;
              })}
            </TableRow>)}</TableBody>
          </Table>
        </div>
      )}
      {unresolved.length > 0 && <p className="text-sm text-destructive">Sin horario definido: {unresolved.map((a) => `${a.materia} · ${a.curso} · ${a.dia} · ${a.modulo}`).join("; ")}. Revisá los módulos de esos cursos.</p>}
      {cargas.some((c) => !c.horarios?.length) && <p className="text-xs text-muted-foreground">Hay cargas externas sin horario detallado. Se conservan en el legajo, pero no aparecen en la grilla hasta completar día, inicio y fin.</p>}
    </section>
  );
}