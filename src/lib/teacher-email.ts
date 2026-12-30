import { z } from "zod";

export const teacherEmailSchema = z.object({
  recipient: z.string().trim().email("Cargá un email válido en el legajo del docente"),
  subject: z.string().trim().min(1, "Escribí el asunto").max(150, "El asunto admite hasta 150 caracteres").refine((v) => !/[\r\n]/.test(v), "El asunto debe ocupar una sola línea"),
  body: z.string().trim().min(1, "Escribí el mensaje").max(2000, "El mensaje admite hasta 2000 caracteres"),
});

export function teacherEmailLink(input: z.input<typeof teacherEmailSchema>) {
  const { recipient, subject, body } = teacherEmailSchema.parse(input);
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\r?\n/g, "\r\n"))}`;
}

export function teacherGmailLink(input: z.input<typeof teacherEmailSchema>, senderEmail?: string) {
  const { recipient, subject, body } = teacherEmailSchema.parse(input);
  const sender = z.string().trim().email().safeParse(senderEmail);
  const path = sender.success ? `/mail/u/${encodeURIComponent(sender.data)}/` : "/mail/";
  const params = new URLSearchParams({ view: "cm", fs: "1", tf: "cm", to: recipient, su: subject, body });
  return `https://mail.google.com${path}?${params.toString()}`;
}