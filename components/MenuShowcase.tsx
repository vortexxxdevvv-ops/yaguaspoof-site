import { Check, ChevronRight, Layers, ScanLine, Sparkles, Trash2, Waypoints } from "lucide-react";
import { Logo } from "./Logo";

const ROWS = [
  { tag: "ST", label: "Storage & volume", hint: "seriales de disco y volumen", on: true },
  { tag: "SM", label: "SMBIOS & RAM", hint: "system, board, chassis, UUID, Type 17", on: true },
  { tag: "NW", label: "NDIS MAC", hint: "OID 0x010101 / 0x010102 con OUI real", on: true },
  { tag: "GPU", label: "GPU / VBIOS", hint: "descripción, subsys, string de VBIOS", on: true },
  { tag: "ED", label: "Monitor EDID", hint: "serial 0xFF, nombre 0xFC, checksum", on: true },
  { tag: "OS", label: "OS fingerprint", hint: "MachineGuid, ProductId, HwProfileGuid", on: true },
  { tag: "CL", label: "Trace cleaner", hint: "Prefetch, BAM, Amcache, logs, USN", on: true },
  { tag: "PM", label: "Permanent mode", hint: "no revierte al cerrar", on: true },
];

/* Static replica of the panel: same rail, rows and cards the licence unlocks. */
export function MenuShowcase() {
  return (
    <div className="glass overflow-hidden rounded-[22px] shadow-[0_70px_160px_-70px_#000]">
      <div className="flex items-center justify-between border-b border-[var(--line-soft)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Logo compact />
          <span className="text-[12.5px] font-medium text-foam">YaguaSpoof</span>
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--faint)] sm:inline">
            live panel
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em]">
          <span className="flex items-center gap-1.5 text-mint/80">
            <i className="dot" /> driver cargado
          </span>
          <span className="hidden rounded-full border border-mint/25 bg-mint/[0.07] px-2 py-1 text-mint/80 sm:inline">
            Pro
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[160px_minmax(0,1fr)_228px]">
        <aside className="hidden flex-col gap-3 border-r border-[var(--line-soft)] p-3 lg:flex">
          <nav className="grid gap-1">
            {[
              { label: "Spoof", icon: Sparkles, on: true },
              { label: "Identidades", icon: Layers, on: false },
              { label: "Sesión", icon: Waypoints, on: false },
            ].map((item) => (
              <div
                key={item.label}
                className={`flex items-center gap-2 rounded-[9px] px-2.5 py-2 text-[11.5px] ${
                  item.on ? "bg-mint/[0.11] text-foam" : "text-[var(--dim)]"
                }`}
              >
                <item.icon className="size-3.5 opacity-80" />
                {item.label}
              </div>
            ))}
          </nav>
          <div className="mt-auto grid gap-2 rounded-lg border border-[var(--line-soft)] bg-[rgba(2,16,20,.3)] p-2.5">
            <div className="kv !text-[9px]"><span>licencia</span><b>23 días</b></div>
            <div className="kv !text-[9px]"><span>asiento</span><b>md5c1a</b></div>
            <div className="kv !text-[9px]"><span>build</span><b>2.0</b></div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex items-center gap-2 border-b border-[var(--line-soft)] px-4 py-2.5">
            <span className="text-[11.5px] font-medium text-foam">Superficies</span>
            <span className="font-mono text-[9.5px] text-[var(--faint)]">8 / 8</span>
            <div className="flex-1" />
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-mint/60">todas activas</span>
          </div>

          <div className="grid">
            {ROWS.map((row) => (
              <div
                key={row.tag}
                className="grid grid-cols-[28px_minmax(0,1fr)_34px] items-center gap-2.5 border-b border-[var(--line-soft)] px-4 py-[7px] last:border-0"
              >
                <span className="grid size-7 place-items-center rounded-[8px] border border-mint/20 bg-mint/[0.08] font-mono text-[8px] font-bold text-mint">
                  {row.tag}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11.5px] text-foam">{row.label}</span>
                  <span className="block truncate text-[9.5px] text-[var(--faint)]">{row.hint}</span>
                </span>
                <span
                  className={`relative h-[18px] w-[32px] rounded-full border ${
                    row.on ? "border-mint/45 bg-gradient-to-br from-mint to-aqua" : "border-white/10 bg-white/10"
                  }`}
                >
                  <span
                    className={`absolute top-[2px] size-[13px] rounded-full ${
                      row.on ? "translate-x-[15px] bg-[#04262b]" : "left-[2px] bg-foam/80"
                    }`}
                  />
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--line-soft)] bg-[rgba(3,20,25,.3)] px-4 py-2.5">
            <span className="rounded-lg bg-gradient-to-br from-mint to-aqua px-2.5 py-1.5 text-[10px] font-medium text-[#032027]">
              Run full spoof
            </span>
            <span className="flex items-center gap-1 rounded-lg border border-[var(--line)] px-2 py-1.5 text-[10px] text-[var(--dim)]">
              <ScanLine className="size-3" /> Verify
            </span>
            <span className="flex items-center gap-1 rounded-lg border border-[var(--line)] px-2 py-1.5 text-[10px] text-[var(--dim)]">
              <Trash2 className="size-3" /> Clean
            </span>
            <div className="flex-1" />
            <span className="rounded-lg border border-[var(--danger)]/25 px-2 py-1.5 text-[10px] text-[var(--danger)]">
              Revert all
            </span>
          </div>
        </div>

        <aside className="hidden flex-col gap-2.5 border-l border-[var(--line-soft)] p-3 lg:flex">
          <div className="rounded-lg border border-[var(--line-soft)] bg-[rgba(2,16,20,.45)] p-2.5">
            <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[var(--faint)]">Command</p>
            <p className="mt-1.5 break-all font-mono text-[9.5px] leading-relaxed text-[rgba(214,248,252,.86)]">
              <span className="text-mint">YaguaSpoof.exe</span>{" "}
              <span className="text-[var(--warn)]">--apply --clean --permanent</span>
            </p>
          </div>
          <div className="rounded-lg border border-[var(--line-soft)] bg-[rgba(2,16,20,.45)] p-2.5">
            <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[var(--faint)]">State</p>
            <div className="mt-2 grid gap-1.5">
              <div className="kv !text-[9px]"><span>driver</span><b>S531Driver.sys</b></div>
              <div className="kv !text-[9px]"><span>embed</span><b>rcdata 101</b></div>
              <div className="kv !text-[9px]"><span>identidad</span><b className="text-mint">rotada</b></div>
            </div>
          </div>
          <div className="rounded-lg border border-mint/20 bg-mint/[0.05] p-2.5">
            <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-mint/70">Plan Pro</p>
            <p className="mt-1.5 text-[10px] leading-relaxed text-[var(--dim)]">
              Permanent mode, limpieza completa y soporte directo.
            </p>
            <p className="mt-2 flex items-center gap-1 text-[10px] text-mint">
              activo <Check className="size-3" />
            </p>
          </div>
          <div className="mt-auto flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.12em] text-foam/25">
            asiento único <ChevronRight className="size-3" /> firmado
          </div>
        </aside>
      </div>
    </div>
  );
}
