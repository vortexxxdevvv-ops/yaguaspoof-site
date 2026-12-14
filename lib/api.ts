export type Billing = "monthly" | "weekly";

export type Plan = {
  id: string;
  name: string;
  monthly: number;
  weekly: number;
  weeklyArs?: number;
  monthlyArs?: number;
  featuresEn?: string[];
  trialDays?: number;
  trialHours?: number;
  features: string[];
  popular?: boolean;
};

export type AccountLicense = {
  key: string;
  plan: string;
  planName: string;
  days: number;
  issuedAt: number;
  expiresAt: number;
  device: string | null;
  active: boolean;
};

export type OrderInfo = {
  id: number;
  code: string | null;
  plan: string;
  days: number;
  amount: number;
  currency: string;
  status: string;
  method: string;
  note: string | null;
  hwid: string | null;
  createdAt: number;
  reviewedAt: number | null;
};

export type TicketInfo = {
  id: number;
  orderId: number | null;
  subject: string;
  status: string;
  adminNote: string | null;
  hasReceipt: boolean;
  createdAt: number;
};

export type BankInfo = {
  alias: string;
  cbu: string;
  holder: string;
  notes: string;
  currency: string;
};

export type Account = {
  user: { id: number; email: string; role?: string; createdAt: number };
  license: AccountLicense | null;
  licenses?: AccountLicense[];
  orders?: OrderInfo[];
  tickets?: TicketInfo[];
};

export type PlansResponse = {
  currency: string;
  plans: Plan[];
  devGrant: boolean;
};

const BASE = "";
export const API_BASE = BASE;

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError("Sin conexión con el servidor de licencias.", 0, "network");
  }
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!res.ok) {
    const record = (body ?? {}) as { error?: string; code?: string };
    throw new ApiError(record.error ?? `Error ${res.status}`, res.status, record.code);
  }
  return body as T;
}

function tokenHeader(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export const api = {
  register(email: string, password: string) {
    return request<{ token: string; user: Account["user"] }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  login(email: string, password: string) {
    return request<{ token: string; user: Account["user"] }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  me(token: string) {
    return request<Account>("/api/me", { headers: tokenHeader(token) });
  },
  plans() {
    return request<PlansResponse>("/api/plans");
  },
  checkout(token: string, planId: string, billing: Billing, currency?: "USD" | "ARS") {
    return request<{ url: string; order: OrderInfo; bank: BankInfo; plan: { id: string; name: string; days: number }; price: number }>(
      "/api/checkout",
      {
        method: "POST",
        headers: tokenHeader(token),
        body: JSON.stringify({ planId, billing, currency }),
      },
    );
  },
  createTicket(token: string, orderId: number, subject: string, message: string, receipt: File) {
    const form = new FormData();
    form.set("orderId", String(orderId));
    form.set("subject", subject);
    form.set("message", message);
    form.set("receipt", receipt);
    return fetch("/api/tickets", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    }).then(async (res) => {
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new ApiError(
          (body as { error?: string } | null)?.error ?? "no se pudo enviar el ticket",
          res.status,
        );
      }
      return body as { ticket: TicketInfo; orderCode: string | null };
    });
  },
  bank() {
    return request<{ bank: BankInfo }>("/api/bank");
  },
  trial(token: string) {
    return request<{ license: AccountLicense }>("/api/trial", {
      method: "POST",
      headers: tokenHeader(token),
    });
  },
  redeem(token: string, key: string) {
    return request<{ license: AccountLicense }>("/api/license/redeem", {
      method: "POST",
      headers: tokenHeader(token),
      body: JSON.stringify({ key }),
    });
  },
  devGrant(token: string, planId: string, billing: Billing) {
    return request<{ license: AccountLicense }>("/api/dev/grant", {
      method: "POST",
      headers: tokenHeader(token),
      body: JSON.stringify({ planId, billing }),
    });
  },
  license(token: string) {
    return request<{ license: AccountLicense | null }>("/api/license", {
      headers: tokenHeader(token),
    });
  },
};

export const session = {
  read(): string | null {
    try {
      return localStorage.getItem("s531.token");
    } catch {
      return null;
    }
  },
  write(token: string | null) {
    try {
      if (token) localStorage.setItem("s531.token", token);
      else localStorage.removeItem("s531.token");
    } catch {
      /* storage unavailable */
    }
  },
};
