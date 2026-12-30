import { toast } from "sonner";

/** Muestra éxito solo si la operación terminó bien. */
export async function runAction(action: Promise<unknown>, success?: string) {
  try {
    await action;
    if (success) toast.success(success);
    return true;
  } catch {
    toast.error("No se pudo completar la acción. Intentá nuevamente.");
    return false;
  }
}
