import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowUpRight, UserRound, LogOut, LayoutDashboard } from 'lucide-react';
import Brand from './Brand';
import { useAuth } from '../context/AuthContext';

export default function SiteLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const dashboardPath = user?.role === 'CREATOR' ? '/creator/dashboard' : '/buyer/dashboard';
  const signOut = () => { logout(); setMenuOpen(false); navigate('/'); };
  const navItems = [
    { to: '/marketplace', label: 'Marketplace' },
    { to: '/creators', label: 'Creators' }
  ];

  return <div className="site-shell">
    <header className="site-header">
      <div className="nav-inner">
        <Brand />
        <nav className={`nav-links ${menuOpen ? 'nav-links-open' : ''}`}>
          {navItems.map(item => <NavLink key={item.to} to={item.to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>{item.label}</NavLink>)}
          {user && <NavLink to={dashboardPath} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}><LayoutDashboard size={15} /> Dashboard</NavLink>}
          {!user ? <>
            <Link to="/login" onClick={() => setMenuOpen(false)} className="nav-link">Log in</Link>
            <Link to="/register" onClick={() => setMenuOpen(false)} className="button button-dark button-small">Start creating <ArrowUpRight size={15} /></Link>
          </> : <div className="user-menu">
            <span className="user-avatar">{user.name?.slice(0, 1)?.toUpperCase() || <UserRound size={16} />}</span>
            <span className="user-label">{user.name}</span>
            <button onClick={signOut} className="icon-button" title="Log out" aria-label="Log out"><LogOut size={17} /></button>
          </div>}
        </nav>
        <button className="mobile-menu" onClick={() => setMenuOpen(v => !v)} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}>{menuOpen ? <X /> : <Menu />}</button>
      </div>
    </header>
    <main><Outlet /></main>
    <footer className="site-footer"><div className="footer-inner"><Brand /><span>Independent art. Clear rights. Secure delivery.</span><span>© {new Date().getFullYear()} Artify</span></div></footer>
  </div>;
}
