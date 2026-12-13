export const DISCORD_INVITE = "https://discord.gg/CjM9DUBVtA";

export function DiscordMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.317 4.369a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

/* Botón flotante: entra al Discord de la comunidad. */
export function DiscordFab() {
  return (
    <a
      href={DISCORD_INVITE}
      target="_blank"
      rel="noreferrer"
      aria-label="Entrar al Discord de YaguaSpoof"
      className="group fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-[#5865F2]/45 bg-[#5865F2]/20 px-3.5 py-3 text-[#cdd3ff] shadow-[0_10px_40px_-12px_rgba(88,101,242,.9)] backdrop-blur-xl transition hover:border-[#5865F2]/80 hover:bg-[#5865F2]/35 hover:text-white"
    >
      <DiscordMark className="size-5" />
      <span className="max-w-0 overflow-hidden whitespace-nowrap font-mono text-[10.5px] uppercase tracking-[0.14em] transition-all duration-300 group-hover:max-w-[120px]">
        discord
      </span>
    </a>
  );
}
