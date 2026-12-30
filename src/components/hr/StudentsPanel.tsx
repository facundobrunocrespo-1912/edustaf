import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { emptyStudent, studentSchema, type Student, type StudentForm } from "@/lib/students";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, FileText, Search } from "lucide-react";
import { toast } from "sonner";

const fields: {
  key: Exclude<keyof StudentForm, "documentos">;
  label: string;
  type?: string;
  required?: boolean;
}[] = [
  { key: "nombre", label: "Nombre", required: true },
  { key: "apellido", label: "Apellido", required: true },
  { key: "legajo", label: "Número de legajo" },
  { key: "dni", label: "DNI" },
  { key: "fecha_nacimiento", label: "Fecha de nacimiento", type: "date" },
  { key: "domicilio", label: "Domicilio" },
  { key: "responsable", label: "Nombre del responsable" },
  { key: "telefono_responsable", label: "Teléfono del responsable", type: "tel" },
  { key: "email_responsable", label: "Email del responsable", type: "email" },
];

export function StudentsPanel({ ownerId }: { ownerId: string }) {
  const cache = useQueryClient();
  const queryKey = ["students", ownerId];
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [viewing, setViewing] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentForm>({ ...emptyStudent });
  const students = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .eq("owner_id", ownerId)
        .order("apellido")
        .order("nombre");
      if (error) throw error;
      return data;
    },
  });
  const courses = useQuery({
    queryKey: ["student-courses", ownerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cursos")
        .select("nombre")
        .eq("owner_id", ownerId)
        .order("nombre");
      if (error) throw error;
      return data;
    },
  });
  const save = useMutation({
    mutationFn: async ({ values, id }: { values: StudentForm; id: string | null }) => {
      const clean = studentSchema.parse(values);
      const result = id
        ? await supabase
            .from("students")
            .update(clean)
            .eq("id", id)
            .eq("owner_id", ownerId)
            .select("id")
            .single()
        : await supabase
            .from("students")
            .insert({ ...clean, owner_id: ownerId })
            .select("id")
            .single();
      if (result.error) throw result.error;
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey });
      toast.success(editing ? "Legajo actualizado" : "Alumno registrado");
      setOpen(false);
    },
    onError: () => toast.error("No se pudo guardar el legajo. Intentá nuevamente."),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("students")
        .delete()
        .eq("id", id)
        .eq("owner_id", ownerId)
        .select("id")
        .single();
      if (error) throw error;
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey });
      setDeleting(null);
      toast.success("Legajo eliminado");
    },
    onError: () => toast.error("No se pudo eliminar el legajo. Intentá nuevamente."),
  });
  const filtered = (students.data ?? []).filter((s) =>
    `${s.nombre} ${s.apellido} ${s.dni} ${s.legajo} ${s.curso}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );
  function start(student: Student | null) {
    setEditing(student);
    setForm(student ? studentSchema.parse(student) : { ...emptyStudent, documentos: [] });
    setOpen(true);
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = studentSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revisá los datos");
      return;
    }
    save.mutate({ values: parsed.data, id: editing?.id ?? null });
  }
  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>Legajos de alumnos</CardTitle>
          <CardDescription>
            Datos personales, responsables, documentación y salud. Solo visibles para tu colegio.
          </CardDescription>
        </div>
        <Button onClick={() => start(null)} disabled={students.isPending || students.isError}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo alumno
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            type="search"
            name="buscar-alumno"
            autoComplete="off"
            aria-label="Buscar alumnos"
            placeholder="Buscar por nombre, DNI, legajo o curso…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {students.isPending ? (
          <p role="status">Cargando alumnos…</p>
        ) : students.isError ? (
          <div role="alert" className="space-y-2">
            <p>No se pudieron cargar los alumnos.</p>
            <Button variant="outline" onClick={() => students.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed py-12 text-center">
            <FileText className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="font-medium">
              {search ? "No se encontraron alumnos" : "Todavía no hay alumnos registrados"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {search ? "Probá con otra búsqueda." : "Agregá un alumno para comenzar su legajo."}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Alumno</TableHead>
                <TableHead>DNI</TableHead>
                <TableHead>Legajo</TableHead>
                <TableHead>Curso</TableHead>
                <TableHead>Responsable</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">
                    {s.apellido}, {s.nombre}
                  </TableCell>
                  <TableCell>{s.dni || "—"}</TableCell>
                  <TableCell>{s.legajo || "—"}</TableCell>
                  <TableCell>{s.curso || "—"}</TableCell>
                  <TableCell>{s.responsable || "—"}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Ver legajo de ${s.nombre} ${s.apellido}`}
                        onClick={() => setViewing(s)}
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar a ${s.nombre} ${s.apellido}`}
                        onClick={() => start(s)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Eliminar a ${s.nombre} ${s.apellido}`}
                        onClick={() => setDeleting(s)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!save.isPending) setOpen(value);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar legajo de alumno" : "Nuevo alumno"}</DialogTitle>
            <DialogDescription>
              Nombre y apellido son obligatorios. Podés completar el resto más adelante.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <div className="space-y-1.5" key={f.key}>
                  <Label htmlFor={`student-${f.key}`}>
                    {f.label}
                    {f.required ? " *" : ""}
                  </Label>
                  <Input
                    id={`student-${f.key}`}
                    name={f.key}
                    autoComplete="off"
                    spellCheck={f.type === "email" ? false : undefined}
                    type={f.type ?? "text"}
                    required={f.required}
                    value={form[f.key]}
                    onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  />
                </div>
              ))}
              <div className="space-y-1.5">
                <Label htmlFor="student-curso">Curso</Label>
                <Input
                  id="student-curso"
                  list="student-course-list"
                  value={form.curso}
                  onChange={(e) => setForm((prev) => ({ ...prev, curso: e.target.value }))}
                  name="curso"
                  autoComplete="off"
                  placeholder="Seleccioná o escribí un curso…"
                />
                <datalist id="student-course-list">
                  {courses.data?.map((c) => (
                    <option key={c.nombre} value={c.nombre} />
                  ))}
                </datalist>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="student-notas">Notas y observaciones</Label>
                <Textarea
                  id="student-notas"
                  rows={3}
                  value={form.notas}
                  onChange={(e) => setForm((prev) => ({ ...prev, notas: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="student-salud">Información de salud</Label>
                <Textarea
                  id="student-salud"
                  rows={3}
                  placeholder="Alergias, indicaciones y observaciones relevantes…"
                  value={form.salud}
                  onChange={(e) => setForm((prev) => ({ ...prev, salud: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">
                  Registrá únicamente información necesaria y autorizada para la gestión escolar.
                </p>
              </div>
              <section
                className="space-y-3 rounded-lg border p-4 sm:col-span-2"
                aria-label="Documentación del alumno"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-medium">Documentación</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        documentos: [...prev.documentos, { nombre: "", entregado: false }],
                      }))
                    }
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Agregar documento
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Registrá el nombre de cada documento y si fue entregado; no se adjuntan archivos.
                </p>
                {form.documentos.map((doc, index) => (
                  <div key={index} className="flex flex-wrap items-center gap-2">
                    <Input
                      aria-label={`Documento ${index + 1}`}
                      className="min-w-0 flex-1"
                      placeholder="Nombre del documento…"
                      value={doc.nombre}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          documentos: prev.documentos.map((d, i) =>
                            i === index ? { ...d, nombre: e.target.value } : d,
                          ),
                        }))
                      }
                    />
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`student-doc-${index}`}
                        checked={doc.entregado}
                        onCheckedChange={(value) =>
                          setForm((prev) => ({
                            ...prev,
                            documentos: prev.documentos.map((d, i) =>
                              i === index ? { ...d, entregado: value === true } : d,
                            ),
                          }))
                        }
                      />
                      <Label htmlFor={`student-doc-${index}`}>Entregado</Label>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Quitar documento ${index + 1}`}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          documentos: prev.documentos.filter((_, i) => i !== index),
                        }))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </section>
            </fieldset>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => setOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Guardando…" : "Guardar legajo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!viewing}
        onOpenChange={(value) => {
          if (!value) setViewing(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Legajo de {viewing?.nombre} {viewing?.apellido}
            </DialogTitle>
            <DialogDescription>Información del alumno registrada por tu colegio.</DialogDescription>
          </DialogHeader>
          {viewing && (
            <>
              <dl className="grid gap-4 sm:grid-cols-2">
                {[
                  ...fields,
                  { key: "curso" as const, label: "Curso" },
                  { key: "notas" as const, label: "Notas y observaciones" },
                  { key: "salud" as const, label: "Información de salud" },
                ].map((f) => (
                  <div key={f.key}>
                    <dt className="text-sm text-muted-foreground">{f.label}</dt>
                    <dd className="whitespace-pre-wrap break-words font-medium">
                      {String(viewing[f.key] || "Sin completar")}
                    </dd>
                  </div>
                ))}
              </dl>
              <section className="space-y-2 border-t pt-4">
                <h3 className="font-medium">Documentación</h3>
                {studentSchema.parse(viewing).documentos.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sin documentos registrados.</p>
                ) : (
                  studentSchema.parse(viewing).documentos.map((doc, i) => (
                    <div key={i} className="flex justify-between gap-4 text-sm">
                      <span>{doc.nombre}</span>
                      <span className="font-medium">
                        {doc.entregado ? "Entregado" : "Pendiente"}
                      </span>
                    </div>
                  ))
                )}
              </section>
            </>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={!!deleting}
        onOpenChange={(value) => {
          if (!value && !remove.isPending) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar este legajo?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará el legajo de {deleting?.nombre} {deleting?.apellido}. Esta acción no se
              puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Cancelar</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => {
                if (deleting) remove.mutate(deleting.id);
              }}
            >
              {remove.isPending ? "Eliminando…" : "Eliminar legajo"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
