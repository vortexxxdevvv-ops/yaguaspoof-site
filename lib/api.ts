export type Billing = "monthly" | "yearly";

export type Plan = {
  id: string;
  name: string;
  monthly: number;
  yearly: number;
  trialDays?: number;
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

export type Account = {
  user: { id: number; email: string; createdAt: number };
  license: AccountLicense | null;
  licenses?: AccountLicense[];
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
  checkout(token: string, planId: string, billing: Billing) {
    return request<{ url: string }>("/api/checkout", {
      method: "POST",
      headers: tokenHeader(token),
      body: JSON.stringify({ planId, billing }),
    });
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
