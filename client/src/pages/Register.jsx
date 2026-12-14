import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { register } from '../store/authSlice';
import LocationField from '../components/LocationField';
import { roleHome, orgTypes } from '../lib';

const roles = [
  ['donor', '🍛', 'I have food to give', 'Restaurant, hostel, college, event'],
  ['ngo', '🏠', 'I run an NGO', 'Shelter, kitchen, community group'],
  ['volunteer', '🛵', 'I can deliver', 'Pick up and drop food'],
];

export default function Register() {
  const [f, setF] = useState({ role: 'donor', name: '', email: '', password: '', phone: '', address: '', orgName: '', orgType: 'restaurant' });
  const [loc, setLoc] = useState({ lat: 22.5726, lng: 88.3639 });
  const dispatch = useDispatch();
  const nav = useNavigate();
  const { user, loading, error } = useSelector((s) => s.auth);
  useEffect(() => { if (user) nav(roleHome[user.role]); }, [user]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => { e.preventDefault(); dispatch(register({ ...f, ...loc })); };

  return (
    <form onSubmit={submit} className="card mx-auto max-w-xl space-y-4">
      <h1 className="text-3xl">Join AnnSetu</h1>

      <fieldset>
        <legend className="label">I am joining as</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {roles.map(([r, icon, title, sub]) => (
            <button type="button" key={r} onClick={() => setF({ ...f, role: r })}
              className={`rounded-xl border-2 p-3 text-left ${f.role === r ? 'border-leaf bg-leaf-soft' : 'border-ink/20 bg-white'}`}>
              <span className="text-2xl">{icon}</span>
              <span className="block font-bold leading-tight">{title}</span>
              <span className="text-xs text-ink/60">{sub}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="n">Your name</label><input id="n" required className="input" value={f.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="p">Phone</label><input id="p" className="input" value={f.phone} onChange={set('phone')} /></div>
        <div><label className="label" htmlFor="e">Email</label><input id="e" type="email" required className="input" value={f.email} onChange={set('email')} /></div>
        <div><label className="label" htmlFor="pw">Password (6+ characters)</label><input id="pw" type="password" required minLength={6} className="input" value={f.password} onChange={set('password')} /></div>
      </div>

      {f.role !== 'volunteer' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="o">{f.role === 'ngo' ? 'NGO name' : 'Business or hostel name'}</label>
            <input id="o" required className="input" value={f.orgName} onChange={set('orgName')} />
          </div>
          {f.role === 'donor' && (
            <div>
              <label className="label" htmlFor="t">What kind of place?</label>
              <select id="t" className="input" value={f.orgType} onChange={set('orgType')}>
                {orgTypes.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          )}
        </div>
      )}

      <div><label className="label" htmlFor="a">Address</label><input id="a" className="input" value={f.address} onChange={set('address')} /></div>
      <LocationField value={loc} onChange={setLoc} />

      {error && <p className="font-bold text-chilli">{error}</p>}
      <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating...' : 'Create account'}</button>
      <p className="text-sm">Already have an account? <Link to="/login" className="font-bold underline">Log in</Link></p>
    </form>
  );
}
