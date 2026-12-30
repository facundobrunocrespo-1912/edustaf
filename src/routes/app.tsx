import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SchedulePanel } from "@/components/hr/SchedulePanel";
import { TeachersPanel } from "@/components/hr/TeachersPanel";
import { StudentsPanel } from "@/components/hr/StudentsPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GraduationCap, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

const TABS = ["schedule", "teachers", "students"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "Panel de gestión — EduStaff" },
      {
        name: "description",
        content:
          "Panel privado de EduStaff para administrar legajos del personal, alumnos y la carga horaria del colegio.",
      },
      { property: "og:title", content: "Panel de gestión — EduStaff" },
      {
        property: "og:description",
        content:
          "Panel privado de EduStaff para administrar legajos del personal, alumnos y la carga horaria del colegio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } =>
    TABS.includes(search["tab"] as Tab) ? { tab: search["tab"] as Tab } : {},
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const { tab = "schedule" } = Route.useSearch();
  const { user, role, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  async function handleLogout() {
    await supabase.auth.signOut();
    toast.success("Sesión cerrada");
    navigate({ to: "/auth" });
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Cargando…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster richColors position="top-right" />
      <a
        href="#contenido"
        className="sr-only rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50"
      >
        Saltar al contenido
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">EduStaff</h1>
              <p className="text-xs text-muted-foreground">Gestión de docentes y carga horaria</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{user.email}</p>
              {role && (
                <Badge
                  variant={role === "admin" ? "default" : "secondary"}
                  className="mt-0.5 text-[10px]"
                >
                  {role === "admin" ? "Administrador" : "Docente"}
                </Badge>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout} aria-label="Cerrar sesión">
              <LogOut className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      <main id="contenido" className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
        <Tabs
          value={tab}
          onValueChange={(value) =>
            navigate({ to: "/app", search: { tab: value as Tab }, replace: true })
          }
          className="w-full"
        >
          <TabsList className="mb-4 flex h-auto w-full flex-wrap justify-start sm:w-fit">
            <TabsTrigger value="schedule">Carga horaria</TabsTrigger>
            <TabsTrigger value="teachers">Legajos del personal</TabsTrigger>
            <TabsTrigger value="students">Legajos de alumnos</TabsTrigger>
          </TabsList>
          <TabsContent value="schedule">
            <SchedulePanel />
          </TabsContent>
          <TabsContent value="teachers">
            <TeachersPanel />
          </TabsContent>
          <TabsContent value="students">
            <StudentsPanel ownerId={user.id} key={user.id} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
