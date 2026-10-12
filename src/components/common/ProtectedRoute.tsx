import { Navigate } from 'react-router-dom';
export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return localStorage.getItem('user') ? children : <Navigate to="/login" replace />;
}
