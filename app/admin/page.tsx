"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Download, Loader2, LockKeyhole, RefreshCw, Ticket, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import PoolBackground from "@/components/PoolBackground";

type AdminTicket = {
  id: number;
  subject: string;
  message: string;
  status: string;
  adminNote: string | null;
  receiptName: string | null;
  hasReceipt: boolean;
  createdAt: number;
  user: string;
  order: {
    code: string | null;
    plan: string;
    days: number;
    amount: number;
    currency: string;
    status: string;
  } | null;
};

const STATUS = ["open", "approved", "rejected", "all"] as const;

function date(unix: number) {
  return new Date(unix * 1000).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function money(ticket: AdminTicket) {
  if (!ticket.order) return "—";
  return `${ticket.order.currency} ${(ticket.order.amount / 100).toFixed(2)}`;
}

export default function AdminPage() {
  const [key, setKey] = useState("");
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<(typeof STATUS)[number]>("open");
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [working, setWorking] = useState<number | null>(null);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("key");
    const stored = window.localStorage.getItem("ygs.admin.key");
    const found = fromUrl || stored || "";
    if (found) {
      setKey(found);
      setInput(found);
      window.localStorage.setItem("ygs.admin.key", found);
    }
  }, []);

  const load = useCallback(
    async (current: string, status: string) => {
      if (!current) return;
      setBusy(true);
      setError("");
      try {
        const res = await fetch(`/api/admin/tickets?status=${status}`, {
          headers: { "x-admin-key": current },
          cache: "no-store",
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          setError((body as { error?: string } | null)?.error ?? `error ${res.status}`);
          setTickets([]);
          return;
        }
        setTickets((body as { tickets: AdminTicket[] }).tickets);
      } catch {
        setError("sin conexión con el servidor");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (key) void load(key, filter);
  }, [key, filter, load]);

  const act = async (ticket: AdminTicket, action: "approve" | "reject") => {
    setWorking(ticket.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/tickets/${ticket.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify({ action, note: notes[ticket.id]?.trim() || undefined }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError((body as { error?: string } | null)?.error ?? `error ${res.status}`);
        return;
      }
      await load(key, filter);
    } catch {
      setError("no se pudo completar la acción");
    } finally {
      setWorking(null);
    }
  };

  const summary = useMemo(() => {
    const pending = tickets.filter((t) => t.status === "open").length;
    const total = tickets.reduce((sum, t) => sum + (t.order?.amount ?? 0), 0);
    return { pending, total };
  }, [tickets]);

  return (
    <>
      <PoolBackground />
      <div className="scrim" />
      <div className="app-scroll">
        <div className="min-h-full">
          <div className="relative z-2 min-h-full pb-16">
            <header className="mx-auto flex w-full max-w-[1100px] flex-wrap items-center justify-between gap-3 px-5 pt-6">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mint/70">
          <Ticket className="size-3.5" />
          yaguaspoof · admin
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {STATUS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-lg border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition ${
                filter === item
                  ? "border-mint/40 bg-mint/[0.1] text-mint"
                  : "border-[var(--line)] text-[var(--dim)] hover:text-foam"
              }`}
            >
              {item}
            </button>
          ))}
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => void load(key, filter)}>
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            Actualizar
          </Button>
        </div>
      </header>

      <main className="mx-auto mt-8 w-full max-w-[1100px] px-5">
        <div className="glass p-4">
          <label className="grid gap-1.5">
            <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--faint)]">
              ADMIN_KEY
            </span>
            <div className="flex flex-wrap gap-2">
              <input
                className="field flex-1"
                type="password"
                spellCheck={false}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="YGS-ADMIN-…"
              />
              <Button
                size="sm"
                onClick={() => {
                  const clean = input.trim();
                  setKey(clean);
                  window.localStorage.setItem("ygs.admin.key", clean);
                  const url = new URL(window.location.href);
                  if (clean) url.searchParams.set("key", clean);
                  else url.searchParams.delete("key");
                  window.history.replaceState(null, "", url.toString());
                }}
              >
                <LockKeyhole className="size-3.5" />
                Entrar
              </Button>
            </div>
          </label>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/[0.06] p-3.5 text-[12px] text-[var(--danger)]">
            {error}
          </div>
        )}

        {key && (
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 font-mono text-[10.5px] text-[var(--faint)]">
            <span>{tickets.length} tickets</span>
            <span>{summary.pending} pendientes en esta vista</span>
            <span>monto acumulado {summary.total / 100}</span>
          </div>
        )}

        {!key && (
          <p className="mt-6 font-mono text-[11px] text-[var(--faint)]">
            pegá la llave de admin para ver los tickets.
          </p>
        )}

        <div className="mt-4 grid gap-3">
          {tickets.map((ticket) => (
            <article key={ticket.id} className="glass p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13.5px] font-medium text-foam">#{ticket.id}</span>
                    <span className="font-mono text-[11px] text-[var(--dim)]">{ticket.user}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
                        ticket.status === "open"
                          ? "border-[var(--warn)]/30 bg-[var(--warn)]/[0.08] text-[var(--warn)]"
                          : ticket.status === "approved"
                            ? "border-mint/30 bg-mint/[0.08] text-mint/85"
                            : "border-[var(--danger)]/30 bg-[var(--danger)]/[0.07] text-[var(--danger)]"
                      }`}
                    >
                      {ticket.status}
                    </span>
                    {ticket.order && (
                      <span className="font-mono text-[10px] text-mint/70">
                        {ticket.order.code ?? "sin código"} · {ticket.order.plan} · {ticket.order.days}d ·{" "}
                        {money(ticket)} · {ticket.order.status}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[12px] text-foam">{ticket.subject}</p>
                  <p className="mt-1 whitespace-pre-wrap text-[11.5px] leading-relaxed text-[var(--dim)]">
                    {ticket.message}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[var(--faint)]">
                    {date(ticket.createdAt)}
                    {ticket.adminNote ? ` · nota: ${ticket.adminNote}` : ""}
                  </p>
                </div>

                {ticket.hasReceipt && (
                  <a
                    href={`/api/admin/tickets/${ticket.id}/receipt?key=${encodeURIComponent(key)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-[11px] text-[var(--dim)] transition hover:bg-mint/[0.07] hover:text-foam"
                  >
                    <Download className="size-3" />
                    {ticket.receiptName ?? "comprobante"}
                  </a>
                )}
              </div>

              {ticket.status === "open" && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    className="field h-9 flex-1 py-0 text-[11.5px]"
                    placeholder="nota para el usuario (opcional)"
                    value={notes[ticket.id] ?? ""}
                    onChange={(event) => setNotes((prev) => ({ ...prev, [ticket.id]: event.target.value }))}
                  />
                  <Button size="sm" disabled={working === ticket.id} onClick={() => void act(ticket, "approve")}>
                    {working === ticket.id ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                    Aprobar y emitir
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={working === ticket.id}
                    onClick={() => void act(ticket, "reject")}
                  >
                    <X className="size-3.5" />
                    Rechazar
                  </Button>
                </div>
              )}
            </article>
          ))}
        </div>
      </main>
          </div>
        </div>
      </div>
    </>
  );
}
