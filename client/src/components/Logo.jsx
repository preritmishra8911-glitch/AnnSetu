// "setu" means bridge - a tiny arch bridge with a plate under it
export default function Logo({ className = 'h-9' }) {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 48 32" className={className} aria-hidden="true">
        <path d="M2 22 Q24 -4 46 22" fill="none" stroke="#1f7a4d" strokeWidth="4" strokeLinecap="round" />
        <path d="M2 24 H46" stroke="#2a332e" strokeWidth="3" strokeLinecap="round" />
        <circle cx="24" cy="12" r="5" fill="#f5a524" stroke="#2a332e" strokeWidth="2" />
      </svg>
      <span className="font-display text-2xl font-extrabold text-leaf-dark leading-none">AnnSetu</span>
    </span>
  );
}
