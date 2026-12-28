import { useEffect, useState } from 'react';
import { ArrowUpRight, Brush, Send, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CreatorsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ details: '', budget: '', deadline: '' });
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api.get('/auth/creators').then(({ data }) => setCreators(data.creators || [])).catch(err => setError(err.message)).finally(() => setLoading(false));
  }, []);

  function startCommission(creator) {
    if (!user) { navigate('/login', { state: { from: '/creators' } }); return; }
    if (user.role !== 'BUYER') { setNotice('Custom commissions must be requested from a Buyer account.'); return; }
    setNotice(''); setForm({ details: '', budget: '', deadline: '' }); setSelected(creator);
  }

  async function submitCommission(e) {
    e.preventDefault(); if (!selected) return;
    setSending(true); setNotice('');
    try {
      await api.post('/commissions', { creator: selected._id, ...form, budget: Number(form.budget) });
      setSelected(null); setNotice(`Commission request sent to ${selected.name}. You can track it in My commissions.`);
    } catch (err) { setNotice(err.message); }
    finally { setSending(false); }
  }

  return <div className="page-content container-wide"><div className="page-hero creators-hero"><div><div className="eyebrow"><Brush size={14} /> People behind the pixels</div><h1>Meet your next <span className="text-gradient">collaborator.</span></h1><p>Commission custom work directly from independent creators and agree on the brief, budget, and deadline.</p></div><div className="creator-hero-mark">ART<br /><span>×</span><br />IST</div></div>
    {notice && <div className="alert alert-info" role="status">{notice}</div>}{error && <div className="alert alert-error" role="alert">{error}</div>}
    {loading ? <div className="state-panel"><div className="spinner" />Finding creators…</div> : creators.length === 0 ? <div className="empty-state"><div className="empty-icon"><Brush /></div><h3>Creators are just getting started</h3><p>Once artists register, their profiles will show up here.</p></div> : <div className="creator-grid">{creators.map((creator, i) => <article className="creator-card" key={creator._id}><div className={`creator-card-art creator-card-art-${i % 4}`}><span>{['✳', '◈', '✦', '✺'][i % 4]}</span><small>ARTIFY CREATOR</small></div><div className="creator-card-content"><div className="creator-name-line"><span className="creator-avatar">{creator.name?.slice(0, 1)?.toUpperCase()}</span><span className="creator-status-dot" /></div><h3>{creator.name}</h3><p>{creator.bio || 'Independent digital artist open to new ideas and collaborations.'}</p><div className="creator-card-bottom"><span>Digital creator</span><button onClick={() => startCommission(creator)} className="text-link">Request work <ArrowUpRight size={15} /></button></div></div></article>)}</div>}

    {selected && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="commission-title"><div className="modal-header"><div><div className="eyebrow">Custom commission</div><h2 id="commission-title">Work with {selected.name}</h2></div><button className="icon-button" onClick={() => setSelected(null)} aria-label="Close"><X /></button></div><form onSubmit={submitCommission} className="form-stack"><label className="field-label">What do you have in mind?<textarea required minLength={10} maxLength={5000} rows="5" value={form.details} onChange={e => setForm({ ...form, details: e.target.value })} placeholder="Describe the deliverable, style, references, dimensions, or file format…" /></label><div className="form-two-col"><label className="field-label">Budget (INR)<input type="number" min="0" step="0.01" required value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} placeholder="e.g. 5000" /></label><label className="field-label">Requested deadline<input type="date" required min={new Date().toISOString().slice(0, 10)} value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} /></label></div><div className="alert alert-info">This sends a commission request. Payment and contract signing are handled outside this demo.</div><button type="submit" disabled={sending} className="button button-dark button-full">{sending ? 'Sending request…' : 'Send commission request'} <Send size={16} /></button></form></section></div>}
  </div>;
}
