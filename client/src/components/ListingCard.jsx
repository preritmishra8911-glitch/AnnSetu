import Countdown from './Countdown';
import { categoryEmoji, categoryName } from '../lib';

export default function ListingCard({ l, best = false, children }) {
  const pct = Math.round((l.availableQuantity / l.totalQuantity) * 100);
  return (
    <div className="card relative flex flex-col gap-2">
      {best && (
        <span className="absolute -top-3 -right-2 rotate-3 rounded-md bg-saffron border-2 border-ink/80 px-2 py-0.5 text-xs font-extrabold">
          Best match
        </span>
      )}
      <div className="flex gap-3">
        {l.imageUrl ? (
          <img src={l.imageUrl} alt="" className="h-20 w-20 rounded-lg object-cover border-2 border-ink/20" />
        ) : (
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-saffron-soft text-4xl">{categoryEmoji[l.category] || '🍽️'}</div>
        )}
        <div className="min-w-0">
          <h3 className="text-lg leading-tight">{l.title}</h3>
          <p className="text-sm text-ink/70 truncate">{l.org?.name || 'Donor'}{l.org?.verified && ' ✔'}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            <span className="chip">{l.foodType === 'veg' ? '🟢 Veg' : '🔴 Non-veg'}</span>
            <span className="chip">{categoryName[l.category]}</span>
          </div>
        </div>
      </div>

      {l.description && <p className="text-sm text-ink/80">{l.description}</p>}

      <div>
        <div className="flex justify-between text-sm font-bold">
          <span>{l.availableQuantity} of {l.totalQuantity} portions left</span>
          <span>{pct}%</span>
        </div>
        <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-ink/30 bg-white">
          <div className="h-full bg-leaf" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span>Fresh for <Countdown to={l.expiresAt} /></span>
        {l.distanceKm != null && <span className="font-bold">{l.distanceKm} km away</span>}
      </div>
      <p className="text-xs text-ink/60">📍 {l.pickupAddress}</p>
      {children}
    </div>
  );
}
