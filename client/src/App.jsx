import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { loadMe } from './store/authSlice';
import { addNotification, fetchNotifications } from './store/notifSlice';
import { listingChanged } from './store/listingSlice';
import { connectSocket, disconnectSocket, subscribe } from './socket';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Browse from './pages/Browse';
import DonorPanel from './pages/DonorPanel';
import NgoPanel from './pages/NgoPanel';
import VolunteerPanel from './pages/VolunteerPanel';
import Admin from './pages/Admin';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';

export default function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((s) => s.auth);

  useEffect(() => { if (token) dispatch(loadMe()); }, []);

  // open the live connection once we know who the user is
  useEffect(() => {
    if (!user) return;
    connectSocket(token);
    dispatch(fetchNotifications());
    const offN = subscribe('notification', (n) => {
      dispatch(addNotification(n));
      toast(n.message, { icon: n.type === 'expiry' ? '⏰' : '🔔', duration: 5000 });
    });
    const offL = subscribe('listing:update', (l) => dispatch(listingChanged(l)));
    return () => { offN(); offL(); disconnectSocket(); };
  }, [user?._id]);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/browse" element={<ProtectedRoute roles={['ngo']}><Browse /></ProtectedRoute>} />          <Route path="/donor" element={<ProtectedRoute roles={['donor']}><DonorPanel /></ProtectedRoute>} />
          <Route path="/reservations" element={<ProtectedRoute roles={['ngo']}><NgoPanel /></ProtectedRoute>} />
          <Route path="/deliveries" element={<ProtectedRoute roles={['volunteer']}><VolunteerPanel /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><Admin /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="*" element={<p className="p-10 text-center">Page not found.</p>} />
        </Routes>
      </main>
      <footer className="mt-10 border-t-2 border-ink/20 py-6 text-center text-sm text-ink/60">
        AnnSetu - Please do not waste food. 🍚
      </footer>
    </>
  );
}
