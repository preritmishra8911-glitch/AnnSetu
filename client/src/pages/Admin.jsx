import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api';

export default function Admin() {
  const [tab, setTab] = useState('orgs');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [logs, setLogs] = useState([]);

  const load = async () => {
    try {
      const [s, u, o, l] = await Promise.all([api.get('/admin/stats'), api.get('/admin/users'), api.get('/admin/organizations'), api.get('/admin/logs')]);
      setStats(s.data); setUsers(u.data.users); setOrgs(o.data.organizations); setLogs(l.data.logs);
    } catch (e) { toast.error(errMsg(e)); }
  };
  useEffect(() => { load(); }, []);

  const verify = async (id) => { await api.patch(`/admin/organizations/${id}/verify`); toast.success('Verified'); load(); };
  const toggle = async (id) => { await api.patch(`/admin/users/${id}/toggle`); load(); };

  const g = (o, k) => (o && o[k]) || 0;

  return (
    <div>
      <h1 className="text-3xl">Admin</h1>
      {stats && (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            [g(stats.users, 'donor'), 'donors'], [g(stats.users, 'ngo'), 'NGOs'], [g(stats.users, 'volunteer'), 'volunteers'],
            [g(stats.deliveries, 'delivered'), 'deliveries done'], [stats.pendingOrgs, 'orgs to verify'],
          ].map(([n, l]) => (
            <div key={l} className="card text-center"><p className="font-display text-3xl font-extrabold text-leaf-dark">{n}</p><p className="text-sm">{l}</p></div>
          ))}
        </div>
      )}

      <div className="mt-5 flex gap-2">
        {[['orgs', 'Organizations'], ['users', 'Users'], ['logs', 'Activity']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'btn-green' : 'btn-ghost'} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      <div className="card mt-4 overflow-x-auto">
        {tab === 'orgs' && (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b-2 border-ink/20"><th className="p-2">Name</th><th>Type</th><th>Owner</th><th>Status</th></tr></thead>
            <tbody>
              {orgs.map((o) => (
                <tr key={o._id} className="border-b border-ink/10">
                  <td className="p-2 font-bold">{o.name}</td><td>{o.type}</td><td>{o.owner?.name} <span className="text-ink/50">{o.owner?.email}</span></td>
                  <td>{o.verified ? '✔ Verified' : <button className="btn-primary !py-0.5 text-sm" onClick={() => verify(o._id)}>Verify</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === 'users' && (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b-2 border-ink/20"><th className="p-2">Name</th><th>Role</th><th>Email</th><th>Joined</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-b border-ink/10">
                  <td className="p-2 font-bold">{u.name}</td><td>{u.role}</td><td>{u.email}</td><td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td><button className={u.isActive ? 'btn-danger !py-0.5 text-sm' : 'btn-green !py-0.5 text-sm'} onClick={() => toggle(u._id)}>{u.isActive ? 'Deactivate' : 'Activate'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === 'logs' && (
          <ul className="space-y-1 text-sm">
            {logs.map((l) => (
              <li key={l._id}><span className="text-ink/50">{new Date(l.createdAt).toLocaleString()}</span> - {l.user?.name || 'system'} ({l.user?.role}): <b>{l.action.replace(/_/g, ' ')}</b></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
