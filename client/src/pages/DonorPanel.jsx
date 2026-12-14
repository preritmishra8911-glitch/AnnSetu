import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api';
import { subscribe } from '../socket';
import { categoryName, userCoords } from '../lib';
import Countdown from '../components/Countdown';
import LocationField from '../components/LocationField';

const statusText = {
  available: 'Open', partially_reserved: 'Partly reserved', reserved: 'Fully reserved',
  completed: 'Done', expired: 'Expired', cancelled: 'Cancelled',
};

export default function DonorPanel() {
  const { user } = useSelector((s) => s.auth);
  const blank = { title: '', description: '', foodType: 'veg', category: 'cooked', quantity: 20, hours: 4, address: user.address || '' };
  const [form, setForm] = useState(blank);
  const [loc, setLoc] = useState(userCoords(user));
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [listings, setListings] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [summary, setSummary] = useState(null);

  const load = async () => {
    const [l, d, s] = await Promise.all([api.get('/listings/mine'), api.get('/deliveries/donor'), api.get('/analytics/summary')]);
    setListings(l.data.listings); setDeliveries(d.data.deliveries); setSummary(s.data);
  };
  useEffect(() => { load().catch((e) => toast.error(errMsg(e))); }, []);
  useEffect(() => subscribe('notification', () => load().catch(() => {})), []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries({ ...form, ...loc }).forEach(([k, v]) => fd.append(k, v));
      if (image) fd.append('image', image);
      const { data } = await api.post('/listings', fd);
      toast.success(`Posted! ${data.notifiedNgos} NGOs nearby were alerted.`);
      setForm(blank); setImage(null);
      load();
    } catch (err) { toast.error(errMsg(err)); }
    setBusy(false);
  };

  const cancel = async (id) => {
    if (!window.confirm('Cancel this listing? NGOs who reserved it will be told.')) return;
    try { await api.delete(`/listings/${id}`); toast.success('Listing cancelled'); load(); }
    catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl">Hello, {user.name}</h1>
        {summary && (
          <p className="text-ink/70">
            You have listed {summary.portionsListed} portions so far and {summary.portionsDelivered} reached people.
          </p>
        )}
      </div>

      {deliveries.length > 0 && (
        <section>
          <h2 className="text-2xl">Pickup codes</h2>
          <p className="mb-3 text-sm text-ink/70">Tell the code to the volunteer only when they are standing in front of you.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {deliveries.map((d) => (
              <div key={d._id} className="card">
                <p className="font-bold">{d.listing?.title} - {d.reservation?.quantity} portions</p>
                <p className="text-sm">For {d.ngo?.name}</p>
                {d.status === 'open' && <p className="mt-2 text-sm text-ink/60">Waiting for a volunteer to accept...</p>}
                {d.status === 'assigned' && (
                  <>
                    <p className="mt-2 text-sm">Volunteer: {d.volunteer?.name} {d.volunteer?.phone && `(${d.volunteer.phone})`}</p>
                    <p className="mt-2 rounded-lg bg-saffron-soft py-2 text-center font-display text-4xl tracking-[0.3em]">{d.pickupOtp}</p>
                  </>
                )}
                {d.status === 'picked_up' && <p className="mt-2 font-bold text-leaf-dark">Picked up. On its way.</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-8 lg:grid-cols-5">
        <form onSubmit={submit} className="card space-y-3 lg:col-span-2">
          <h2 className="text-2xl">Post surplus food</h2>
          <div><label className="label" htmlFor="t">What is it?</label><input id="t" required className="input" placeholder="Veg pulao and dal" value={form.title} onChange={set('title')} /></div>
          <div><label className="label" htmlFor="d">Notes (optional)</label><input id="d" className="input" placeholder="packed in foil trays, hot" value={form.description} onChange={set('description')} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="ft">Veg or non-veg</label>
              <select id="ft" className="input" value={form.foodType} onChange={set('foodType')}><option value="veg">Veg</option><option value="nonveg">Non-veg</option></select></div>
            <div><label className="label" htmlFor="c">Category</label>
              <select id="c" className="input" value={form.category} onChange={set('category')}>{Object.entries(categoryName).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div><label className="label" htmlFor="q">Portions</label><input id="q" type="number" min="1" required className="input" value={form.quantity} onChange={set('quantity')} /></div>
            <div><label className="label" htmlFor="h">Safe to eat for (hours)</label><input id="h" type="number" min="0.5" step="0.5" required className="input" value={form.hours} onChange={set('hours')} /></div>
          </div>
          <div><label className="label" htmlFor="a">Pickup address</label><input id="a" className="input" value={form.address} onChange={set('address')} /></div>
          <LocationField value={loc} onChange={setLoc} />
          <div><label className="label" htmlFor="i">Photo (optional)</label><input id="i" type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} /></div>
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Posting...' : 'Post food'}</button>
        </form>

        <div className="space-y-4 lg:col-span-3">
          <h2 className="text-2xl">Your listings</h2>
          {listings.length === 0 && <div className="card">Nothing posted yet. Fill the form on the left. It takes about a minute.</div>}
          {listings.map((l) => (
            <div key={l._id} className="card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg">{l.title}</h3>
                  <p className="text-sm">{l.availableQuantity} of {l.totalQuantity} portions unreserved</p>
                </div>
                <span className="chip">{statusText[l.status]}</span>
              </div>
              {['available', 'partially_reserved', 'reserved'].includes(l.status) && (
                <p className="mt-1 text-sm">Expires in <Countdown to={l.expiresAt} compact /></p>
              )}
              {l.reservations.length > 0 && (
                <ul className="mt-2 space-y-1 border-t border-ink/10 pt-2 text-sm">
                  {l.reservations.map((r) => (
                    <li key={r._id}>{r.ngo?.name}: {r.quantity} portions <span className="chip ml-1">{r.status.replace('_', ' ')}</span></li>
                  ))}
                </ul>
              )}
              {['available', 'partially_reserved', 'reserved'].includes(l.status) && (
                <button className="btn-danger mt-3 !py-1 text-sm" onClick={() => cancel(l._id)}>Cancel listing</button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
