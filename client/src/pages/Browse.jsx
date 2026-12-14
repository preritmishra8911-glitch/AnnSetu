import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchListings } from '../store/listingSlice';
import { subscribe } from '../socket';
import { userCoords } from '../lib';
import ListingCard from '../components/ListingCard';
import MapView from '../components/MapView';
import ReserveModal from '../components/ReserveModal';

export default function Browse() {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const { items, loading } = useSelector((s) => s.listings);
  const me = userCoords(user);
  const [radius, setRadius] = useState(15);
  const [foodType, setFoodType] = useState('');
  const [q, setQ] = useState('');
  const [view, setView] = useState('list');
  const [reserving, setReserving] = useState(null);
  const [picked, setPicked] = useState(null);

  const load = () => dispatch(fetchListings({ lat: me.lat, lng: me.lng, radius, foodType, q }));
  useEffect(() => { load(); }, [radius, foodType]);
  useEffect(() => subscribe('listing:new', load), [radius, foodType, q]); // someone just posted food

  const markers = items.map((l) => ({ id: l._id, title: l.title, position: { lat: l.location.coordinates[1], lng: l.location.coordinates[0] } }));
  const pickedListing = items.find((l) => l._id === picked);

  return (
    <div>
      <h1 className="text-3xl">Food near you</h1>
      <p className="text-ink/70">Closest first, but food that is about to expire moves up the list.</p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="s">Search</label>
          <input id="s" className="input" placeholder="biryani, bread..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
        </div>
        <div>
          <label className="label" htmlFor="r">Within</label>
          <select id="r" className="input" value={radius} onChange={(e) => setRadius(e.target.value)}>
            {[3, 5, 10, 15, 30].map((r) => <option key={r} value={r}>{r} km</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ft">Type</label>
          <select id="ft" className="input" value={foodType} onChange={(e) => setFoodType(e.target.value)}>
            <option value="">Veg and non-veg</option><option value="veg">Veg only</option><option value="nonveg">Non-veg only</option>
          </select>
        </div>
        <button className="btn-ghost" onClick={load}>Search</button>
        <div className="ml-auto flex gap-1">
          <button className={view === 'list' ? 'btn-green' : 'btn-ghost'} onClick={() => setView('list')}>List</button>
          <button className={view === 'map' ? 'btn-green' : 'btn-ghost'} onClick={() => setView('map')}>Map</button>
        </div>
      </div>

      {view === 'map' && (
        <div className="mt-4 space-y-3">
          <MapView center={me} markers={markers} onMarkerClick={(m) => setPicked(m.id)} />
          {pickedListing && (
            <ListingCard l={pickedListing}>
              {user.role === 'ngo' && <button className="btn-primary" onClick={() => setReserving(pickedListing)}>Reserve portions</button>}
            </ListingCard>
          )}
        </div>
      )}

      {view === 'list' && (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading && items.length === 0 && <p>Looking for food...</p>}
          {!loading && items.length === 0 && (
            <div className="card sm:col-span-2 lg:col-span-3">
              <p className="font-bold">No food within {radius} km right now.</p>
              <p className="text-sm">Try a bigger distance. You get an alert the moment a donor nearby posts something.</p>
            </div>
          )}
          {items.map((l, i) => (
            <ListingCard key={l._id} l={l} best={i === 0 && l.matchScore != null && items.length > 1}>
              {user.role === 'ngo' && <button className="btn-primary" onClick={() => setReserving(l)}>Reserve portions</button>}
            </ListingCard>
          ))}
        </div>
      )}

      {reserving && <ReserveModal listing={reserving} onClose={() => setReserving(null)} onDone={() => { setReserving(null); load(); }} />}
    </div>
  );
}
