import { useId } from "react";

// Decorative artwork for the service category, not a provider's actual output.
const palettes = [
  ["#17213d", "#8179ec", "#8dd9f4"],
  ["#10332f", "#39b9a5", "#a0f2d6"],
  ["#322044", "#d478b5", "#9b9fff"],
  ["#30231c", "#e69b58", "#f4d39a"],
];

export function ServiceArtwork({ title }: { title: string }) {
  const id = useId().replace(/:/g, "");
  const seed = [...title].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0);
  const [base, accent, light] = palettes[seed % palettes.length];
  return (
    <div className="relative mb-5 h-24 overflow-hidden rounded-[16px] border border-white/10" aria-hidden="true">
      <svg viewBox="0 0 420 96" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`${id}-bg`} x1="0" x2="1" y1="0" y2="1">
            <stop stopColor={base} />
            <stop offset="1" stopColor={accent} stopOpacity=".52" />
          </linearGradient>
          <linearGradient id={`${id}-line`} x1="0" x2="1" y1="0" y2="1">
            <stop stopColor={light} stopOpacity=".85" />
            <stop offset="1" stopColor={accent} stopOpacity=".12" />
          </linearGradient>
        </defs>
        <rect width="420" height="96" fill={`url(#${id}-bg)`} />
        <g fill="none" stroke={`url(#${id}-line)`} strokeWidth="1.2">
          {Array.from({ length: 15 }, (_, i) => (
            <path key={i} d={`M ${170 + i * 12} 110 Q ${230 + i * 10} ${-35 + i * 3} ${440 + i * 3} ${14 + i * 6}`} />
          ))}
        </g>
        <circle cx={305 + seed % 40} cy="31" r="3" fill={light} />
      </svg>
      <span className="absolute bottom-3 left-4 rounded-full border border-white/15 bg-black/20 px-2.5 py-1 text-[10px] font-medium tracking-[0.12em] text-white/85">
        BANNER API
      </span>
    </div>
  );
}
