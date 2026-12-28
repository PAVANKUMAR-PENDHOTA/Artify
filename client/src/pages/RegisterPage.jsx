import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Brush, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'BUYER', bio: '' });
  const [error, setError] = useState('');
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  async function handleSubmit(e) {
    e.preventDefault(); setError('');
    try { const user = await register(form); navigate(user.role === 'CREATOR' ? '/creator/dashboard' : '/marketplace', { replace: true }); }
    catch (err) { setError(err.message); }
  }
  return <section className="auth-page register-page"><div className="auth-visual"><div className="auth-visual-art register-art"><div className="register-blob blob-one" /><div className="register-blob blob-two" /><div className="register-blob blob-three" /><span className="auth-visual-star">✦</span></div><div className="auth-visual-copy"><div className="eyebrow eyebrow-light">A little more creative freedom</div><h2>Good things happen<br />when art finds people.</h2><p>Collect work you love or share your own with people who get it.</p></div></div>
    <div className="auth-panel"><div className="auth-panel-inner"><div className="auth-mobile-mark">ARTIFY / JOIN THE COMMUNITY</div><div className="eyebrow">Join the community</div><h1>Make yourself at home.</h1><p className="auth-intro">Create your account in less than a minute.</p>
      {error && <div role="alert" className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit} className="form-stack"><label className="field-label">Full name<input name="name" autoComplete="name" required maxLength={80} value={form.name} onChange={update} placeholder="Your name" /></label><label className="field-label">Email address<input type="email" name="email" autoComplete="email" required value={form.email} onChange={update} placeholder="you@example.com" /></label><label className="field-label">Password<input type="password" name="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={update} placeholder="At least 8 characters" /></label><fieldset className="role-picker"><legend className="field-label">I want to…</legend><label className={`role-option ${form.role === 'BUYER' ? 'role-option-active' : ''}`}><input type="radio" name="role" value="BUYER" checked={form.role === 'BUYER'} onChange={update} /><ShoppingBag size={19} /><span><strong>Discover & collect</strong><small>Browse art and commission creators.</small></span></label><label className={`role-option ${form.role === 'CREATOR' ? 'role-option-active' : ''}`}><input type="radio" name="role" value="CREATOR" checked={form.role === 'CREATOR'} onChange={update} /><Brush size={19} /><span><strong>Share my work</strong><small>Upload assets and track earnings.</small></span></label></fieldset>{form.role === 'CREATOR' && <label className="field-label">Creator bio <span className="field-optional">Optional</span><textarea name="bio" rows="2" maxLength={1000} value={form.bio} onChange={update} placeholder="What do you create?" /></label>}<button className="button button-dark button-full" disabled={loading} type="submit">{loading ? 'Creating account…' : 'Create account'} <ArrowRight size={17} /></button></form>
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p><p className="auth-disclaimer">Password must contain at least 8 characters.</p>
    </div></div></section>;
}
