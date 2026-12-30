import { useId, useMemo, useState } from "react";
import { ConfirmDelete } from "@/components/hr/ConfirmDelete";
import { runAction } from "@/lib/run-action";
import { ExportMenu } from "@/components/hr/ExportMenu";
import { TeacherScheduleGrid } from "@/components/hr/TeacherScheduleGrid";
import { TeacherEmailDialog } from "@/components/hr/TeacherEmailDialog";
import { validTimeRange } from "@/lib/teacher-schedule";
import { exportLegajosExcel, exportLegajosPdf } from "@/lib/exporters";
import {
  DIAS,
  hrStore,
  useHR,
  type Teacher,
  type DocumentoItem,
  type CargaExterna,
  type Dia,
} from "@/lib/hr-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pencil, Trash2, Plus, Search, FileText, X } from "lucide-react";
import { toast } from "sonner";

const newDoc = (): DocumentoItem => ({ id: crypto.randomUUID(), nombre: "", entregado: false });
const newCarga = (): CargaExterna => ({
  id: crypto.randomUUID(),
  institucion: "",
  materia: "",
  curso: "",
  horas: 0,
  dias: "",
});

const empty: Omit<Teacher, "id"> = {
  nombre: "",
  apellido: "",
  legajo: "",
  dni: "",
  fechaNacimiento: "",
  email: "",
  telefono: "",
  domicilio: "",
  especialidad: "",
  horasMaximas: 30,
  documentos: [
    { id: crypto.randomUUID(), nombre: "DNI (copia)", entregado: false },
    { id: crypto.randomUUID(), nombre: "Título docente", entregado: false },
    { id: crypto.randomUUID(), nombre: "Certificado de antecedentes", entregado: false },
    { id: crypto.randomUUID(), nombre: "Apto médico", entregado: false },
    { id: crypto.randomUUID(), nombre: "CBU / datos bancarios", entregado: false },
  ],
  cargaExterna: [],
  notas: "",
};

const dateFormat = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC" });
function formatDate(iso: string) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : dateFormat.format(d);
}

function calcEdad(iso: string): number | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

export function TeachersPanel() {
  const { teachers, assignments, modulos } = useHR();
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState<Omit<Teacher, "id">>(empty);
  const [query, setQuery] = useState("");
  const [viewing, setViewing] = useState<Teacher | null>(null);

  const hoursByTeacher = useMemo(() => {
    const m = new Map<string, number>();
    assignments.forEach((a) => m.set(a.teacherId, (m.get(a.teacherId) ?? 0) + a.horas));
    return m;
  }, [assignments]);

  const filtered = teachers.filter((t) =>
    `${t.nombre} ${t.apellido} ${t.legajo} ${t.dni} ${t.especialidad}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  const openNew = () => {
    setEditing(null);
    setForm({
      ...empty,
      documentos: empty.documentos.map((d) => ({ ...d, id: crypto.randomUUID() })),
    });
    setOpen(true);
  };
  const openEdit = (t: Teacher) => {
    setEditing(t);
    const { id: _id, ...rest } = t;
    setForm(rest);
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.apellido.trim() || !form.legajo.trim()) {
      toast.error("Nombre, apellido y legajo son obligatorios");
      return;
    }
    if (
      form.cargaExterna.some((c) =>
        (c.horarios ?? []).some((h) => !validTimeRange(h.inicio, h.fin)),
      )
    ) {
      toast.error("Completá los horarios externos: la hora de fin debe ser posterior al inicio");
      return;
    }
    setSaving(true);
    try {
      if (editing) await hrStore.updateTeacher(editing.id, form);
      else await hrStore.addTeacher(form);
      toast.success(editing ? "Docente actualizado" : "Docente registrado");
      setOpen(false);
    } catch {
      toast.error("No se pudo guardar el legajo. Intentá nuevamente");
    } finally {
      setSaving(false);
    }
  };

  // Helpers para mutar arrays anidados en el form
  const setDoc = (id: string, patch: Partial<DocumentoItem>) =>
    setForm((f) => ({
      ...f,
      documentos: f.documentos.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  const addDoc = () => setForm((f) => ({ ...f, documentos: [...f.documentos, newDoc()] }));
  const delDoc = (id: string) =>
    setForm((f) => ({ ...f, documentos: f.documentos.filter((d) => d.id !== id) }));

  const setCarga = (id: string, patch: Partial<CargaExterna>) =>
    setForm((f) => ({
      ...f,
      cargaExterna: f.cargaExterna.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  const addCarga = () => setForm((f) => ({ ...f, cargaExterna: [...f.cargaExterna, newCarga()] }));
  const delCarga = (id: string) =>
    setForm((f) => ({ ...f, cargaExterna: f.cargaExterna.filter((c) => c.id !== id) }));

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>Panel de Docentes</CardTitle>
          <CardDescription>Legajo completo, documentación y carga horaria general</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportMenu
            options={[
              { label: "PDF", run: () => exportLegajosPdf(teachers, assignments) },
              { label: "Excel", run: () => exportLegajosExcel(teachers, assignments) },
            ]}
          />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNew}>
                <Plus className="mr-2 h-4 w-4" />
                Nuevo docente
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editing ? "Editar legajo" : "Nuevo legajo docente"}</DialogTitle>
                <DialogDescription>
                  Datos personales, documentación y carga horaria total.
                </DialogDescription>
              </DialogHeader>
              {editing && (
                <div>
                  <TeacherEmailDialog teacher={editing} />
                </div>
              )}
              <form onSubmit={submit} className="space-y-4">
                <Tabs defaultValue="datos">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="datos">Datos personales</TabsTrigger>
                    <TabsTrigger value="docs">Documentación</TabsTrigger>
                    <TabsTrigger value="carga">Carga horaria general</TabsTrigger>
                  </TabsList>

                  <TabsContent value="datos" className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label="Nombre"
                      value={form.nombre}
                      onChange={(v) => setForm({ ...form, nombre: v })}
                    />
                    <Field
                      label="Apellido"
                      value={form.apellido}
                      onChange={(v) => setForm({ ...form, apellido: v })}
                    />
                    <Field
                      label="Legajo"
                      value={form.legajo}
                      onChange={(v) => setForm({ ...form, legajo: v })}
                    />
                    <Field
                      label="DNI"
                      value={form.dni}
                      onChange={(v) => setForm({ ...form, dni: v })}
                    />
                    <Field
                      label="Fecha de nacimiento"
                      type="date"
                      value={form.fechaNacimiento}
                      onChange={(v) => setForm({ ...form, fechaNacimiento: v })}
                    />
                    <Field
                      label="Especialidad"
                      value={form.especialidad}
                      onChange={(v) => setForm({ ...form, especialidad: v })}
                    />
                    <Field
                      label="Email"
                      type="email"
                      value={form.email}
                      onChange={(v) => setForm({ ...form, email: v })}
                    />
                    <Field
                      label="Teléfono"
                      value={form.telefono}
                      onChange={(v) => setForm({ ...form, telefono: v })}
                    />
                    <div className="sm:col-span-2">
                      <Label htmlFor="docente-campo-1">Domicilio</Label>
                      <Input
                        id="docente-campo-1"
                        value={form.domicilio ?? ""}
                        onChange={(e) => setForm({ ...form, domicilio: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="docente-campo-2">
                        Horas cátedra máximas semanales (este colegio)
                      </Label>
                      <Input
                        id="docente-campo-2"
                        type="number"
                        min={1}
                        max={60}
                        value={form.horasMaximas}
                        onChange={(e) =>
                          setForm({ ...form, horasMaximas: Number(e.target.value) || 0 })
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="docente-campo-3">Notas internas</Label>
                      <Textarea
                        id="docente-campo-3"
                        rows={3}
                        value={form.notas ?? ""}
                        onChange={(e) => setForm({ ...form, notas: e.target.value })}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="docs" className="mt-4 space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Marcá los documentos entregados. Podés agregar los que necesites.
                    </p>
                    {form.documentos.map((d) => (
                      <div
                        key={d.id}
                        className="grid grid-cols-12 items-end gap-2 rounded-md border p-3"
                      >
                        <div className="col-span-12 sm:col-span-5">
                          <Label className="text-xs" htmlFor={`docente-campo-4-${d.id}`}>
                            Documento
                          </Label>
                          <Input
                            id={`docente-campo-4-${d.id}`}
                            value={d.nombre}
                            onChange={(e) => setDoc(d.id, { nombre: e.target.value })}
                            placeholder="Ej.: DNI…"
                          />
                        </div>
                        <div className="col-span-6 sm:col-span-3">
                          <Label className="text-xs" htmlFor={`docente-campo-5-${d.id}`}>
                            Fecha entrega
                          </Label>
                          <Input
                            id={`docente-campo-5-${d.id}`}
                            type="date"
                            value={d.fechaEntrega ?? ""}
                            onChange={(e) => setDoc(d.id, { fechaEntrega: e.target.value })}
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-3">
                          <Label className="text-xs" htmlFor={`docente-campo-6-${d.id}`}>
                            Observaciones
                          </Label>
                          <Input
                            id={`docente-campo-6-${d.id}`}
                            value={d.observaciones ?? ""}
                            onChange={(e) => setDoc(d.id, { observaciones: e.target.value })}
                          />
                        </div>
                        <div className="col-span-6 sm:col-span-1 flex items-center justify-between gap-2">
                          <label className="flex items-center gap-2 text-sm">
                            <Checkbox
                              checked={d.entregado}
                              onCheckedChange={(v) => setDoc(d.id, { entregado: !!v })}
                            />
                            OK
                          </label>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Quitar ${d.nombre || "documento"}`}
                            onClick={() => delDoc(d.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={addDoc}>
                      <Plus className="mr-2 h-4 w-4" />
                      Agregar documento
                    </Button>
                  </TabsContent>

                  <TabsContent value="carga" className="mt-4 space-y-3">
                    <TeacherScheduleGrid
                      teacherId={editing?.id}
                      assignments={assignments}
                      modulos={modulos}
                      cargas={form.cargaExterna}
                    />
                    <h4 className="pt-3 text-sm font-semibold">Carga en otras instituciones</h4>
                    <p className="text-xs text-muted-foreground">
                      Horas cátedra que el docente dicta en otras instituciones. Sirve para conocer
                      su carga total.
                    </p>
                    {form.cargaExterna.length === 0 && (
                      <p className="text-sm text-muted-foreground">Sin carga externa registrada.</p>
                    )}
                    {form.cargaExterna.map((c) => (
                      <div
                        key={c.id}
                        className="grid grid-cols-12 items-end gap-2 rounded-md border p-3"
                        role="group"
                        aria-label="Carga externa"
                      >
                        <div className="col-span-12 sm:col-span-4">
                          <Label className="text-xs" htmlFor={`docente-campo-7-${c.id}`}>
                            Institución
                          </Label>
                          <Input
                            id={`docente-campo-7-${c.id}`}
                            aria-label="Institución externa"
                            value={c.institucion}
                            onChange={(e) => setCarga(c.id, { institucion: e.target.value })}
                          />
                        </div>
                        <div className="col-span-6 sm:col-span-3">
                          <Label className="text-xs" htmlFor={`docente-campo-8-${c.id}`}>
                            Materia
                          </Label>
                          <Input
                            id={`docente-campo-8-${c.id}`}
                            aria-label="Materia externa"
                            value={c.materia}
                            onChange={(e) => setCarga(c.id, { materia: e.target.value })}
                          />
                        </div>
                        <div className="col-span-6 sm:col-span-2">
                          <Label className="text-xs" htmlFor={`docente-campo-9-${c.id}`}>
                            Curso
                          </Label>
                          <Input
                            id={`docente-campo-9-${c.id}`}
                            aria-label="Curso externo"
                            value={c.curso ?? ""}
                            onChange={(e) => setCarga(c.id, { curso: e.target.value })}
                          />
                        </div>
                        <div className="col-span-4 sm:col-span-1">
                          <Label className="text-xs" htmlFor={`docente-campo-10-${c.id}`}>
                            Horas
                          </Label>
                          <Input
                            id={`docente-campo-10-${c.id}`}
                            aria-label="Horas cátedra externas"
                            type="number"
                            min={0}
                            value={c.horas}
                            onChange={(e) => setCarga(c.id, { horas: Number(e.target.value) || 0 })}
                          />
                        </div>
                        <div className="col-span-6 sm:col-span-1">
                          <Label className="text-xs" htmlFor={`docente-campo-11-${c.id}`}>
                            Días (nota)
                          </Label>
                          <Input
                            id={`docente-campo-11-${c.id}`}
                            aria-label="Días como nota"
                            value={c.dias ?? ""}
                            onChange={(e) => setCarga(c.id, { dias: e.target.value })}
                            placeholder="Lun…"
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1 flex justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Eliminar carga externa"
                            onClick={() => delCarga(c.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="col-span-12 space-y-2 border-t pt-3">
                          <p className="text-xs text-muted-foreground">
                            Completá un bloque por día de clase. Las horas cátedra se mantienen
                            independientes de la duración del bloque.
                          </p>
                          {(c.horarios ?? []).map((h, index) => (
                            <div
                              key={index}
                              className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]"
                              role="group"
                              aria-label={`Horario externo ${index + 1}`}
                            >
                              <div>
                                <Label className="text-xs">Día</Label>
                                <select
                                  aria-label="Día externo"
                                  className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                                  value={h.dia}
                                  onChange={(e) =>
                                    setCarga(c.id, {
                                      horarios: c.horarios?.map((v, i) =>
                                        i === index ? { ...v, dia: e.target.value as Dia } : v,
                                      ),
                                    })
                                  }
                                >
                                  {DIAS.map((dia) => (
                                    <option key={dia}>{dia}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <Label
                                  className="text-xs"
                                  htmlFor={`docente-campo-12-${c.id}-${index}`}
                                >
                                  Inicio
                                </Label>
                                <Input
                                  id={`docente-campo-12-${c.id}-${index}`}
                                  aria-label="Inicio externo"
                                  type="time"
                                  value={h.inicio}
                                  onChange={(e) =>
                                    setCarga(c.id, {
                                      horarios: c.horarios?.map((v, i) =>
                                        i === index ? { ...v, inicio: e.target.value } : v,
                                      ),
                                    })
                                  }
                                />
                              </div>
                              <div>
                                <Label
                                  className="text-xs"
                                  htmlFor={`docente-campo-13-${c.id}-${index}`}
                                >
                                  Fin
                                </Label>
                                <Input
                                  id={`docente-campo-13-${c.id}-${index}`}
                                  aria-label="Fin externo"
                                  type="time"
                                  value={h.fin}
                                  onChange={(e) =>
                                    setCarga(c.id, {
                                      horarios: c.horarios?.map((v, i) =>
                                        i === index ? { ...v, fin: e.target.value } : v,
                                      ),
                                    })
                                  }
                                />
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="self-end"
                                aria-label="Eliminar horario externo"
                                onClick={() =>
                                  setCarga(c.id, {
                                    horarios: c.horarios?.filter((_, i) => i !== index),
                                  })
                                }
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setCarga(c.id, {
                                horarios: [
                                  ...(c.horarios ?? []),
                                  { dia: "Lunes", inicio: "", fin: "" },
                                ],
                              })
                            }
                          >
                            <Plus className="mr-2 h-4 w-4" />
                            Agregar horario
                          </Button>
                        </div>
                      </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={addCarga}>
                      <Plus className="mr-2 h-4 w-4" />
                      Agregar carga externa
                    </Button>
                  </TabsContent>
                </Tabs>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? "Guardando…" : editing ? "Guardar cambios" : "Registrar"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            name="buscar-docente"
            autoComplete="off"
            aria-label="Buscar docentes"
            className="pl-9"
            placeholder="Buscar por nombre, legajo, DNI o especialidad…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Docente</TableHead>
                <TableHead>Legajo / DNI</TableHead>
                <TableHead>Especialidad</TableHead>
                <TableHead>Documentación</TableHead>
                <TableHead>Carga (interna / total)</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    Sin resultados
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((t) => {
                const h = hoursByTeacher.get(t.id) ?? 0;
                const over = h > t.horasMaximas;
                const externas = (t.cargaExterna ?? []).reduce((s, c) => s + c.horas, 0);
                const docsOk = (t.documentos ?? []).filter((d) => d.entregado).length;
                const docsTotal = (t.documentos ?? []).length;
                const docsFalta = docsTotal - docsOk;
                return (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">
                      {t.apellido}, {t.nombre}
                      <div className="text-xs text-muted-foreground">{t.email}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-mono text-xs">{t.legajo}</div>
                      <div className="text-xs text-muted-foreground">DNI {t.dni || "—"}</div>
                    </TableCell>
                    <TableCell>{t.especialidad}</TableCell>
                    <TableCell>
                      <Badge variant={docsFalta === 0 ? "secondary" : "outline"}>
                        {docsOk}/{docsTotal} OK
                      </Badge>
                      {docsFalta > 0 && (
                        <div className="mt-1 text-xs text-amber-700">Faltan {docsFalta}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={over ? "destructive" : "secondary"}>
                        {h} / {t.horasMaximas} hs
                      </Badge>
                      <div className="mt-1 text-xs text-muted-foreground">
                        Total c/externas: {h + externas} hs
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setViewing(t)}
                        title="Ver legajo"
                        aria-label={`Ver legajo de ${t.nombre} ${t.apellido}`}
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(t)}
                        title="Editar"
                        aria-label={`Editar a ${t.nombre} ${t.apellido}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <ConfirmDelete
                        title="¿Eliminar docente?"
                        description={`Se eliminará a ${t.nombre} ${t.apellido} y sus asignaciones.`}
                        onConfirm={() =>
                          void runAction(hrStore.deleteTeacher(t.id), "Docente eliminado")
                        }
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Eliminar"
                          aria-label={`Eliminar a ${t.nombre} ${t.apellido}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </ConfirmDelete>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      <LegajoDialog
        teacher={viewing}
        onClose={() => setViewing(null)}
        horasInternas={viewing ? (hoursByTeacher.get(viewing.id) ?? 0) : 0}
      />
    </Card>
  );
}

function LegajoDialog({
  teacher,
  onClose,
  horasInternas,
}: {
  teacher: Teacher | null;
  onClose: () => void;
  horasInternas: number;
}) {
  const { assignments, modulos } = useHR();
  if (!teacher) return null;
  const edad = calcEdad(teacher.fechaNacimiento);
  const externas = (teacher.cargaExterna ?? []).reduce((s, c) => s + c.horas, 0);
  const total = horasInternas + externas;
  return (
    <Dialog open={!!teacher} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Legajo · {teacher.apellido}, {teacher.nombre}
          </DialogTitle>
          <DialogDescription>
            Legajo {teacher.legajo} · {teacher.especialidad}
          </DialogDescription>
        </DialogHeader>

        <section className="grid grid-cols-2 gap-3 rounded-md border p-4 sm:grid-cols-3 text-sm">
          <Info label="DNI" value={teacher.dni || "—"} />
          <Info
            label="Fecha nac."
            value={
              teacher.fechaNacimiento
                ? `${formatDate(teacher.fechaNacimiento)}${edad !== null ? ` (${edad} años)` : ""}`
                : "—"
            }
          />
          <Info label="Email" value={teacher.email || "—"} />
          <Info label="Teléfono" value={teacher.telefono || "—"} />
          <Info label="Domicilio" value={teacher.domicilio || "—"} />
          <Info label="Horas máx. semanales" value={`${teacher.horasMaximas} hs`} />
        </section>

        <section className="rounded-md border p-4">
          <h4 className="mb-3 text-sm font-semibold">Documentación</h4>
          <div className="space-y-1.5">
            {(teacher.documentos ?? []).map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <span
                    className={
                      d.entregado
                        ? "inline-block h-2 w-2 rounded-full bg-primary"
                        : "inline-block h-2 w-2 rounded-full bg-amber-500"
                    }
                  />
                  <span>{d.nombre}</span>
                  {d.observaciones && (
                    <span className="text-xs text-muted-foreground">— {d.observaciones}</span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {d.entregado
                    ? `Entregado${d.fechaEntrega ? ` · ${formatDate(d.fechaEntrega)}` : ""}`
                    : "Pendiente"}
                </span>
              </div>
            ))}
            {(teacher.documentos ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">Sin documentos cargados.</p>
            )}
          </div>
        </section>

        <section className="rounded-md border p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-semibold">Carga horaria general</h4>
            <div className="text-xs text-muted-foreground">
              Este colegio: <strong className="text-foreground">{horasInternas} hs</strong> · Otras:{" "}
              <strong className="text-foreground">{externas} hs</strong> · Total:{" "}
              <strong className="text-foreground">{total} hs</strong>
            </div>
          </div>
          <TeacherScheduleGrid
            teacherId={teacher.id}
            assignments={assignments}
            modulos={modulos}
            cargas={teacher.cargaExterna ?? []}
          />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Institución</TableHead>
                <TableHead>Materia</TableHead>
                <TableHead>Curso</TableHead>
                <TableHead>Días</TableHead>
                <TableHead className="text-right">Horas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Este colegio</TableCell>
                <TableCell colSpan={3} className="text-muted-foreground">
                  Ver pestaña Carga Horaria para el detalle
                </TableCell>
                <TableCell className="text-right tabular-nums">{horasInternas}</TableCell>
              </TableRow>
              {(teacher.cargaExterna ?? []).map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.institucion || "—"}</TableCell>
                  <TableCell>{c.materia || "—"}</TableCell>
                  <TableCell>{c.curso || "—"}</TableCell>
                  <TableCell>{c.dias || "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{c.horas}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>

        {teacher.notas && (
          <section className="rounded-md border p-4">
            <h4 className="mb-2 text-sm font-semibold">Notas</h4>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{teacher.notas}</p>
          </section>
        )}

        <DialogFooter>
          <TeacherEmailDialog key={teacher.id} teacher={teacher} />
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="break-words font-medium">{value}</div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        autoComplete="off"
        spellCheck={type === "email" ? false : undefined}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
