import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, Legend, CartesianGrid, BarChart, Bar } from 'recharts';
import api from '../api';

export default function Analytics() {
  const { user } = useSelector((s) => s.auth);
  const [sum, setSum] = useState(null);
  const [trend, setTrend] = useState([]);
  const [pred, setPred] = useState(null);

  useEffect(() => {
    api.get('/analytics/summary').then((r) => setSum(r.data));
    api.get('/analytics/trend?days=14').then((r) => setTrend(r.data.trend));
    api.get('/analytics/prediction').then((r) => setPred(r.data));
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl">{user.role === 'donor' ? 'Your impact' : 'Impact so far'}</h1>
        <p className="text-ink/70">{user.role === 'donor' ? 'Numbers for your own listings.' : 'Numbers across the whole platform.'}</p>
      </div>

      {sum && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            [sum.portionsListed, 'portions listed'],
            [sum.portionsDelivered, 'portions delivered'],
            [sum.portionsWasted, 'portions expired unused'],
            [sum.savedPercent + '%', 'of handled food was saved'],
          ].map(([n, l]) => (
            <div key={l} className="card text-center"><p className="font-display text-3xl font-extrabold text-leaf-dark">{n}</p><p className="text-sm">{l}</p></div>
          ))}
        </div>
      )}

      <section className="card">
        <h2 className="text-xl">Last 14 days</h2>
        <p className="mb-2 text-sm text-ink/70">Portions posted compared with portions that reached an NGO.</p>
        <div className="h-72">
          <ResponsiveContainer>
            <AreaChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a332e22" />
              <XAxis dataKey="date" fontSize={12} /><YAxis fontSize={12} allowDecimals={false} />
              <Tooltip /><Legend />
              <Area type="monotone" dataKey="listed" name="Posted" stroke="#d98a0b" fill="#f5a52455" strokeWidth={2} />
              <Area type="monotone" dataKey="delivered" name="Delivered" stroke="#1f7a4d" fill="#1f7a4d55" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card">
        <h2 className="text-xl">Expected surplus, next 7 days</h2>
        {pred && pred.basedOnListings < 5 ? (
          <p className="mt-1 text-sm text-ink/70">Not enough history yet ({pred.basedOnListings} listings). The forecast appears after a few weeks of data.</p>
        ) : (
          <>
            <p className="mb-2 text-sm text-ink/70">
              Average of the same weekday over the past 8 weeks, with recent weeks counting more.
              {pred?.busiest && <> Expect the most surplus on <b>{pred.busiest}</b>.</>}
            </p>
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={pred?.forecast || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a332e22" />
                  <XAxis dataKey="day" fontSize={12} /><YAxis fontSize={12} allowDecimals={false} />
                  <Tooltip /><Bar dataKey="predicted" name="Predicted portions" fill="#1f7a4d" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
