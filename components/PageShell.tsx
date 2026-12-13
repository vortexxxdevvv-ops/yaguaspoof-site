import Link from "next/link";
import PoolBackground from "@/components/PoolBackground";
import { Logo } from "@/components/Logo";
import { DiscordMark, DISCORD_INVITE } from "@/components/DiscordLink";

const LINKS = [
  { href: "/descargar", label: "Descargar" },
  { href: "/faq", label: "Preguntas" },
  { href: "/terminos", label: "Términos" },
  { href: "/reembolsos", label: "Reembolsos" },
  { href: "/privacidad", label: "Privacidad" },
];

export function PageShell({
  kicker,
  title,
  intro,
  children,
}: {
  kicker: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <PoolBackground />
      <div className="scrim" />
      <div className="app-scroll">
        <div className="relative z-2 min-h-full pb-16">
          <header className="mx-auto flex w-full max-w-[980px] items-center justify-between gap-4 px-5 pt-6">
            <Link href="/" aria-label="Volver a YaguaSpoof">
              <Logo />
            </Link>
            <a
              href={DISCORD_INVITE}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-[#5865F2]/40 bg-[#5865F2]/15 px-3 py-2 text-[11px] text-[#cdd3ff] transition hover:border-[#5865F2]/70 hover:bg-[#5865F2]/30 hover:text-white"
            >
              <DiscordMark className="size-3.5" />
              Discord
            </a>
          </header>

          <main className="mx-auto mt-12 w-full max-w-[820px] px-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mint/70">{kicker}</p>
            <h1 className="mt-3 max-w-[24ch] text-[clamp(28px,4.4vw,44px)] font-semibold leading-[1.05] tracking-[-0.03em] text-foam">
              {title}
            </h1>
            {intro && (
              <p className="mt-4 max-w-[70ch] text-[13px] leading-relaxed text-[var(--dim)]">{intro}</p>
            )}

            <div className="mt-8 grid gap-4 text-[12.5px] leading-relaxed text-[var(--dim)]">{children}</div>

            <nav className="mt-12 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--line-soft)] pt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-foam/35">
              {LINKS.map((link) => (
                <Link key={link.href} href={link.href} className="transition hover:text-mint/80">
                  {link.label}
                </Link>
              ))}
            </nav>
          </main>
        </div>
      </div>
    </>
  );
}

export function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="glass p-5">
      {title && <h2 className="mb-2 text-[14px] font-medium text-foam">{title}</h2>}
      <div className="grid gap-2">{children}</div>
    </section>
  );
}

export function Steps({ items }: { items: [string, string][] }) {
  return (
    <ol className="grid gap-3">
      {items.map(([title, copy], index) => (
        <li key={title} className="flex gap-3">
          <span className="mt-0.5 grid size-7 flex-none place-items-center rounded-[9px] border border-mint/20 bg-mint/[0.06] font-mono text-[10px] text-mint">
            {index + 1}
          </span>
          <div>
            <p className="text-[12.5px] font-medium text-foam">{title}</p>
            <p className="mt-0.5 text-[11.5px] text-[var(--dim)]">{copy}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
