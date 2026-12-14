import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../store/authSlice';
import { roleHome } from '../lib';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const dispatch = useDispatch();
  const nav = useNavigate();
  const { user, loading, error } = useSelector((s) => s.auth);

  useEffect(() => { if (user) nav(roleHome[user.role]); }, [user]);

  const submit = (e) => { e.preventDefault(); dispatch(login(form)); };

  return (
    <form onSubmit={submit} className="card mx-auto mt-8 max-w-sm space-y-3">
      <h1 className="text-3xl">Welcome back</h1>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="pw">Password</label>
        <input id="pw" type="password" required className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </div>
      {error && <p className="text-sm font-bold text-chilli">{error}</p>}
      <button className="btn-primary w-full" disabled={loading}>{loading ? 'Logging in...' : 'Log in'}</button>
      <p className="text-sm">New here? <Link to="/register" className="font-bold underline">Create an account</Link></p>
    </form>
  );
}
