import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import type { Teacher } from "@/lib/hr-store";
import { teacherEmailLink, teacherEmailSchema, teacherGmailLink } from "@/lib/teacher-email";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function TeacherEmailDialog({
  teacher,
}: {
  teacher: Pick<Teacher, "email" | "nombre" | "apellido">;
}) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [senderEmail, setSenderEmail] = useState<string>();
  useEffect(() => {
    if (!open) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSenderEmail(data.session?.user.email);
    });
    return () => {
      active = false;
    };
  }, [open]);
  const recipient = teacher.email.trim();
  const validRecipient = teacherEmailSchema.shape.recipient.safeParse(recipient).success;
  const parsed = teacherEmailSchema.safeParse({ recipient, subject, body });
  const href = parsed.success ? teacherEmailLink(parsed.data) : undefined;
  const gmailHref = parsed.success ? teacherGmailLink(parsed.data, senderEmail) : undefined;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <Mail className="mr-2 h-4 w-4" />
          Redactar correo
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Recordatorio para {teacher.nombre} {teacher.apellido}
          </DialogTitle>
          <DialogDescription>
            Prepará un recordatorio administrativo y abrilo directamente en Gmail. Revisá el mensaje
            y confirmá el envío allí desde tu propia cuenta.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="teacher-email-recipient">Destinatario</Label>
            <Input
              id="teacher-email-recipient"
              value={recipient}
              readOnly
              placeholder="Sin email registrado"
            />
            {!validRecipient && (
              <p role="alert" className="text-sm text-destructive">
                Cargá un email válido en los datos personales del legajo y guardá los cambios antes
                de redactar.
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="teacher-email-subject">Asunto</Label>
            <Input
              id="teacher-email-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={150}
              placeholder="Escribí el asunto del recordatorio…"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="teacher-email-body">Mensaje</Label>
            <Textarea
              id="teacher-email-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={2000}
              rows={7}
              placeholder="Indicá el asunto o trámite pendiente y lo que necesitás que haga el docente…"
            />
            <p className="text-xs text-muted-foreground">
              {body.length}/2000 caracteres. Incluí tu nombre y el del colegio si corresponde.
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            Gmail se abre en una pestaña nueva. Si te pide ingresar, usá tu cuenta de Gmail; si
            tenés varias cuentas abiertas, verificá el remitente antes de enviar. EduStaff no envía
            el mensaje ni puede confirmar su entrega.
          </p>
          <p className="text-xs text-muted-foreground">
            «Otra aplicación» abre el correo predeterminado del dispositivo, que puede ser Outlook.
          </p>
        </div>
        <DialogFooter className="sm:flex-wrap">
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cerrar
          </Button>
          {href ? (
            <Button variant="outline" asChild>
              <a href={href}>Otra aplicación</a>
            </Button>
          ) : (
            <Button type="button" variant="outline" disabled>
              Otra aplicación
            </Button>
          )}
          {gmailHref ? (
            <Button asChild>
              <a href={gmailHref} target="_blank" rel="noopener noreferrer">
                Abrir Gmail
              </a>
            </Button>
          ) : (
            <Button type="button" disabled>
              Abrir Gmail
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
