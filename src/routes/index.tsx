import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import {
  GraduationCap,
  CalendarClock,
  Users,
  BellRing,
  ShieldCheck,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  LogIn,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EduStaff — Gestión moderna de docentes y carga horaria" },
      {
        name: "description",
        content:
          "Plataforma de Recursos Humanos para colegios: administrá docentes, carga horaria, asignaciones y alertas en un solo lugar.",
      },
      { property: "og:title", content: "EduStaff — Gestión moderna de docentes" },
      {
        property: "og:description",
        content: "Docentes, horarios y alertas en una sola plataforma simple y moderna.",
      },
      {
        name: "google-site-verification",
        content: "by7lP4w1OjtzDZ9c-Ynj43PKb3KBNDI2VDYkxoyDQVc",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* NAV */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold">EduStaff</p>
              <p className="text-[11px] text-muted-foreground">Gestión docente</p>
            </div>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#funciones" className="hover:text-foreground transition-colors">
              Funciones
            </a>
            <a href="#como-funciona" className="hover:text-foreground transition-colors">
              Cómo funciona
            </a>
            <a href="#beneficios" className="hover:text-foreground transition-colors">
              Beneficios
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/auth">Iniciar sesión</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/auth">
                Comenzar
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="relative overflow-hidden border-b border-border/60">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent_70%)]"
          />
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Uso libre durante la etapa MVP
              </div>
              <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl">
                Gestioná tu equipo docente <span className="text-primary">sin complicaciones</span>
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
                Centraliza docentes, carga horaria, asignaciones y alertas en una sola plataforma
                moderna pensada para colegios.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link to="/auth">
                    Iniciar sesión
                    <LogIn className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                  <a href="#funciones">Ver funciones</a>
                </Button>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                Gratuito y sin suscripciones. Pensado para el equipo de gestión del colegio.
              </p>
            </div>
          </div>
        </section>

        {/* FUNCIONES */}
        <section id="funciones" className="scroll-mt-16 border-b border-border/60 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-medium uppercase tracking-wider text-primary">Funciones</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Todo lo necesario para administrar tu equipo
              </h2>
              <p className="mt-3 text-muted-foreground">
                Herramientas pensadas para el día a día de la coordinación académica.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Users,
                  title: "Gestión de docentes",
                  desc: "Perfiles, contactos y especialidades centralizados en un solo lugar.",
                },
                {
                  icon: CalendarClock,
                  title: "Carga horaria",
                  desc: "Visualizá y asigná horarios semanales por docente, curso y materia.",
                },
                {
                  icon: BellRing,
                  title: "Alertas inteligentes",
                  desc: "Detecta solapamientos, sobrecarga y huecos de cobertura al instante.",
                },
                {
                  icon: ShieldCheck,
                  title: "Roles y permisos",
                  desc: "Accesos diferenciados para el equipo de gestión con seguridad reforzada.",
                },
                {
                  icon: BarChart3,
                  title: "Vista clara",
                  desc: "Panel limpio con la información que importa, sin ruido innecesario.",
                },
                {
                  icon: GraduationCap,
                  title: "Enfocado en colegios",
                  desc: "Diseñado específicamente para la realidad de las instituciones educativas.",
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="group rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* COMO FUNCIONA */}
        <section
          id="como-funciona"
          className="scroll-mt-16 border-b border-border/60 bg-muted/30 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-medium uppercase tracking-wider text-primary">
                Cómo funciona
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Empezá en tres pasos
              </h2>
              <p className="mt-3 text-muted-foreground">
                Listo para usar desde el primer día, sin instalaciones ni configuraciones complejas.
              </p>
            </div>

            <ol className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Creá tu cuenta",
                  desc: "Registrate como administrador del colegio en menos de un minuto.",
                },
                {
                  step: "02",
                  title: "Cargá tu equipo",
                  desc: "Agregá docentes, materias y la carga horaria correspondiente.",
                },
                {
                  step: "03",
                  title: "Gestioná y mejorá",
                  desc: "Revisá alertas, reasigná horarios y mantené tu colegio organizado.",
                },
              ].map(({ step, title, desc }) => (
                <li key={step} className="rounded-xl border border-border bg-card p-6">
                  <p className="text-xs font-semibold tracking-widest text-primary">{step}</p>
                  <h3 className="mt-3 text-base font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* BENEFICIOS */}
        <section id="beneficios" className="scroll-mt-16 border-b border-border/60 py-20 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-primary">
                Beneficios
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Menos planillas, más tiempo para enseñar
              </h2>
              <p className="mt-4 text-muted-foreground">
                Reemplazá hojas de cálculo dispersas por una herramienta unificada que tu equipo
                entiende desde el primer día.
              </p>
            </div>
            <ul className="space-y-3">
              {[
                "Reduce errores en la asignación horaria",
                "Detecta conflictos antes de que ocurran",
                "Visibilidad total para coordinación y dirección",
                "Acceso seguro con roles diferenciados",
                "Interfaz moderna, rápida y responsive",
              ].map((b) => (
                <li
                  key={b}
                  className="flex items-start gap-3 rounded-lg border border-border bg-card p-4"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <span className="text-sm">{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-10 text-center sm:p-14">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_50%_0%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent_70%)]"
              />
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Listo para organizar tu colegio
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
                Iniciá sesión y empezá a gestionar a tu equipo docente con claridad.
              </p>
              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link to="/auth">
                    Iniciar sesión
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-border/60 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <GraduationCap className="h-4 w-4" />
            <span>EduStaff</span>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} EduStaff. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
