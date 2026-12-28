import { useCallback, useEffect, useState } from 'react';
import { ArrowDownToLine, Clock3, ExternalLink, RefreshCw, ShoppingBag, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { mediaUrl } from '../api/client';
import WatermarkedImage from '../components/WatermarkedImage';
import { formatDate, formatMoney, timeRemaining } from '../utils/format';

export default function BuyerDashboard() {
  const [purchases, setPurchases] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());

  const loadDashboard = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [purchaseRes, commissionRes] = await Promise.all([api.get('/purchases/mine'), api.get('/commissions/mine')]);
      setPurchases(purchaseRes.data.purchases || []);
      setCommissions(commissionRes.data.commissions || []);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);

  return <div className="dashboard-page container-wide">
    <div className="dashboard-heading"><div><div className="eyebrow">Buyer space / Your collection</div><h1>Your art, <span className="text-gradient">all in one place.</span></h1><p>Keep track of your collected originals, timed downloads, and custom work.</p></div><div className="dashboard-heading-actions"><button className="button button-light" onClick={loadDashboard} disabled={loading}><RefreshCw size={15} /> Refresh</button><Link to="/marketplace" className="button button-dark">Explore art <ExternalLink size={15} /></Link></div></div>
    {error && <div className="alert alert-error" role="alert">{error}</div>}
    <div className="stats-grid buyer-stats"><div className="stat-card stat-card-dark"><span className="stat-icon"><ShoppingBag size={18} /></span><span className="stat-label">Collected assets</span><strong>{purchases.length}</strong><small>Your recorded demo purchases</small></div><div className="stat-card"><span className="stat-icon stat-icon-violet"><Clock3 size={18} /></span><span className="stat-label">Active download links</span><strong>{purchases.filter(p => new Date(p.tokenExpiresAt).getTime() > now && p.status === 'COMPLETED').length}</strong><small>Each download link expires after 24 hours</small></div><div className="stat-card"><span className="stat-icon stat-icon-peach"><Sparkles size={18} /></span><span className="stat-label">Custom commissions</span><strong>{commissions.length}</strong><small>Requests and commissioned work</small></div></div>

    <section className="panel dashboard-section"><div className="panel-heading"><div><div className="eyebrow">Your digital shelf</div><h2>My purchases <span className="heading-count">{purchases.length}</span></h2><p>Original download links are private and expire. Download and keep your files somewhere safe.</p></div></div>
      {loading ? <div className="state-panel"><div className="spinner" />Loading purchases…</div> : purchases.length === 0 ? <div className="empty-state empty-state-small"><div className="empty-icon"><ShoppingBag /></div><h3>Your collection starts here</h3><p>Browse the marketplace and purchase an original to see its protected download link here.</p><Link to="/marketplace" className="button button-dark">Browse marketplace <ExternalLink size={15} /></Link></div> : <div className="purchase-list">{purchases.map(p => {
        const expired = new Date(p.tokenExpiresAt).getTime() <= now;
        return <article className="purchase-row" key={p.id}><div className="purchase-thumb"><WatermarkedImage src={p.asset?.previewUrl} alt={`${p.asset?.title || 'Asset'} preview`} /></div><div className="purchase-main"><div className="purchase-main-top"><div><h3>{p.asset?.title || 'Asset unavailable'}</h3><p>{p.asset?.category || 'Digital asset'}{p.asset?.creator?.name ? ` · by ${p.asset.creator.name}` : ''}</p></div><span className="purchase-amount">{formatMoney(p.amount)}</span></div><div className="purchase-meta"><span>Purchased {formatDate(p.createdAt)}</span><span className={`download-expiry ${expired ? 'download-expiry-expired' : ''}`}><Clock3 size={14} /> {expired ? 'Link expired' : timeRemaining(p.tokenExpiresAt, now)}</span></div><div className="purchase-actions">{!expired && p.status === 'COMPLETED' ? <a className="button button-dark button-small" href={mediaUrl(p.downloadUrl)}><ArrowDownToLine size={15} /> Download original</a> : <button className="button button-light button-small" disabled><Clock3 size={15} /> Link expired</button>}<span className="muted-small">Expires {new Date(p.tokenExpiresAt).toLocaleString()}</span></div></div></article>;
      })}</div>}
    </section>

    <section className="panel dashboard-section"><div className="panel-heading"><div><div className="eyebrow">Made just for you</div><h2>My commissions <span className="heading-count">{commissions.length}</span></h2></div><Link to="/creators" className="text-link">Find a creator <ExternalLink size={15} /></Link></div>
      {loading ? <div className="state-panel compact-state"><div className="spinner" />Loading commissions…</div> : commissions.length === 0 ? <div className="empty-inline"><span className="empty-inline-icon"><Sparkles /></span><strong>No commission requests yet</strong><p>Found an artist you like? Send them a brief, budget, and deadline.</p><Link to="/creators" className="button button-light button-small">Explore creators <ExternalLink size={14} /></Link></div> : <div className="commission-list">{commissions.map(c => <article className="commission-item" key={c._id}><div className="commission-item-top"><span className={`status-chip status-${c.status.toLowerCase()}`}>{c.status}</span><span className="muted-small">Deadline {formatDate(c.deadline)}</span></div><h3>{c.creator?.name || 'Creator'} · {formatMoney(c.budget)}</h3><p>{c.details}</p><div className="commission-item-bottom"><span className="muted-small">Requested {formatDate(c.createdAt)}</span><span className="muted-small">{c.status === 'Delivered' ? 'Creator marked this delivered' : c.status === 'Accepted' ? 'The creator accepted your request' : 'Waiting for creator response'}</span></div></article>)}</div>}
    </section>
    <p className="dashboard-note"><Clock3 size={15} /> Download links expire after 24 hours. This frontend does not renew expired links automatically. Future version: add a reissue-token API after ownership verification.</p>
  </div>;
}
