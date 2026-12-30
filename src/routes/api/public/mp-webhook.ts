import { createFileRoute } from "@tanstack/react-router";

const MP_API = "https://api.mercadopago.com";

type Preapproval = {
  id: string;
  status: string;
  external_reference?: string;
  next_payment_date?: string;
};

function mapStatus(mpStatus: string): "active" | "canceled" | "past_due" | null {
  switch (mpStatus) {
    case "authorized":
      return "active";
    case "paused":
    case "cancelled":
      return "canceled";
    case "pending":
      return null; // no change yet — user hasn't completed card setup
    default:
      return "past_due";
  }
}

export const Route = createFileRoute("/api/public/mp-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = process.env.MP_ACCESS_TOKEN;
        if (!token) {
          console.error("[MP webhook] Missing MP_ACCESS_TOKEN");
          return new Response("config", { status: 500 });
        }

        let payload: { type?: string; action?: string; data?: { id?: string } } = {};
        try {
          payload = await request.json();
        } catch {
          // MP sometimes uses query string only
          const url = new URL(request.url);
          const id = url.searchParams.get("data.id") || url.searchParams.get("id");
          const type = url.searchParams.get("type") || url.searchParams.get("topic") || undefined;
          if (id) payload = { type, data: { id } };
        }

        const url = new URL(request.url);
        const topic =
          payload.type ||
          payload.action ||
          url.searchParams.get("type") ||
          url.searchParams.get("topic");

        const dataId =
          payload.data?.id || url.searchParams.get("data.id") || url.searchParams.get("id");

        if (!dataId) return new Response("ok"); // ack but ignore

        // We only care about preapproval (subscription) events.
        const isPreapproval =
          !topic || String(topic).includes("preapproval") || String(topic).includes("subscription");
        if (!isPreapproval) return new Response("ok");

        const mpRes = await fetch(`${MP_API}/preapproval/${dataId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!mpRes.ok) {
          console.error("[MP webhook] fetch preapproval failed", mpRes.status);
          return new Response("ok"); // ack so MP doesn't retry forever
        }
        const pre = (await mpRes.json()) as Preapproval;

        const userId = pre.external_reference;
        if (!userId) return new Response("ok");

        const newStatus = mapStatus(pre.status);
        if (!newStatus) return new Response("ok");

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const update: {
          status: "active" | "canceled" | "past_due";
          mp_preapproval_id: string;
          current_period_end?: string;
        } = {
          status: newStatus,
          mp_preapproval_id: pre.id,
        };
        if (pre.next_payment_date && newStatus === "active") {
          update.current_period_end = pre.next_payment_date;
        }

        const { error } = await supabaseAdmin
          .from("subscriptions")
          .update(update)
          .eq("user_id", userId);

        if (error) {
          console.error("[MP webhook] db update failed", error);
          return new Response("db", { status: 500 });
        }

        return new Response("ok");
      },
      GET: async () => new Response("ok"),
    },
  },
});
