import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api';
import { setUser } from '../store/authSlice';
import { userCoords } from '../lib';
import LocationField from '../components/LocationField';

export default function Profile() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', address: user.address || '' });
  const [loc, setLoc] = useState(userCoords(user));

  const save = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/me', { ...f, ...loc });
      dispatch(setUser(data.user));
      toast.success('Profile saved');
    } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <form onSubmit={save} className="card mx-auto max-w-lg space-y-3">
      <h1 className="text-3xl">My profile</h1>
      <p className="text-sm text-ink/70">{user.email} - {user.role}{user.organization && ` - ${user.organization.name}`}</p>
      <div><label className="label" htmlFor="n">Name</label><input id="n" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div><label className="label" htmlFor="p">Phone</label><input id="p" className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <div><label className="label" htmlFor="a">Address</label><input id="a" className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
      <LocationField value={loc} onChange={setLoc} />
      <button className="btn-primary">Save changes</button>
    </form>
  );
}
