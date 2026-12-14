import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../api';
import Countdown from '../components/Countdown';
import { roleHome } from '../lib';

const steps = [
  { who: 'Restaurants, hostels, caterers', what: 'Post what is left: dish, portions, and how long it is safe to eat.' },
  { who: 'NGOs', what: 'See what is close to you and reserve only the portions you need. Others can take the rest.' },
  { who: 'Volunteers', what: 'Pick a run, collect with the donor\'s 4-digit code, hand over with the NGO\'s code.' },
];

export default function Home() {
  const { user } = useSelector((s) => s.auth);
  const [stats, setStats] = useState(null);
  const [soon] = useState(() => new Date(Date.now() + 2 * 3600 * 1000 + 14 * 60000));

  useEffect(() => { api.get('/analytics/public').then((r) => setStats(r.data)).catch(() => {}); }, []);

  return (
    <div>
      <section className="grid items-center gap-10 py-6 md:grid-cols-2">
        <div>
          <h1 className="text-4xl leading-tight sm:text-5xl">Cooked too much? Someone nearby is hungry.</h1>
          <p className="mt-4 max-w-md text-lg text-ink/80">
            AnnSetu links restaurants, hostel messes, colleges and event kitchens with NGOs and volunteers,
            so leftover food reaches a plate before it expires.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {user ? (
              <Link to={roleHome[user.role]} className="btn-primary text-lg">Go to my dashboard</Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary text-lg">I have extra food</Link>
                <Link to="/register" className="btn-green text-lg">I run an NGO</Link>
              </>
            )}
          </div>
          <p className="mt-3 text-sm text-ink/60">Want to help on a bike or scooter? <Link className="font-bold underline" to="/register">Sign up as a volunteer.</Link></p>
        </div>


       {/* photo: food waste message */}
<div className="relative mx-auto w-full max-w-md">
  <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-3 rounded-2xl bg-saffron/60" />
  <div className="card relative -rotate-2 overflow-hidden !p-2">
    <img
      src="/hero-food.jpg"
      alt="Hands sharing a plate of food"
      className="aspect-square w-full rounded-lg object-cover"
    />
    <p className="absolute bottom-5 left-5 right-5 rotate-1 rounded-md border-2 border-ink/80 bg-saffron px-3 py-1 text-center font-display text-lg font-bold">
      Don't waste food. Pass it on.
    </p>
  </div>
</div> 
       </section>

      {stats && stats.portionsDelivered > 0 && (
        <section className="my-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [stats.portionsDelivered, 'portions delivered'],
            [stats.ngos, 'NGOs on board'],
            [stats.volunteers, 'volunteers'],
            [stats.savedPercent + '%', 'of listed food saved'],
          ].map(([n, label]) => (
            <div key={label} className="card text-center">
              <p className="font-display text-3xl font-extrabold text-leaf-dark">{n}</p>
              <p className="text-sm">{label}</p>
            </div>
          ))}
        </section>
      )}

      <section className="my-10">
        <h2 className="text-3xl">How a plate travels</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={i} className="card">
              <p className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink/80 bg-leaf font-display text-lg text-white">{i + 1}</p>
              <h3 className="mt-2 text-xl">{s.who}</h3>
              <p className="mt-1">{s.what}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card my-10 bg-leaf-soft">
        <h2 className="text-2xl">Why codes?</h2>
        <p className="mt-1 max-w-2xl">
          The volunteer can only mark food as picked up after the donor shares a 4-digit code, and as delivered after the NGO shares another.
          So everyone can see where the food went.
        </p>
      </section>
    </div>
  );
}
