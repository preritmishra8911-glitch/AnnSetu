import { useEffect, useState } from 'react';

const pad = (n) => String(n).padStart(2, '0');

export default function Countdown({ to, compact = false }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const ms = new Date(to).getTime() - now;
  if (ms <= 0) return <span className="font-bold text-chilli">Expired</span>;

  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const urgent = ms < 3600000;

  return (
    <span className={`inline-flex items-center gap-1.5 font-bold ${urgent ? 'text-chilli' : 'text-leaf-dark'}`}>
      <span className={`inline-block h-2 w-2 rounded-full ${urgent ? 'bg-chilli beat' : 'bg-leaf'}`} />
      {compact ? `${h}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(s)}`}
    </span>
  );
}
