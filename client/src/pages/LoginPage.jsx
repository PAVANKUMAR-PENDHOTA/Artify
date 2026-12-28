import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault(); setError('');
    try {
      const user = await login(form);
      const fallback = user.role === 'CREATOR' ? '/creator/dashboard' : '/buyer/dashboard';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) { setError(err.message); }
  }

  return <section className="auth-page"><div className="auth-visual"><div className="auth-visual-art"><div className="auth-sphere" /><div className="auth-ring" /><span className="auth-visual-star">✳</span></div><div className="auth-visual-copy"><div className="eyebrow eyebrow-light">Welcome back</div><h2>Come for the art.<br />Stay for the artists.</h2><p>One place for independent work, custom commissions, and secure delivery.</p></div></div>
    <div className="auth-panel"><div className="auth-panel-inner"><div className="auth-mobile-mark">ARTIFY / MEMBER ACCESS</div><div className="eyebrow"><LockKeyhole size={14} /> Member access</div><h1>Good to see you.</h1><p className="auth-intro">Log in to your Artify account to pick up where you left off.</p>
      {error && <div role="alert" className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit} className="form-stack"><label className="field-label">Email address<input type="email" name="email" autoComplete="email" required value={form.email} onChange={update} placeholder="you@example.com" /></label><label className="field-label">Password<div className="password-field"><input type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password" required value={form.password} onChange={update} placeholder="Enter your password" /><button type="button" className="password-toggle" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label><button disabled={loading} className="button button-dark button-full" type="submit">{loading ? 'Logging in…' : 'Log in'} <ArrowRight size={17} /></button></form>
      <p className="auth-switch">New to Artify? <Link to="/register">Create an account</Link></p><p className="auth-disclaimer">For this project demo, purchases are records only. No real payment is collected.</p>
    </div></div></section>;
}
