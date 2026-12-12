import { useId } from "react";
import { cn } from "@/lib/utils";

/* Yaguareté emblem — celeste, white and the sun's gold, drawn as flat vector. */
export function YaguareteMark({ className }: { className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="YaguaSpoof">
      <defs>
        <linearGradient id={`fur-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9bd3ef" />
          <stop offset="0.55" stopColor="#d9f0fb" />
          <stop offset="1" stopColor="#f3fbff" />
        </linearGradient>
        <linearGradient id={`badge-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0a333d" />
          <stop offset="1" stopColor="#041a20" />
        </linearGradient>
      </defs>

      <rect x="1" y="1" width="62" height="62" rx="16" fill={`url(#badge-${id})`} />
      <rect x="1" y="1" width="62" height="62" rx="16" fill="none" stroke="#74acdf" strokeOpacity="0.5" />
      <circle cx="32" cy="33" r="26" fill="none" stroke="#f6b40e" strokeOpacity="0.18" />

      {/* ears */}
      <path d="M15 26 L12.5 14.5 L24.5 19.5 Z" fill={`url(#fur-${id})`} />
      <path d="M49 26 L51.5 14.5 L39.5 19.5 Z" fill={`url(#fur-${id})`} />
      <path d="M16.5 24.5 L15.2 18.7 L21.2 21.3 Z" fill="#74acdf" opacity="0.65" />
      <path d="M47.5 24.5 L48.8 18.7 L42.8 21.3 Z" fill="#74acdf" opacity="0.65" />

      {/* head */}
      <path
        d="M32 15.5 C43 15.5 50 23.5 50 33.5 C50 46 42.5 54 32 54 C21.5 54 14 46 14 33.5 C14 23.5 21 15.5 32 15.5 Z"
        fill={`url(#fur-${id})`}
      />
      {/* celeste crown */}
      <path
        d="M32 15.5 C43 15.5 50 23.5 50 33.5 C50 35.2 49.8 36.8 49.4 38.3 C45.6 34.8 40.4 32.8 32 32.8 C23.6 32.8 18.4 34.8 14.6 38.3 C14.2 36.8 14 35.2 14 33.5 C14 23.5 21 15.5 32 15.5 Z"
        fill="#74acdf"
        opacity="0.55"
      />

      {/* muzzle */}
      <path d="M32 34.5 C38.5 34.5 43 38 43 43.5 C43 49.5 38 53 32 53 C26 53 21 49.5 21 43.5 C21 38 25.5 34.5 32 34.5 Z" fill="#ffffff" opacity="0.94" />

      {/* rosettes */}
      <g fill="none" stroke="#5b92b5" strokeWidth="1.6" strokeOpacity="0.75">
        <circle cx="21.5" cy="28" r="2.4" />
        <circle cx="42.5" cy="28" r="2.4" />
        <circle cx="17.5" cy="35.5" r="2.1" />
        <circle cx="46.5" cy="35.5" r="2.1" />
      </g>
      <g fill="#f6b40e" fillOpacity="0.55">
        <circle cx="21.5" cy="28" r="0.7" />
        <circle cx="42.5" cy="28" r="0.7" />
        <circle cx="17.5" cy="35.5" r="0.6" />
        <circle cx="46.5" cy="35.5" r="0.6" />
      </g>

      {/* eyes */}
      <ellipse cx="24.5" cy="30" rx="2.6" ry="2.1" fill="#f6b40e" />
      <ellipse cx="39.5" cy="30" rx="2.6" ry="2.1" fill="#f6b40e" />
      <ellipse cx="24.8" cy="30" rx="1.1" ry="1.7" fill="#08252c" />
      <ellipse cx="39.2" cy="30" rx="1.1" ry="1.7" fill="#08252c" />

      {/* nose + mouth */}
      <path d="M29.4 40.6 L34.6 40.6 L32 43.4 Z" fill="#0b2b33" />
      <path d="M32 43.4 L32 46.4 M32 46.4 C30.6 47.6 28.8 47.7 27.6 46.9 M32 46.4 C33.4 47.6 35.2 47.7 36.4 46.9" stroke="#0b2b33" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.8" />

      {/* whiskers */}
      <g stroke="#ffffff" strokeOpacity="0.65" strokeWidth="0.8" strokeLinecap="round">
        <path d="M21.5 42.5 L14.5 41.5 M21.5 44.5 L15 45.5" />
        <path d="M42.5 42.5 L49.5 41.5 M42.5 44.5 L49 45.5" />
      </g>

      {/* sun accent */}
      <circle cx="32" cy="8" r="2.1" fill="#f6b40e" opacity="0.85" />
      <g stroke="#f6b40e" strokeWidth="0.8" strokeLinecap="round" opacity="0.6">
        <path d="M32 3.6 L32 4.8 M32 11.2 L32 12.4 M27.6 8 L28.8 8 M35.2 8 L36.4 8" />
      </g>
    </svg>
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <YaguareteMark className="size-10 flex-none rounded-xl shadow-[0_0_28px_-12px_rgba(116,172,223,.85)]" />
      {!compact && (
        <div>
          <h1 className="text-[17px] font-semibold leading-none text-foam">YaguaSpoof</h1>
          <span className="mt-1.5 block whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.17em] text-foam/40">
            yaguareté kernel
          </span>
        </div>
      )}
    </div>
  );
}
