import { Navigate, Route, Routes } from 'react-router-dom';
import SiteLayout from './components/SiteLayout';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import MarketplacePage from './pages/MarketplacePage';
import CreatorsPage from './pages/CreatorsPage';
import CreatorDashboard from './pages/CreatorDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import { useAuth } from './context/AuthContext';

function DashboardRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'CREATOR' ? '/creator/dashboard' : '/buyer/dashboard'} replace />;
}

export default function App() {
  return <Routes><Route element={<SiteLayout />}>
    <Route index element={<HomePage />} />
    <Route path="marketplace" element={<MarketplacePage />} />
    <Route path="creators" element={<CreatorsPage />} />
    <Route path="login" element={<LoginPage />} />
    <Route path="register" element={<RegisterPage />} />
    <Route path="dashboard" element={<DashboardRedirect />} />
    <Route element={<ProtectedRoute roles={['CREATOR']} />}><Route path="creator/dashboard" element={<CreatorDashboard />} /></Route>
    <Route element={<ProtectedRoute roles={['BUYER']} />}><Route path="buyer/dashboard" element={<BuyerDashboard />} /></Route>
    <Route path="*" element={<div className="container-wide not-found"><span className="eyebrow">404 / Not found</span><h1>This page took a creative detour.</h1><p>Let's get you back to the good stuff.</p><a className="button button-dark" href="/">Back home</a></div>} />
  </Route></Routes>;
}
