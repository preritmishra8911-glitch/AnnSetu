import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { roleHome } from '../lib';

export default function ProtectedRoute({ roles, children }) {
  const { user, token, checked } = useSelector((s) => s.auth);
  if (token && !checked) return <p className="p-10 text-center">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={roleHome[user.role]} replace />;
  return children;
}
