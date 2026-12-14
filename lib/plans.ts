export type Billing = "weekly" | "monthly";

export type Plan = {
  id: string;
  name: string;
  /* Precios en dólares; los pesos van aparte para no depender del cambio. */
  weekly: number;
  monthly: number;
  weeklyArs: number;
  monthlyArs: number;
  trialDays?: number;
  trialHours?: number;
  features: string[];
  popular?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    weekly: 0,
    monthly: 0,
    weeklyArs: 0,
    monthlyArs: 0,
    trialDays: 1,
    trialHours: 5,
    features: [
      "Prueba de 5 horas",
      "Las 6 superficies base",
      "Activación por asiento",
      "Reversión al reiniciar",
    ],
  },
  {
    id: "standard",
    name: "Standard",
    weekly: 5,
    monthly: 20,
    weeklyArs: 12000,
    monthlyArs: 33000,
    popular: true,
    features: [
      "Todas las superficies base",
      "Identidades antes / después",
      "Limpieza de rastros",
      "Clave al Gmail de tu cuenta",
      "Renovación acumulativa",
      "ARS 12.000 por semana · 33.000 por mes",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    weekly: 8,
    monthly: 35,
    weeklyArs: 20000,
    monthlyArs: 58000,
    features: [
      "Todo lo de Standard",
      "Permanent mode",
      "Prioridad en builds y firmas",
      "Soporte directo",
      "Uso en tu equipo principal",
      "ARS 20.000 por semana · 58.000 por mes",
    ],
  },
];

export function planById(id: string) {
  return PLANS.find((plan) => plan.id === id) ?? null;
}

export function priceFor(plan: Plan, billing: Billing) {
  return billing === "weekly" ? plan.weekly : plan.monthly;
}

export function priceForArs(plan: Plan, billing: Billing) {
  return billing === "weekly" ? plan.weeklyArs : plan.monthlyArs;
}

export function daysFor(billing: Billing) {
  return billing === "weekly" ? 7 : 30;
}

export function tierName(tier: string) {
  if (tier === "pro") return "Pro";
  if (tier === "standard") return "Standard";
  if (tier === "free") return "Prueba";
  return "Licencia";
}
