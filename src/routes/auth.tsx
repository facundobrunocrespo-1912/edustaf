import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { GraduationCap } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Ingresar o crear cuenta — EduStaff" },
      {
        name: "description",
        content:
          "Iniciá sesión o registrá tu colegio en EduStaff para gestionar docentes y carga horaria.",
      },
      { property: "og:title", content: "Ingresar o crear cuenta — EduStaff" },
      {
        property: "og:description",
        content: "Accedé a EduStaff: iniciá sesión con tu cuenta o registrá tu colegio en minutos.",
      },
    ],
  }),
  component: AuthPage,
});

const loginSchema = z.object({
  email: z.string().trim().email("Email inválido").max(255),
  password: z.string().min(6, "Mínimo 6 caracteres").max(72),
});

const signupSchema = loginSchema.extend({
  nombre: z.string().trim().min(1, "Requerido").max(60),
  apellido: z.string().trim().min(1, "Requerido").max(60),
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = z.string().trim().email("Email inválido").max(255).safeParse(resetEmail);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setResetLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setResetLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Te enviamos un email con el enlace para recuperar tu contraseña.");
    setResetOpen(false);
    setResetEmail("");
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate({ to: "/app" });
    });
  }, [navigate]);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setLoading(false);
    if (error) {
      toast.error(
        error.message === "Invalid login credentials"
          ? "Email o contraseña incorrectos"
          : error.message,
      );
      return;
    }
    toast.success("Bienvenido/a");
    navigate({ to: "/app" });
  }

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signupSchema.safeParse({
      email: fd.get("email"),
      password: fd.get("password"),
      nombre: fd.get("nombre"),
      apellido: fd.get("apellido"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { nombre: parsed.data.nombre, apellido: parsed.data.apellido },
      },
    });
    setLoading(false);
    if (error) {
      console.error(error);
      const msg = error.message.includes("registered")
        ? "Este email ya está registrado. Iniciá sesión."
        : error.message.includes("Password")
          ? "La contraseña no cumple los requisitos (mínimo 6 caracteres)."
          : error.message;
      toast.error(msg);
      return;
    }
    if (data.session) {
      toast.success("¡Cuenta creada! Bienvenido/a.");
      navigate({ to: "/app" });
    } else {
      toast.success("Cuenta creada. Ya podés iniciar sesión.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <Toaster richColors position="top-right" />
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight">EduStaff</h1>
          </div>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle>Acceso</CardTitle>
            <CardDescription>
              Ingresá o creá una cuenta. El primer usuario será el administrador.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Ingresar</TabsTrigger>
                <TabsTrigger value="signup">Crear cuenta</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-4">
                <form onSubmit={handleLogin} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="li-email">Email</Label>
                    <Input
                      id="li-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      spellCheck={false}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="li-pass">Contraseña</Label>
                      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
                        <DialogTrigger asChild>
                          <button type="button" className="text-xs text-primary hover:underline">
                            ¿Olvidaste tu contraseña?
                          </button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Recuperar contraseña</DialogTitle>
                            <DialogDescription>
                              Ingresá tu email y te enviaremos un enlace para restablecer tu
                              contraseña.
                            </DialogDescription>
                          </DialogHeader>
                          <form onSubmit={handleReset} className="space-y-3">
                            <div className="space-y-1.5">
                              <Label htmlFor="rp-email">Email</Label>
                              <Input
                                id="rp-email"
                                type="email"
                                autoComplete="email"
                                spellCheck={false}
                                value={resetEmail}
                                onChange={(e) => setResetEmail(e.target.value)}
                                required
                              />
                            </div>
                            <DialogFooter>
                              <Button type="submit" disabled={resetLoading} className="w-full">
                                {resetLoading ? "Enviando…" : "Enviar enlace"}
                              </Button>
                            </DialogFooter>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </div>
                    <Input
                      id="li-pass"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Ingresando…" : "Ingresar"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="mt-4">
                <form onSubmit={handleSignup} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="su-nombre">Nombre</Label>
                      <Input id="su-nombre" name="nombre" autoComplete="given-name" required />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="su-apellido">Apellido</Label>
                      <Input id="su-apellido" name="apellido" autoComplete="family-name" required />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="su-email">Email</Label>
                    <Input
                      id="su-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      spellCheck={false}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="su-pass">Contraseña</Label>
                    <Input
                      id="su-pass"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Creando…" : "Crear cuenta"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
