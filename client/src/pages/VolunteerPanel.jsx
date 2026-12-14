import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api';
import { subscribe } from '../socket';
import { userCoords } from '../lib';
import Countdown from '../components/Countdown';
import MapView from '../components/MapView';

const toLatLng = (p) => ({ lat: p.location.coordinates[1], lng: p.location.coordinates[0] });

function Job({ d, reload }) {
  const [otp, setOtp] = useState('');
  const [showMap, setShowMap] = useState(false);
  const [info, setInfo] = useState(null);

  const verify = async (kind) => {
    try {
      const { data } = await api.post(`/deliveries/${d._id}/verify-${kind}`, { otp });
      toast.success(data.message); setOtp(''); reload();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const active = ['assigned', 'picked_up'].includes(d.status);
  return (
    <div className="card">
      <div className="flex justify-between gap-2">
        <h3 className="text-lg">{d.listing?.title} <span className="text-sm font-normal">({d.reservation?.quantity} portions)</span></h3>
        <span className="chip h-fit">{d.status.replace('_', ' ')}</span>
      </div>
      <p className="mt-1 text-sm">⬆️ <b>Pick up:</b> {d.donor?.name}, {d.pickup?.address}</p>
      <p className="text-sm">⬇️ <b>Drop:</b> {d.ngo?.name}, {d.drop?.address}</p>

      {active && (
        <>
          <button className="btn-ghost mt-2 !py-1 text-sm" onClick={() => setShowMap(!showMap)}>{showMap ? 'Hide route' : 'Show route'}</button>
          {showMap && (
            <div className="mt-2">
              <MapView height={260} center={toLatLng(d.pickup)} route={{ origin: toLatLng(d.pickup), destination: toLatLng(d.drop) }} onRoute={setInfo} />
              {info && <p className="mt-1 text-sm font-bold">{info.distance}, about {info.duration}</p>}
            </div>
          )}
          <div className="mt-3 rounded-lg bg-wash p-3">
            <label className="label" htmlFor={`otp-${d._id}`}>
              {d.status === 'assigned' ? `Ask ${d.donor?.name} for the 4-digit pickup code` : `Ask ${d.ngo?.name} for the 4-digit delivery code`}
            </label>
            <div className="flex gap-2">
              <input id={`otp-${d._id}`} inputMode="numeric" maxLength={4} className="input !w-28 text-center text-xl tracking-widest" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
              <button className="btn-green" disabled={otp.length !== 4} onClick={() => verify(d.status === 'assigned' ? 'pickup' : 'delivery')}>
                {d.status === 'assigned' ? 'Confirm pickup' : 'Confirm delivery'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function VolunteerPanel() {
  const { user } = useSelector((s) => s.auth);
  const me = userCoords(user);
  const [tab, setTab] = useState('open');
  const [open, setOpen] = useState([]);
  const [mine, setMine] = useState([]);

  const load = async () => {
    try {
      const [o, m] = await Promise.all([api.get('/deliveries/open', { params: me }), api.get('/deliveries/mine')]);
      setOpen(o.data.deliveries); setMine(m.data.deliveries);
    } catch (e) { toast.error(errMsg(e)); }
  };
  useEffect(() => { load(); }, []);
  useEffect(() => subscribe('notification', load), []);

  const accept = async (id) => {
    try { await api.post(`/deliveries/${id}/accept`); toast.success('Yours! Head to the pickup.'); setTab('mine'); load(); }
    catch (e) { toast.error(errMsg(e)); load(); }
  };

  const activeCount = mine.filter((d) => ['assigned', 'picked_up'].includes(d.status)).length;

  return (
    <div>
      <h1 className="text-3xl">Deliveries</h1>
      <div className="mt-3 flex gap-2">
        <button className={tab === 'open' ? 'btn-green' : 'btn-ghost'} onClick={() => setTab('open')}>Open pickups ({open.length})</button>
        <button className={tab === 'mine' ? 'btn-green' : 'btn-ghost'} onClick={() => setTab('mine')}>My deliveries {activeCount > 0 && `(${activeCount} active)`}</button>
      </div>

      {tab === 'open' && (
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {open.length === 0 && <div className="card md:col-span-2">No pickups waiting. You will get an alert when an NGO reserves food near you.</div>}
          {open.map((d) => (
            <div key={d._id} className="card">
              <h3 className="text-lg">{d.listing?.title} <span className="text-sm font-normal">({d.reservation?.quantity} portions)</span></h3>
              <p className="text-sm">From {d.donor?.name} to {d.ngo?.name}</p>
              <p className="mt-1 text-sm">Run length: <b>{d.distanceKm} km</b>{d.fromYouKm != null && <> - pickup is <b>{d.fromYouKm} km</b> from you</>}</p>
              <p className="text-sm">Food stays fresh for <Countdown to={d.listing.expiresAt} compact /></p>
              <button className="btn-primary mt-3" onClick={() => accept(d._id)}>Accept this run</button>
            </div>
          ))}
        </div>
      )}

      {tab === 'mine' && (
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {mine.length === 0 && <div className="card md:col-span-2">You have not accepted any run yet.</div>}
          {mine.map((d) => <Job key={d._id} d={d} reload={load} />)}
        </div>
      )}
    </div>
  );
}
