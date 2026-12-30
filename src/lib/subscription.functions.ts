import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const MP_API = "https://api.mercadopago.com";
const MONTHLY_AMOUNT = 30000;
const CURRENCY = "ARS";
const REASON = "Suscripción mensual EduStaff";

export const getMySubscription = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("subscriptions")
      .select("status, trial_ends_at, current_period_end, mp_preapproval_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw new Error(error.message);

    const now = Date.now();
    const trialEnds = data?.trial_ends_at ? new Date(data.trial_ends_at).getTime() : 0;
    const trialActive = data?.status === "trialing" && trialEnds > now;
    const daysLeft = trialActive ? Math.max(0, Math.ceil((trialEnds - now) / 86400000)) : 0;
    const hasAccess = data?.status === "active" || trialActive;

    return {
      status: data?.status ?? "trialing",
      trialEndsAt: data?.trial_ends_at ?? null,
      currentPeriodEnd: data?.current_period_end ?? null,
      hasPreapproval: !!data?.mp_preapproval_id,
      daysLeft,
      hasAccess,
      amount: MONTHLY_AMOUNT,
      currency: CURRENCY,
    };
  });

export const createSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId, claims } = context;
    const token = process.env.MP_ACCESS_TOKEN;
    const appUrl = process.env.APP_URL;
    if (!token) throw new Error("Falta MP_ACCESS_TOKEN");
    if (!appUrl) throw new Error("Falta APP_URL");

    const payerEmail = (claims as { email?: string }).email;
    if (!payerEmail) throw new Error("Usuario sin email");

    const body = {
      reason: REASON,
      external_reference: userId,
      payer_email: payerEmail,
      back_url: `${appUrl}/?mp=ok`,
      notification_url: `${appUrl}/api/public/mp-webhook`,
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: MONTHLY_AMOUNT,
        currency_id: CURRENCY,
      },
      status: "pending",
    };

    const res = await fetch(`${MP_API}/preapproval`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const json = (await res.json()) as { init_point?: string; id?: string; message?: string };
    if (!res.ok || !json.init_point) {
      console.error("[MP] createPreapproval failed", res.status, json);
      throw new Error(json.message || "No se pudo crear la suscripción en Mercado Pago");
    }

    return { initPoint: json.init_point, preapprovalId: json.id };
  });
