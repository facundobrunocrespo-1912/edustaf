import { describe, test, expect } from "bun:test";
import { teacherEmailLink, teacherGmailLink } from "../lib/teacher-email";

describe("Correo propio de cada secretaria", () => {
  test("abre Gmail con la cuenta registrada y conserva el borrador", () => {
    const input = { recipient: "docente@example.com", subject: "Trámite & título", body: "Hola,\nEntregá el título.\nSecretaría" };
    const url = new URL(teacherGmailLink(input, "secretaria@gmail.com"));
    expect(url.origin).toBe("https://mail.google.com");
    expect(decodeURIComponent(url.pathname)).toBe("/mail/u/secretaria@gmail.com/");
    expect(url.searchParams.get("to")).toBe(input.recipient);
    expect(url.searchParams.get("su")).toBe(input.subject);
    expect(url.searchParams.get("body")).toBe(input.body);
    expect(url.searchParams.get("tf")).toBe("cm");
    expect(new URL(teacherGmailLink(input)).pathname).toBe("/mail/");
    expect(() => teacherGmailLink({ ...input, recipient: "" })).toThrow();
  });
  test("prepara solo destinatario, asunto y mensaje sin imponer un remitente", () => {
    const link = teacherEmailLink({ recipient: " docente@example.com ", subject: "Trámite & documentación", body: "Hola docente,\nRecordá entregar el título.\nGracias, Secretaría" });
    expect(link.split("?")[0]).toBe("mailto:docente%40example.com");
    const params = new URLSearchParams(link.split("?")[1]);
    expect([...params.keys()]).toEqual(["subject", "body"]);
    expect(params.get("subject")).toBe("Trámite & documentación");
    expect(params.get("body")).toBe("Hola docente,\r\nRecordá entregar el título.\r\nGracias, Secretaría");
  });
  test("no prepara correos sin destinatario válido, asunto o mensaje", () => {
    const valid = { recipient: "docente@example.com", subject: "Pendiente", body: "Entregá la documentación." };
    for (const patch of [{ recipient: "" }, { recipient: "no-es-email" }, { subject: " " }, { body: " " }, { subject: "Asunto\r\nBcc: otro@example.com" }]) {
      expect(() => teacherEmailLink({ ...valid, ...patch })).toThrow();
    }
  });
});