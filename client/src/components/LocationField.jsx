import toast from 'react-hot-toast';

// "Use my location" + manual lat/lng fallback
export default function LocationField({ value, onChange }) {
  const locate = () => {
    if (!navigator.geolocation) return toast.error('Your browser cannot share location');
    navigator.geolocation.getCurrentPosition(
      (p) => { onChange({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }); toast.success('Location set'); },
      () => toast.error('Location blocked. Type the coordinates instead.')
    );
  };
  return (
    <div>
      <span className="label">Location</span>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-ghost" onClick={locate}>📍 Use my location</button>
        <input className="input !w-32" type="number" step="any" aria-label="Latitude" value={value.lat}
          onChange={(e) => onChange({ ...value, lat: e.target.value })} />
        <input className="input !w-32" type="number" step="any" aria-label="Longitude" value={value.lng}
          onChange={(e) => onChange({ ...value, lng: e.target.value })} />
      </div>
      <p className="mt-1 text-xs text-ink/60">Latitude and longitude. Matching and distance depend on this.</p>
    </div>
  );
}
