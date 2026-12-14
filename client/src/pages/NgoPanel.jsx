import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api';
import { subscribe } from '../socket';
import Countdown from '../components/Countdown';

const steps = ['Reserved', 'Volunteer assigned', 'Picked up', 'Delivered'];
const stepIndex = (r) => {
  if (r.status === 'delivered') return 3;
  if (r.status === 'picked_up') return 2;
  if (r.delivery?.status === 'assigned') return 1;
  return 0;
};

function Review({ r, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const send = async () => {
    try { await api.post('/reviews', { reservationId: r._id, rating, comment }); toast.success('Thanks for the review'); onDone(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <div className="mt-3 rounded-lg bg-wash p-3">
      <p className="text-sm font-bold">How was {r.donor?.name}?</p>
      <div className="my-1 flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n} stars`} onClick={() => setRating(n)} className={`text-2xl ${n <= rating ? '' : 'opacity-30'}`}>⭐</button>
        ))}
      </div>
      <input className="input" placeholder="Was the food fresh? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn-green mt-2 !py-1 text-sm" onClick={send}>Send review</button>
    </div>
  );
}

export default function NgoPanel() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewed, setReviewed] = useState({});

  const load = () => api.get('/reservations/mine').then((r) => setList(r.data.reservations)).catch((e) => toast.error(errMsg(e))).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);
  useEffect(() => subscribe('notification', load), []);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this reservation? The portions go back to other NGOs.')) return;
    try { await api.patch(`/reservations/${id}/cancel`); toast.success('Reservation cancelled'); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <h1 className="text-3xl">My reservations</h1>
      {loading && <p className="mt-4">Loading...</p>}
      {!loading && list.length === 0 && <div className="card mt-4">You have not reserved anything yet. Go to <b>Find food</b> to see what is nearby.</div>}

      <div className="mt-4 grid gap-5 md:grid-cols-2">
        {list.map((r) => {
          const idx = stepIndex(r);
          const dead = ['cancelled', 'expired'].includes(r.status);
          const d = r.delivery;
          return (
            <div key={r._id} className="card">
              <div className="flex justify-between gap-2">
                <div>
                  <h3 className="text-lg">{r.listing?.title}</h3>
                  <p className="text-sm">{r.quantity} portions from {r.donor?.name}</p>
                  <p className="text-xs text-ink/60">📍 {r.listing?.pickupAddress}</p>
                </div>
                {dead && <span className="chip h-fit">{r.status}</span>}
              </div>

              {!dead && (
                <ol className="mt-3 flex gap-1">
                  {steps.map((s, i) => (
                    <li key={s} className="flex-1">
                      <div className={`h-2 rounded-full ${i <= idx ? 'bg-leaf' : 'bg-ink/10'}`} />
                      <p className={`mt-1 text-xs leading-tight ${i === idx ? 'font-bold' : 'text-ink/50'}`}>{s}</p>
                    </li>
                  ))}
                </ol>
              )}

              {!dead && r.status === 'reserved' && r.listing && (
                <p className="mt-2 text-sm">Food expires in <Countdown to={r.listing.expiresAt} compact /></p>
              )}
              {d?.volunteer && !dead && <p className="mt-2 text-sm">Volunteer: <b>{d.volunteer.name}</b> {d.volunteer.phone}</p>}

              {d && ['assigned', 'picked_up'].includes(d.status) && (
                <div className="mt-3 rounded-lg bg-saffron-soft p-3 text-center">
                  <p className="text-sm font-bold">Delivery code - give it to the volunteer when the food arrives</p>
                  <p className="font-display text-4xl tracking-[0.3em]">{d.deliveryOtp}</p>
                </div>
              )}

              {r.status === 'reserved' && <button className="btn-danger mt-3 !py-1 text-sm" onClick={() => cancel(r._id)}>Cancel reservation</button>}
              {r.status === 'delivered' && !reviewed[r._id] && <Review r={r} onDone={() => setReviewed({ ...reviewed, [r._id]: true })} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
