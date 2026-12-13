export type Billing = "monthly" | "yearly";

export type Plan = {
  id: string;
  name: string;
  monthly: number;
  yearly: number;
  trialDays?: number;
  trialHours?: number;
  features: string[];
  popular?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    monthly: 0,
    yearly: 0,
    trialDays: 1,
    trialHours: 5,
    features: [
      "Prueba de 5 horas",
      "Las 6 superficies base",
      "Activación por asiento",
      "Reversión automática al cerrar",
    ],
  },
  {
    id: "standard",
    name: "Standard",
    monthly: 9.99,
    yearly: 7.99,
    popular: true,
    features: [
      "Todas las superficies base",
      "Identidades antes / después",
      "Limpieza de rastros",
      "Clave al Gmail de tu cuenta",
      "Renovación acumulativa",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 19.99,
    yearly: 15.99,
    features: [
      "Todo lo de Standard",
      "Permanent mode",
      "Prioridad en builds y firmas",
      "Soporte directo",
      "Uso en tu equipo principal",
    ],
  },
];

export function planById(id: string) {
  return PLANS.find((plan) => plan.id === id) ?? null;
}

export function priceFor(plan: Plan, billing: Billing) {
  return billing === "yearly" ? plan.yearly * 12 : plan.monthly;
}

export function daysFor(billing: Billing) {
  return billing === "yearly" ? 365 : 30;
}

export function tierName(tier: string) {
  if (tier === "pro") return "Pro";
  if (tier === "standard") return "Standard";
  if (tier === "free") return "Prueba";
  return "Licencia";
}
