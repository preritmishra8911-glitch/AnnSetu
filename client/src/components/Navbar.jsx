import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Logo from './Logo';
import { logout } from '../store/authSlice';
import { markAllRead } from '../store/notifSlice';
import { disconnectSocket } from '../socket';
import { roleHome } from '../lib';

const links = {
  donor: [['/donor', 'My food'],  ['/analytics', 'Impact']],
  ngo: [['/browse', 'Find food'], ['/reservations', 'My reservations'], ['/analytics', 'Impact']],
  volunteer: [['/deliveries', 'Deliveries'], ['/analytics', 'Impact']],
  admin: [['/admin', 'Admin'], ['/analytics', 'Impact']],
};

export default function Navbar() {
  const { user } = useSelector((s) => s.auth);
  const { items, unread } = useSelector((s) => s.notifications);
  const dispatch = useDispatch();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);


  const bell = () => {
    setOpen(!open);
    if (!open && unread) dispatch(markAllRead());
  };
  const out = () => { disconnectSocket(); dispatch(logout()); nav('/'); };

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink/80 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2">
        <Link to={user ? roleHome[user.role] : '/'}><Logo /></Link>

        {user && (
          <>
            <button className="ml-auto md:hidden btn-ghost !px-3" onClick={() => setMenu(!menu)} aria-label="Menu">☰</button>
            <nav className={`${menu ? 'flex' : 'hidden'} absolute left-0 top-full w-full flex-col gap-1 border-b-2 border-ink/80 bg-white p-3 md:static md:flex md:w-auto md:flex-row md:border-0 md:p-0 md:ml-4`}>
              {links[user.role].map(([to, label]) => (
                <NavLink key={to} to={to} onClick={() => setMenu(false)}
                  className={({ isActive }) => `rounded-lg px-3 py-1.5 font-bold ${isActive ? 'bg-leaf-soft text-leaf-dark' : 'hover:bg-wash'}`}>
                  {label}
                </NavLink>
              ))}
              <Link to="/profile" onClick={() => setMenu(false)} className="rounded-lg px-3 py-1.5 font-bold hover:bg-wash md:hidden">Profile</Link>
              <button onClick={out} className="rounded-lg px-3 py-1.5 text-left font-bold text-chilli md:hidden">Log out</button>
            </nav>

            <div className="relative ml-auto hidden items-center gap-2 md:flex">
              <button onClick={bell} className="btn-ghost relative !px-3" aria-label="Notifications">
                🔔
                {unread > 0 && <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-chilli px-1 text-xs font-bold text-white">{unread}</span>}
              </button>
              <Link to="/profile" className="btn-ghost">{user.name.split(' ')[0]}</Link>
              <button onClick={out} className="btn-ghost">Log out</button>

              {open && (
                <div className="card absolute right-0 top-12 max-h-96 w-80 overflow-auto !p-2">
                  {items.length === 0 && <p className="p-3 text-sm text-ink/60">Nothing yet. Alerts about food, pickups and expiry show up here.</p>}
                  {items.map((n) => (
                    <Link key={n._id} to={n.link || '#'} onClick={() => setOpen(false)} className="block rounded-lg p-2 text-sm hover:bg-wash">
                      <span className="font-bold">{n.type === 'expiry' ? '⏰' : n.type === 'new_food' ? '🍛' : n.type === 'delivered' ? '✅' : '🔔'} </span>
                      {n.message}
                      <span className="block text-xs text-ink/50">{new Date(n.createdAt).toLocaleString()}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {!user && (
          <div className="ml-auto flex gap-2">
            <Link to="/login" className="btn-ghost">Log in</Link>
            <Link to="/register" className="btn-primary">Join</Link>
          </div>
        )}
      </div>
    </header>
  );
}
