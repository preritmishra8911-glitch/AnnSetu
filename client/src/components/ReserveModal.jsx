import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api';

export default function ReserveModal({ listing, onClose, onDone }) {
  const [qty, setQty] = useState(Math.min(10, listing.availableQuantity));
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await api.post('/reservations', { listingId: listing._id, quantity: qty });
      toast.success(`Reserved ${qty} portions. A volunteer will be notified.`);
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" role="dialog" aria-modal="true">
      <div className="card w-full max-w-sm">
        <h3 className="text-xl">Reserve food</h3>
        <p className="text-sm text-ink/70">{listing.title} - {listing.availableQuantity} portions left</p>
        <label className="label mt-3" htmlFor="qty">How many portions do you need?</label>
        <input id="qty" type="number" min="1" max={listing.availableQuantity} className="input" value={qty}
          onChange={(e) => setQty(Math.max(1, Math.min(listing.availableQuantity, Number(e.target.value) || 1)))} />
        <div className="mt-2 flex gap-2">
          <button className="btn-ghost !py-1 text-sm" onClick={() => setQty(Math.ceil(listing.availableQuantity / 2))}>Half</button>
          <button className="btn-ghost !py-1 text-sm" onClick={() => setQty(listing.availableQuantity)}>All of it</button>
        </div>
        <p className="mt-2 text-xs text-ink/60">Other NGOs can still reserve the rest.</p>
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy} onClick={submit}>Reserve {qty}</button>
        </div>
      </div>
    </div>
  );
}
