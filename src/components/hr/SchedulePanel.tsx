import { useMemo, useState } from "react";
import { ConfirmDelete } from "@/components/hr/ConfirmDelete";
import { runAction } from "@/lib/run-action";
import { ExportMenu } from "@/components/hr/ExportMenu";
import { exportGrillasExcel, exportGrillasPdf } from "@/lib/exporters";
import {
  hrStore,
  useHR,
  DIAS,
  MODULOS_DEFAULT,
  type Assignment,
  type Dia,
  type Modulo,
} from "@/lib/hr-store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Plus,
  Trash2,
  AlertTriangle,
  GripVertical,
  X,
  Clock,
  RotateCcw,
  BookOpen,
  Library,
  Check,
  ChevronsUpDown,
  Copy,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const MATERIAS_PREDEFINIDAS = [
  "Historia",
  "Matemática",
  "Ciencias Sociales",
  "Ciencias Naturales",
  "Geografía",
  "Construcción de la Ciudadanía",
  "Política y Ciudadanía",
  "Biología",
  "Química",
  "Prácticas del Lenguaje",
  "Literatura",
  "Filosofía",
  "Sociología",
];

type FormState = Omit<Assignment, "id"> & { teacherName: string };

const emptyForm: FormState = {
  teacherId: "",
  teacherName: "",
  materia: "",
  curso: "",
  dia: "Lunes",
  modulo: "M1",
  horas: 1,
};

type DragPayload =
  { kind: "pending"; materia: string; curso: string } | { kind: "assignment"; id: string };

export function SchedulePanel() {
  const { teachers, assignments, required, modulos, cursos: cursosStore } = useHR();

  const cursos = useMemo(() => {
    const set = new Set<string>(cursosStore);
    required.forEach((r) => set.add(r.curso));
    assignments.forEach((a) => set.add(a.curso));
    return Array.from(set).sort();
  }, [cursosStore, required, assignments]);

  const [cursoSel, setCursoSel] = useState<string>(cursos[0] ?? "");

  if (cursos.length && !cursos.includes(cursoSel)) setCursoSel(cursos[0]);

  const teachersById = useMemo(
    () => Object.fromEntries(teachers.map((t) => [t.id, t])),
    [teachers],
  );

  // Módulos visibles del curso seleccionado
  const modulosVisibles = useMemo<Modulo[]>(() => {
    const propios = modulos.filter((m) => m.curso === cursoSel);
    return propios.length > 0 ? propios : MODULOS_DEFAULT.map((m) => ({ ...m, curso: cursoSel }));
  }, [modulos, cursoSel]);

  // Asignaciones del curso seleccionado
  const visibles = useMemo(
    () => assignments.filter((a) => a.curso === cursoSel),
    [assignments, cursoSel],
  );

  // Map celda -> asignaciones
  const grid = useMemo(() => {
    const m = new Map<string, Assignment[]>();
    visibles.forEach((a: Assignment) => {
      const k = `${a.dia}__${a.modulo}`;
      const arr = m.get(k) ?? [];
      arr.push(a);
      m.set(k, arr);
    });
    return m;
  }, [visibles]);

  // Materias pendientes del curso
  const pendientes = useMemo(() => {
    return required
      .filter((r) => r.curso === cursoSel)
      .map((r) => {
        const cubiertas = assignments
          .filter((a) => a.curso === r.curso && a.materia === r.materia)
          .reduce((s, a) => s + a.horas, 0);
        return { ...r, cubiertas, faltan: Math.max(0, r.horas - cubiertas) };
      });
  }, [required, assignments, cursoSel]);

  // Conflictos (mismo profe o curso en misma celda)
  const conflictos = useMemo(() => {
    const set = new Set<string>();
    const byProf = new Map<string, Assignment[]>();
    const byCurso = new Map<string, Assignment[]>();
    assignments.forEach((a) => {
      const c = `${a.dia}__${a.modulo}`;
      if (a.teacherId) {
        const k = `p:${a.teacherId}:${c}`;
        byProf.set(k, [...(byProf.get(k) ?? []), a]);
      }
      const kc = `c:${a.curso}:${c}`;
      byCurso.set(kc, [...(byCurso.get(kc) ?? []), a]);
    });
    [byProf, byCurso].forEach((m) => {
      m.forEach((arr) => {
        if (arr.length > 1) arr.forEach((x) => set.add(x.id));
      });
    });
    return set;
  }, [assignments]);

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const openCell = (dia: Dia, modulo: string, preset?: Partial<Assignment>) => {
    const base: FormState = {
      ...emptyForm,
      dia,
      modulo,
      curso: cursoSel || preset?.curso || "",
      teacherId: preset?.teacherId ?? "",
      teacherName: "",
      materia: preset?.materia ?? "",
    };
    setForm(base);
    setEditingId(null);
    setOpen(true);
  };

  const openEdit = (a: Assignment) => {
    const t = teachersById[a.teacherId];
    const name = t ? `${t.apellido}${t.nombre ? ` ${t.nombre}` : ""}`.trim() : "";
    setForm({
      teacherId: a.teacherId,
      teacherName: name,
      materia: a.materia,
      curso: a.curso,
      dia: a.dia,
      modulo: a.modulo,
      horas: a.horas,
    });
    setEditingId(a.id);
    setOpen(true);
  };

  // Conflicto en tiempo real para el formulario (mismo docente, día y módulo en otro curso)
  const formTeacherConflict = useMemo(() => {
    if (!form.teacherId || !form.dia || !form.modulo) return null;
    return (
      assignments.find(
        (a) =>
          a.id !== editingId &&
          a.teacherId === form.teacherId &&
          a.dia === form.dia &&
          a.modulo === form.modulo,
      ) ?? null
    );
  }, [assignments, form.teacherId, form.dia, form.modulo, editingId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.materia.trim() || !form.curso.trim() || !form.teacherName.trim()) {
      toast.error("Completá materia, curso y docente");
      return;
    }
    if (formTeacherConflict) {
      toast.error("El docente ya tiene una asignación en este horario");
      return;
    }
    try {
      const teacherId =
        form.teacherId || (await hrStore.findOrCreateTeacherByName(form.teacherName));
      const { teacherName: _omit, ...payload } = { ...form, teacherId };
      if (editingId) {
        await hrStore.updateAssignment(editingId, payload);
        toast.success("Asignación actualizada");
      } else {
        await hrStore.addAssignment(payload);
        toast.success("Asignación creada");
      }
      setOpen(false);
    } catch (err: any) {
      toast.error(err?.message ?? "Error al guardar");
    }
  };

  // Duplicar asignación al siguiente módulo del mismo día
  const duplicateNext = async (a: Assignment) => {
    const idx = modulosVisibles.findIndex((m) => m.id === a.modulo);
    const next = modulosVisibles[idx + 1];
    if (!next) {
      toast.error("No hay módulo siguiente");
      return;
    }
    const conflict = assignments.find(
      (x) => x.teacherId === a.teacherId && x.dia === a.dia && x.modulo === next.id,
    );
    if (conflict) {
      toast.error("El docente ya tiene clase en " + next.label);
      return;
    }
    try {
      await hrStore.addAssignment({
        teacherId: a.teacherId,
        materia: a.materia,
        curso: a.curso,
        dia: a.dia,
        modulo: next.id,
        horas: 1,
      });
      toast.success(`Duplicada a ${next.label}`);
    } catch (err: any) {
      toast.error(err?.message ?? "Error al duplicar");
    }
  };

  const onDragStart = (e: React.DragEvent, payload: DragPayload) => {
    e.dataTransfer.setData("application/json", JSON.stringify(payload));
    e.dataTransfer.effectAllowed = "move";
  };
  const onDropCell = (e: React.DragEvent, dia: Dia, modulo: string) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData("application/json");
    if (!raw) return;
    const payload = JSON.parse(raw) as DragPayload;
    if (payload.kind === "assignment") {
      void runAction(hrStore.updateAssignment(payload.id, { dia, modulo }), "Asignación movida");
    } else {
      openCell(dia, modulo, { materia: payload.materia, curso: payload.curso });
    }
  };
  const allowDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  // Módulos disponibles en el dialog: los del curso del form (o todos si no hay)
  const modulosForForm = useMemo(() => {
    const list = modulos.filter((m) => m.curso === form.curso);
    if (list.length > 0) return list;
    if (form.curso) return MODULOS_DEFAULT.map((m) => ({ ...m, curso: form.curso }));
    return modulos.length > 0 ? modulos : MODULOS_DEFAULT.map((m) => ({ ...m, curso: "" }));
  }, [modulos, form.curso]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <CardTitle>Diseñador de Grilla</CardTitle>
            <CardDescription>
              Arrastrá materias o asignaciones a los módulos. Los horarios se personalizan por
              curso.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-48">
              <Label className="text-xs">Curso</Label>
              <Select value={cursoSel} onValueChange={setCursoSel}>
                <SelectTrigger aria-label="Curso">
                  <SelectValue placeholder="Elegí un curso…" />
                </SelectTrigger>
                <SelectContent>
                  {cursos.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <CursosManager />
            {cursoSel && <ModulosManager curso={cursoSel} />}
            {cursos.length > 0 &&
              (() => {
                const modulosFor = (c: string) => {
                  const p = modulos.filter((m) => m.curso === c);
                  return p.length ? p : MODULOS_DEFAULT.map((m) => ({ ...m, curso: c }));
                };
                const base = { modulosFor, assignments, teachers };
                return (
                  <ExportMenu
                    options={[
                      { separator: `Curso actual${cursoSel ? `: ${cursoSel}` : ""}` },
                      ...(cursoSel
                        ? [
                            {
                              label: "PDF",
                              run: () => exportGrillasPdf({ ...base, cursos: [cursoSel] }),
                            },
                            {
                              label: "Excel",
                              run: () => exportGrillasExcel({ ...base, cursos: [cursoSel] }),
                            },
                          ]
                        : []),
                      { separator: "Todos los cursos" },
                      {
                        label: "PDF (una página por curso)",
                        run: () => exportGrillasPdf({ ...base, cursos }),
                      },
                      {
                        label: "Excel (una hoja por curso)",
                        run: () => exportGrillasExcel({ ...base, cursos }),
                      },
                    ]}
                  />
                );
              })()}
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
            {cursoSel && (
              <aside className="rounded-lg border-2 border-border bg-card p-3 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:order-first">
                <div className="mb-2">
                  <div className="text-sm font-semibold">Materias del curso</div>
                  <div className="text-xs text-foreground/70">
                    Arrastrá a la grilla para asignar
                  </div>
                </div>
                <MateriasAdder curso={cursoSel} />
                <div className="space-y-2">
                  {pendientes.length === 0 && (
                    <p className="text-xs text-foreground/70">
                      No hay materias cargadas para este curso. Agregá una arriba.
                    </p>
                  )}
                  {pendientes.map((p) => (
                    <div
                      key={p.id}
                      draggable={p.faltan > 0}
                      onDragStart={(e) =>
                        onDragStart(e, { kind: "pending", materia: p.materia, curso: p.curso })
                      }
                      className={cn(
                        "group rounded-md border-2 p-2 text-xs",
                        p.faltan > 0
                          ? "cursor-grab border-border bg-background hover:border-primary/60"
                          : "border-border bg-muted/50 opacity-70",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 font-medium">
                          <GripVertical className="h-3 w-3 text-foreground/60" />
                          {p.materia}
                        </div>
                        <div className="flex items-center gap-1">
                          <Badge
                            variant={p.faltan === 0 ? "outline" : "secondary"}
                            className="tabular-nums"
                          >
                            {p.cubiertas}/{p.horas}h
                          </Badge>
                          <ConfirmDelete
                            title="¿Eliminar materia?"
                            description={`Se quitará ${p.materia} de ${p.curso}.`}
                            onConfirm={() =>
                              void runAction(hrStore.deleteRequired(p.id), "Materia eliminada")
                            }
                          >
                            <button
                              type="button"
                              className="rounded p-1 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
                              aria-label={`Eliminar ${p.materia}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </ConfirmDelete>
                        </div>
                      </div>
                      {p.faltan > 0 && (
                        <div className="mt-1 text-[11px] text-amber-600">Faltan {p.faltan}h</div>
                      )}
                    </div>
                  ))}
                </div>
              </aside>
            )}

            <div className="overflow-x-auto rounded-lg border-2 border-border">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-muted/70">
                  <tr>
                    <th className="w-24 border-b-2 border-r-2 border-border p-2 text-left font-semibold">
                      Módulo
                    </th>
                    {DIAS.map((d) => (
                      <th
                        key={d}
                        className="border-b-2 border-r border-border p-2 text-left font-semibold last:border-r-0"
                      >
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {modulosVisibles.length === 0 && (
                    <tr>
                      <td
                        colSpan={DIAS.length + 1}
                        className="p-6 text-center text-xs text-foreground/70"
                      >
                        Este curso aún no tiene módulos horarios. Agregá uno desde “Horarios”.
                      </td>
                    </tr>
                  )}
                  {modulosVisibles.map((m: Modulo) => (
                    <tr key={`${m.curso}-${m.id}`}>
                      <td className="border-b border-r-2 border-border p-2 align-top">
                        <div className="font-semibold">{m.label}</div>
                        <div className="text-[11px] font-medium text-foreground/70 tabular-nums">
                          {m.inicio}–{m.fin}
                        </div>
                      </td>
                      {DIAS.map((d) => {
                        const items = grid.get(`${d}__${m.id}`) ?? [];
                        return (
                          <td
                            key={d}
                            onDragOver={allowDrop}
                            onDrop={(e) => onDropCell(e, d, m.id)}
                            className="border-b border-r border-border p-1.5 align-top last:border-r-0"
                          >
                            <div className="flex min-h-16 flex-col gap-1">
                              {items.map((a) => {
                                const t = teachersById[a.teacherId];
                                const conflict = conflictos.has(a.id);
                                return (
                                  <div
                                    key={a.id}
                                    draggable
                                    onDragStart={(e) =>
                                      onDragStart(e, { kind: "assignment", id: a.id })
                                    }
                                    className={cn(
                                      "group cursor-grab rounded-md border-2 p-1.5 text-xs transition-shadow hover:shadow-md",
                                      conflict
                                        ? "border-destructive/70 bg-destructive/10"
                                        : "border-primary/50 bg-primary/10",
                                    )}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <button
                                        type="button"
                                        onClick={() => openEdit(a)}
                                        aria-label={`Editar ${a.materia}, ${a.dia}, ${m.label}`}
                                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-1 rounded text-left font-semibold hover:underline"
                                      >
                                        <GripVertical className="h-3 w-3 shrink-0 text-foreground/60" />
                                        <span className="truncate">{a.materia}</span>
                                      </button>
                                      <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
                                        <button
                                          type="button"
                                          onClick={() => duplicateNext(a)}
                                          className="rounded p-0.5 hover:bg-background/60"
                                          aria-label="Duplicar al módulo siguiente"
                                          title="Duplicar al módulo siguiente"
                                        >
                                          <Copy className="h-3 w-3" />
                                        </button>
                                        <ConfirmDelete
                                          title="¿Eliminar asignación?"
                                          description={`${a.materia}, ${a.dia}, ${m.label}.`}
                                          onConfirm={() =>
                                            void runAction(
                                              hrStore.deleteAssignment(a.id),
                                              "Asignación eliminada",
                                            )
                                          }
                                        >
                                          <button
                                            type="button"
                                            className="rounded p-0.5 hover:bg-background/60"
                                            aria-label={`Eliminar ${a.materia}`}
                                          >
                                            <X className="h-3 w-3" />
                                          </button>
                                        </ConfirmDelete>
                                      </div>
                                    </div>
                                    <div className="truncate text-[11px] text-foreground/75">
                                      {t && (t.apellido || t.nombre)
                                        ? `${t.apellido}${t.nombre ? ` ${t.nombre}` : ""}`
                                        : "Sin docente"}
                                    </div>
                                    {conflict && (
                                      <div className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-destructive">
                                        <AlertTriangle className="h-3 w-3" />
                                        Conflicto
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              <button
                                type="button"
                                onClick={() => openCell(d, m.id)}
                                className="mt-auto rounded-md border border-dashed border-foreground/30 py-1 text-[11px] text-foreground/60 opacity-0 transition-opacity hover:bg-muted/40 hover:text-foreground hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                                aria-label={`Asignar el ${d}, ${m.label}`}
                              >
                                + Asignar
                              </button>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar asignación" : "Nueva asignación"}</DialogTitle>
            <DialogDescription>
              {form.dia} · Módulo {form.modulo}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="as-materia">Materia</Label>
                <Input
                  id="as-materia"
                  name="materia"
                  autoComplete="off"
                  value={form.materia}
                  onChange={(e) => setForm({ ...form, materia: e.target.value })}
                  placeholder="Ej.: Matemática…"
                />
              </div>
              <div>
                <Label htmlFor="as-curso">Curso</Label>
                <Input
                  id="as-curso"
                  name="curso"
                  autoComplete="off"
                  value={form.curso}
                  onChange={(e) => setForm({ ...form, curso: e.target.value })}
                  placeholder="Ej.: 1er año A…"
                />
              </div>
            </div>
            <div>
              <Label>Docente</Label>
              <TeacherCombobox
                teachers={teachers}
                value={form.teacherId}
                valueName={form.teacherName}
                onSelect={(id, name) => setForm({ ...form, teacherId: id, teacherName: name })}
              />
              {formTeacherConflict && (
                <div
                  role="alert"
                  className="mt-2 flex items-start gap-2 rounded-md border-2 border-destructive/60 bg-destructive/10 p-2 text-xs text-destructive"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <div>
                    El docente ya tiene una asignación en este horario
                    <div className="text-[11px] opacity-80">
                      {formTeacherConflict.materia} · {formTeacherConflict.curso}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Día</Label>
                <Select value={form.dia} onValueChange={(v) => setForm({ ...form, dia: v as Dia })}>
                  <SelectTrigger aria-label="Día">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DIAS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Módulo</Label>
                <Select value={form.modulo} onValueChange={(v) => setForm({ ...form, modulo: v })}>
                  <SelectTrigger aria-label="Módulo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {modulosForForm.map((m) => (
                      <SelectItem key={`${m.curso}-${m.id}`} value={m.id}>
                        {m.label} ({m.inicio}–{m.fin})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="as-horas">Horas cátedra (módulos)</Label>
              <Input
                id="as-horas"
                type="number"
                min={1}
                max={4}
                value={form.horas}
                onChange={(e) => setForm({ ...form, horas: Number(e.target.value) || 1 })}
              />
            </div>
            <DialogFooter>
              {editingId && (
                <ConfirmDelete
                  title="¿Eliminar asignación?"
                  description="Esta acción no se puede deshacer."
                  onConfirm={() =>
                    void runAction(
                      hrStore.deleteAssignment(editingId),
                      "Asignación eliminada",
                    ).then((ok) => ok && setOpen(false))
                  }
                >
                  <Button type="button" variant="destructive">
                    <Trash2 className="mr-1 h-4 w-4" />
                    Eliminar
                  </Button>
                </ConfirmDelete>
              )}
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={!!formTeacherConflict}>
                {editingId ? "Guardar" : "Crear"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ModulosManager({ curso }: { curso: string }) {
  const { modulos } = useHR();
  const modulosCurso = useMemo(() => modulos.filter((m) => m.curso === curso), [modulos, curso]);
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("");
  const [label, setLabel] = useState("");
  const [inicio, setInicio] = useState("13:30");
  const [fin, setFin] = useState("14:10");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Clock className="mr-2 h-4 w-4" />
          Horarios
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Módulos horarios — {curso}</DialogTitle>
          <DialogDescription>
            Personalizá los horarios de este curso. Cada módulo es una franja de la jornada.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {modulosCurso.map((m) => (
            <div
              key={m.id}
              className="grid grid-cols-[60px_1fr_1fr_1fr_auto] items-center gap-2 rounded-md border px-2 py-1.5"
            >
              <div className="text-xs font-semibold text-muted-foreground">{m.id}</div>
              <Input
                key={m.label}
                aria-label={`Nombre de ${m.id}`}
                defaultValue={m.label}
                onBlur={(e) => {
                  if (e.target.value !== m.label)
                    void runAction(hrStore.updateModulo(curso, m.id, { label: e.target.value }));
                }}
              />
              <Input
                key={m.inicio}
                type="time"
                aria-label={`Inicio de ${m.id}`}
                defaultValue={m.inicio}
                onBlur={(e) => {
                  if (e.target.value !== m.inicio)
                    void runAction(hrStore.updateModulo(curso, m.id, { inicio: e.target.value }));
                }}
              />
              <Input
                key={m.fin}
                type="time"
                aria-label={`Fin de ${m.id}`}
                defaultValue={m.fin}
                onBlur={(e) => {
                  if (e.target.value !== m.fin)
                    void runAction(hrStore.updateModulo(curso, m.id, { fin: e.target.value }));
                }}
              />
              <ConfirmDelete
                title="¿Eliminar módulo?"
                description={`Se borrará ${m.label} y todas sus asignaciones en ${curso}.`}
                onConfirm={() =>
                  void runAction(hrStore.deleteModulo(curso, m.id), "Módulo eliminado")
                }
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Eliminar módulo ${m.label}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </ConfirmDelete>
            </div>
          ))}
          {modulosCurso.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No hay módulos para este curso. Agregá al menos uno.
            </p>
          )}
        </div>

        <div className="mt-3 rounded-md border bg-muted/30 p-3">
          <div className="mb-2 text-xs font-semibold">Agregar módulo</div>
          <div className="grid grid-cols-[80px_1fr_1fr_1fr_auto] items-end gap-2">
            <div>
              <Label className="text-[10px]">ID</Label>
              <Input
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder={`M${modulosCurso.length + 1}`}
              />
            </div>
            <div>
              <Label className="text-[10px]">Nombre</Label>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Ej: M9 o Recreo"
              />
            </div>
            <div>
              <Label className="text-[10px]">Inicio</Label>
              <Input type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} />
            </div>
            <div>
              <Label className="text-[10px]">Fin</Label>
              <Input type="time" value={fin} onChange={(e) => setFin(e.target.value)} />
            </div>
            <Button
              type="button"
              aria-label="Agregar módulo"
              onClick={() => {
                if (!inicio || !fin) {
                  toast.error("Definí inicio y fin");
                  return;
                }
                const finalId = id.trim() || `M${modulosCurso.length + 1}`;
                void runAction(
                  hrStore.addModulo(curso, {
                    id: finalId,
                    label: label.trim() || finalId,
                    inicio,
                    fin,
                  }),
                  "Módulo agregado",
                ).then((ok) => {
                  if (ok) {
                    setId("");
                    setLabel("");
                  }
                });
              }}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <DialogFooter className="sm:justify-between">
          <ConfirmDelete
            title="¿Restablecer horarios?"
            action="Restablecer"
            description={`Se borrarán TODAS las asignaciones y los módulos propios de ${curso}.`}
            onConfirm={() => void runAction(hrStore.resetModulos(curso), "Horarios restablecidos")}
          >
            <Button type="button" variant="ghost">
              <RotateCcw className="mr-2 h-4 w-4" />
              Restablecer
            </Button>
          </ConfirmDelete>
          <Button type="button" onClick={() => setOpen(false)}>
            Listo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CursosManager() {
  const { cursos, assignments, required } = useHR();
  const [open, setOpen] = useState(false);
  const [nombre, setNombre] = useState("");

  const allCursos = useMemo(() => {
    const set = new Set<string>(cursos);
    required.forEach((r) => set.add(r.curso));
    assignments.forEach((a) => set.add(a.curso));
    return Array.from(set).sort();
  }, [cursos, required, assignments]);

  const inUse = (c: string) =>
    assignments.some((a) => a.curso === c) || required.some((r) => r.curso === c);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <BookOpen className="mr-2 h-4 w-4" />
          Cursos
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cursos / Divisiones</DialogTitle>
          <DialogDescription>Agregá los cursos que se mostrarán en la grilla.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {allCursos.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Aún no hay cursos. Agregá el primero abajo.
            </p>
          )}
          {allCursos.map((c) => {
            const used = inUse(c);
            return (
              <div
                key={c}
                className="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <div className="text-sm font-medium">{c}</div>
                <ConfirmDelete
                  title="¿Eliminar curso?"
                  description={`Se eliminará ${c} y sus horarios.`}
                  onConfirm={() => void runAction(hrStore.deleteCurso(c), "Curso eliminado")}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={used}
                    aria-label={`Eliminar curso ${c}`}
                    title={used ? "El curso tiene materias o asignaciones" : "Eliminar curso"}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </ConfirmDelete>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Input
            aria-label="Nombre del curso"
            placeholder="Ej.: 4to año B…"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (!nombre.trim()) return;
                void runAction(hrStore.addCurso(nombre.trim()), "Curso agregado").then(
                  (ok) => ok && setNombre(""),
                );
              }
            }}
          />
          <Button
            type="button"
            onClick={() => {
              if (!nombre.trim()) return;
              void runAction(hrStore.addCurso(nombre.trim()), "Curso agregado").then(
                (ok) => ok && setNombre(""),
              );
            }}
          >
            <Plus className="mr-1 h-4 w-4" />
            Agregar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MateriasAdder({ curso }: { curso: string }) {
  const { required } = useHR();
  const [materia, setMateria] = useState<string>("");
  const [custom, setCustom] = useState("");
  const [horas, setHoras] = useState(3);

  const yaCargadas = useMemo(
    () => new Set(required.filter((r) => r.curso === curso).map((r) => r.materia)),
    [required, curso],
  );
  const disponibles = MATERIAS_PREDEFINIDAS.filter((m) => !yaCargadas.has(m));

  const handleAdd = async (nombre: string) => {
    if (!curso) {
      toast.error("Elegí un curso primero");
      return;
    }
    if (!(await runAction(hrStore.addRequired(curso, nombre, horas), `${nombre} agregada`))) return;
    setMateria("");
    setCustom("");
  };

  const handleAddAll = async (nombre: string) => {
    if (
      !(await runAction(
        hrStore.addRequiredToAll(nombre, horas),
        `${nombre} agregada a todos los cursos`,
      ))
    )
      return;
    setMateria("");
  };

  return (
    <div className="mb-3 rounded-md border bg-muted/30 p-2 space-y-2">
      <div className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
        <Library className="h-3 w-3" />
        Agregar materia
      </div>
      <div className="grid grid-cols-[1fr_60px] gap-1">
        <Select value={materia} onValueChange={setMateria}>
          <SelectTrigger className="h-8 text-xs" aria-label="Materia">
            <SelectValue placeholder="Elegí materia" />
          </SelectTrigger>
          <SelectContent>
            {disponibles.length === 0 && (
              <div className="px-2 py-1 text-xs text-muted-foreground">Todas cargadas</div>
            )}
            {disponibles.map((m) => (
              <SelectItem key={m} value={m}>
                {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="number"
          min={1}
          max={20}
          value={horas}
          onChange={(e) => setHoras(Number(e.target.value) || 1)}
          className="h-8 text-xs"
          title="Horas semanales"
          aria-label="Horas semanales"
        />
      </div>
      <div className="flex gap-1">
        <Button
          type="button"
          size="sm"
          className="h-7 flex-1 text-xs"
          disabled={!materia}
          onClick={() => handleAdd(materia)}
        >
          <Plus className="mr-1 h-3 w-3" />A este curso
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 flex-1 text-xs"
          disabled={!materia}
          onClick={() => handleAddAll(materia)}
        >
          A todos
        </Button>
      </div>
      <div className="flex gap-1">
        <Input
          aria-label="Otra materia"
          placeholder="Otra materia…"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          className="h-7 text-xs"
        />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 text-xs"
          aria-label="Agregar otra materia"
          disabled={!custom.trim()}
          onClick={() => handleAdd(custom.trim())}
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

function TeacherCombobox({
  teachers,
  value,
  valueName,
  onSelect,
}: {
  teachers: { id: string; nombre: string; apellido: string }[];
  value: string;
  valueName: string;
  onSelect: (id: string, name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const display = valueName || "Seleccionar docente…";
  const fullName = (t: { nombre: string; apellido: string }) =>
    `${t.apellido}${t.nombre ? ` ${t.nombre}` : ""}`.trim();
  const trimmed = query.trim();
  const exists = teachers.some((t) => fullName(t).toLowerCase() === trimmed.toLowerCase());

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          <span className={cn("truncate", !valueName && "text-muted-foreground")}>{display}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar docente…" value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandEmpty>Sin coincidencias.</CommandEmpty>
            <CommandGroup>
              {teachers.map((t) => {
                const name = fullName(t) || "(sin nombre)";
                return (
                  <CommandItem
                    key={t.id}
                    value={name}
                    onSelect={() => {
                      onSelect(t.id, name);
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <Check
                      className={cn("mr-2 h-4 w-4", value === t.id ? "opacity-100" : "opacity-0")}
                    />
                    {name}
                  </CommandItem>
                );
              })}
              {trimmed && !exists && (
                <CommandItem
                  value={`__new__${trimmed}`}
                  onSelect={() => {
                    onSelect("", trimmed);
                    setOpen(false);
                    setQuery("");
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Crear “{trimmed}”
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
