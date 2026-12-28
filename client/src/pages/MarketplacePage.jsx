import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Filter, Search, ShoppingBag, Sparkles } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import WatermarkedImage from '../components/WatermarkedImage';
import { formatMoney } from '../utils/format';

export default function MarketplacePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [assets, setAssets] = useState([]);
  const [category, setCategory] = useState('All work');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workingId, setWorkingId] = useState('');
  const [notice, setNotice] = useState('');

  async function loadAssets() {
    setLoading(true); setError('');
    try { const { data } = await api.get('/assets', { params: category === 'All work' ? {} : { category } }); setAssets(data.assets || []); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadAssets(); }, [category]);

  async function buy(asset) {
    if (!user) { navigate('/login', { state: { from: '/marketplace' } }); return; }
    if (user.role !== 'BUYER') { setNotice('Purchases are available to Buyer accounts.'); return; }
    setWorkingId(asset._id); setNotice('');
    try {
      const { data } = await api.post(`/purchases/${asset._id}`);
      setNotice(`Demo purchase recorded. Your download link expires ${new Date(data.purchase.tokenExpiresAt).toLocaleString()}.`);
    } catch (err) { setNotice(err.message); }
    finally { setWorkingId(''); }
  }

  const filtered = assets.filter(a => `${a.title} ${a.description} ${a.creator?.name || ''}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="page-content container-wide">
    <div className="page-hero compact-page-hero"><div><div className="eyebrow"><Sparkles size={14} /> Independent by design</div><h1>Find your next <span className="text-gradient">favorite.</span></h1><p>Original 3D assets and digital paintings from creators with a point of view.</p></div><div className="page-hero-art"><span>✳</span><i>◈</i><b>✦</b></div></div>
    <div className="market-controls"><div className="search-box"><Search size={18} /><input aria-label="Search art" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search artworks, creators…" /></div><div className="filter-row"><Filter size={16} /><div className="filter-pills">{['All work', '3D Model', 'Digital Painting'].map(item => <button key={item} onClick={() => setCategory(item)} className={`filter-pill ${category === item ? 'filter-pill-active' : ''}`}>{item}</button>)}</div></div></div>
    {notice && <div className="alert alert-info" role="status">{notice}</div>}
    {error && <div className="alert alert-error" role="alert">{error} <button className="inline-link" onClick={loadAssets}>Try again</button></div>}
    {loading ? <div className="state-panel"><div className="spinner" />Loading the collection…</div> : filtered.length === 0 ? <div className="empty-state"><div className="empty-icon"><Search /></div><h3>No art found yet</h3><p>{assets.length ? 'Try a different search or category.' : 'The marketplace is ready for its first upload. Creator originals will appear here.'}</p>{!assets.length && user?.role === 'CREATOR' && <Link className="button button-dark" to="/creator/dashboard">Upload your first asset <ArrowUpRight size={16} /></Link>}</div> : <div className="market-grid">{filtered.map(asset => {
      const isOwn = user?.role === 'CREATOR' && String(asset.creator?._id || asset.creator) === String(user.id || user._id);
      return <article className="asset-card" key={asset._id}><div className="asset-preview-wrap"><WatermarkedImage src={asset.previewUrl} alt={`${asset.title} preview`} className="asset-preview" /><span className="asset-category">{asset.category}</span><span className="asset-preview-label">PREVIEW</span></div><div className="asset-card-body"><div className="asset-title-row"><h3>{asset.title}</h3><span className="asset-price">{formatMoney(asset.price)}</span></div><p className="asset-description">{asset.description}</p><div className="asset-creator-row"><span className="mini-avatar">{(asset.creator?.name || 'A').slice(0, 1).toUpperCase()}</span><span>by <strong>{asset.creator?.name || 'Independent creator'}</strong></span></div><div className="asset-card-footer"><span className="protected-note"><span className="protected-dot" /> Original protected</span>{isOwn ? <span className="muted-small">Your work</span> : <button className="button button-dark button-small" onClick={() => buy(asset)} disabled={workingId === asset._id}>{workingId === asset._id ? 'Working…' : <><ShoppingBag size={14} /> Buy asset</>}</button>}</div></div></article>;
    })}</div>}
    <div className="market-footnote"><span>🔒</span><p>Previews are watermarked in your browser. Original files are only available through a valid purchase download link.</p></div>
  </div>;
}
