import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, CheckCircle2, FileImage, FileUp, Layers3, LoaderCircle, Plus, RefreshCw, Trash2, Wallet, X } from 'lucide-react';
import api from '../api/client';
import WatermarkedImage from '../components/WatermarkedImage';
import { formatDate, formatMoney } from '../utils/format';

const EMPTY_FORM = { title: '', description: '', price: '', category: '3D Model', royaltyPercent: '85' };
const ALLOWED_ASSET = '.glb,.fbx,.png,.jpg,.jpeg,.psd';
const CHUNK_BYTES = 5 * 1024 * 1024;

export default function CreatorDashboard() {
  const [assets, setAssets] = useState([]);
  const [earnings, setEarnings] = useState({ totalEarnings: 0, salesCount: 0, sales: [] });
  const [commissions, setCommissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [workingId, setWorkingId] = useState('');
  const [now, setNow] = useState(Date.now());
  const fileInput = useRef(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [assetRes, earningRes, commissionRes] = await Promise.all([
        api.get('/assets/mine'), api.get('/purchases/creator/earnings'), api.get('/commissions/mine')
      ]);
      setAssets(assetRes.data.assets || []);
      setEarnings({ totalEarnings: earningRes.data.totalEarnings || 0, salesCount: earningRes.data.salesCount || 0, sales: earningRes.data.sales || [] });
      setCommissions(commissionRes.data.commissions || []);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);

  async function uploadAsset(e) {
    e.preventDefault(); setNotice(''); setError('');
    if (!file) { setError('Choose an original asset file first.'); return; }
    const ext = `.${file.name.split('.').pop().toLowerCase()}`;
    if (!ALLOWED_ASSET.split(',').includes(ext)) { setError('Unsupported file type. Allowed: GLB, FBX, PNG, JPG, JPEG, PSD.'); return; }
    if (file.size > 100 * 1024 * 1024) { setError('The original file must be 100 MB or smaller.'); return; }
    if (file.size < 1) { setError('The selected file is empty.'); return; }
    setUploading(true); setProgress(0); setUploadStatus('Preparing upload…');
    let uploadId = '';
    try {
      const metadata = {
        title: form.title.trim(), description: form.description.trim(), price: Number(form.price), category: form.category,
        royaltyPercent: 85, originalName: file.name, fileSize: file.size
      };
      const { data: init } = await api.post('/assets/chunks/init', metadata);
      uploadId = init.uploadId;
      for (let index = 0; index < init.totalChunks; index += 1) {
        const start = index * init.chunkSize;
        const end = Math.min(file.size, start + init.chunkSize);
        const chunk = file.slice(start, end);
        const body = new FormData(); body.append('chunk', chunk, `${file.name}.part${index}`);
        setUploadStatus(`Uploading chunk ${index + 1} of ${init.totalChunks}…`);
        await api.post(`/assets/chunks/${uploadId}/${index}`, body, { timeout: 120000 });
        setProgress(Math.round(((index + 1) / init.totalChunks) * (previewFile ? 88 : 98)));
      }
      setUploadStatus('Assembling original file…');
      const { data: complete } = await api.post(`/assets/chunks/${uploadId}/complete`);
      const newAsset = complete.asset;
      let previewWarning = '';
      if (previewFile) {
        const body = new FormData(); body.append('preview', previewFile);
        setUploadStatus('Uploading preview image…');
        try { await api.post(`/assets/${newAsset._id}/preview`, body, { timeout: 120000 }); }
        catch (previewError) { previewWarning = `Asset uploaded successfully, but its preview failed: ${previewError.message}. Upload a preview from My assets.`; }
      }
      setProgress(100); setUploadStatus('Upload complete');
      setNotice(previewWarning || 'Your asset is published. It is now listed in the marketplace.');
      setForm(EMPTY_FORM); setFile(null); setPreviewFile(null); setFormOpen(false);
      if (fileInput.current) fileInput.current.value = '';
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Upload failed.');
      if (uploadId) api.delete(`/assets/chunks/${uploadId}`).catch(() => {});
    } finally { setUploading(false); }
  }

  async function uploadPreview(assetId, image) {
    setWorkingId(assetId); setError(''); setNotice('');
    try {
      const body = new FormData(); body.append('preview', image);
      await api.post(`/assets/${assetId}/preview`, body);
      setNotice('Preview updated. It will be watermarked in the marketplace.'); await loadDashboard();
    } catch (err) { setError(err.message); }
    finally { setWorkingId(''); }
  }

  async function removeAsset(asset) {
    if (!window.confirm(`Delete “${asset.title}”? This cannot be undone.`)) return;
    setWorkingId(asset._id); setError(''); setNotice('');
    try { await api.delete(`/assets/${asset._id}`); setNotice('Asset deleted.'); await loadDashboard(); }
    catch (err) { setError(err.message); }
    finally { setWorkingId(''); }
  }

  async function changeCommissionStatus(commission, status) {
    setWorkingId(commission._id); setError(''); setNotice('');
    try { await api.patch(`/commissions/${commission._id}/status`, { status }); setNotice(`Commission marked ${status.toLowerCase()}.`); await loadDashboard(); }
    catch (err) { setError(err.message); }
    finally { setWorkingId(''); }
  }

  const pendingCommissions = commissions.filter(c => c.status !== 'Delivered').length;
  return <div className="dashboard-page container-wide">
    <div className="dashboard-heading"><div><div className="eyebrow">Creator studio / Overview</div><h1>Your studio, <span className="text-gradient">your rules.</span></h1><p>Manage your original assets, commissions, and creator earnings.</p></div><div className="dashboard-heading-actions"><button className="button button-light" onClick={loadDashboard} disabled={loading}><RefreshCw size={15} /> Refresh</button><button className="button button-dark" onClick={() => setFormOpen(v => !v)}><Plus size={17} /> Upload asset</button></div></div>
    {error && <div className="alert alert-error" role="alert">{error}</div>}{notice && <div className="alert alert-info" role="status">{notice}</div>}
    <div className="stats-grid"><div className="stat-card stat-card-dark"><span className="stat-icon"><Wallet size={18} /></span><span className="stat-label">Total creator earnings</span><strong>{formatMoney(earnings.totalEarnings)}</strong><small>85% share of recorded demo sales</small></div><div className="stat-card"><span className="stat-icon stat-icon-violet"><Layers3 size={18} /></span><span className="stat-label">Published assets</span><strong>{assets.length}</strong><small>Original digital works</small></div><div className="stat-card"><span className="stat-icon stat-icon-peach"><ArrowUpRight size={18} /></span><span className="stat-label">Recorded sales</span><strong>{earnings.salesCount}</strong><small>Each sale has a timed download token</small></div><div className="stat-card"><span className="stat-icon stat-icon-green"><FileImage size={18} /></span><span className="stat-label">Active commissions</span><strong>{pendingCommissions}</strong><small>Pending or in progress</small></div></div>

    {formOpen && <section className="panel upload-panel"><div className="panel-heading"><div><div className="eyebrow">Publish a new work</div><h2>Put your next original out there.</h2><p>Original files stay private; buyers see only the preview image.</p></div><button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Close upload form"><X /></button></div>
      <form onSubmit={uploadAsset} className="upload-form"><div className="upload-form-fields"><label className="field-label">Asset title<input required maxLength={160} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Astral Explorer — Character Model" /></label><label className="field-label">Category<select required value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option>3D Model</option><option>Digital Painting</option></select></label><label className="field-label">Price (INR)<input type="number" min="0" step="0.01" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="500" /></label><label className="field-label">Creator share<input value="85%" readOnly aria-readonly="true" /><small className="field-help">Demo backend distributes 85% to creator and 15% to platform.</small></label><label className="field-label field-span-2">Description<textarea required minLength={5} maxLength={5000} rows="3" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the file, formats, intended use, and what makes it yours." /></label>
        <label className="file-drop"><input ref={fileInput} type="file" accept={ALLOWED_ASSET} onChange={e => setFile(e.target.files?.[0] || null)} required /><span className="file-drop-icon"><FileUp /></span><span><strong>{file ? file.name : 'Choose original asset'}</strong><small>{file ? `${(file.size / (1024 * 1024)).toFixed(2)} MiB` : 'GLB, FBX, PNG, JPG, JPEG, PSD · max 100 MB'}</small></span><span className="file-drop-action">Browse</span></label>
        <label className="file-drop preview-drop"><input type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" onChange={e => setPreviewFile(e.target.files?.[0] || null)} /><span className="file-drop-icon"><FileImage /></span><span><strong>{previewFile ? previewFile.name : 'Add preview image (recommended)'}</strong><small>{previewFile ? `${(previewFile.size / (1024 * 1024)).toFixed(2)} MiB` : 'PNG, JPG or WEBP · max 10 MB · displayed with watermark'}</small></span><span className="file-drop-action">Browse</span></label>
      </div><div className="upload-form-footer"><div className="upload-progress-copy">{uploadStatus && <span>{uploadStatus}</span>}{uploading && <strong>{progress}%</strong>}</div>{uploading && <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>}<div className="upload-footer-buttons"><span className="muted-small"><CheckCircle2 size={14} /> Originals are never public URLs</span><button type="submit" className="button button-dark" disabled={uploading}>{uploading ? <><LoaderCircle className="spin" size={16} /> Uploading…</> : <><ArrowDownToLine size={16} /> Upload and publish</>}</button></div></div></form>
    </section>}

    <div className="dashboard-columns"><section className="panel"><div className="panel-heading"><div><div className="eyebrow">Your catalogue</div><h2>My assets <span className="heading-count">{assets.length}</span></h2></div><button className="text-link" onClick={() => setFormOpen(true)}>Add new <Plus size={15} /></button></div>
      {loading ? <div className="state-panel compact-state"><div className="spinner" />Loading assets…</div> : assets.length === 0 ? <div className="empty-inline"><span className="empty-inline-icon"><FileImage /></span><strong>No assets published yet</strong><p>Upload your first work to start building your creator catalogue.</p><button className="button button-light button-small" onClick={() => setFormOpen(true)}>Upload first asset <Plus size={14} /></button></div> : <div className="my-assets-list">{assets.map(asset => <div className="my-asset-row" key={asset._id}><div className="my-asset-thumb"><WatermarkedImage src={asset.previewUrl} alt={`${asset.title} preview`} /></div><div className="my-asset-info"><strong>{asset.title}</strong><span>{asset.category} · {formatMoney(asset.price)}</span><small>Published {formatDate(asset.createdAt)}</small></div><div className="my-asset-actions"><label className="icon-button file-action" title="Upload or replace preview"><FileImage size={17} /><input type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" onChange={e => { const chosen = e.target.files?.[0]; if (chosen) uploadPreview(asset._id, chosen); e.target.value = ''; }} /></label><button className="icon-button danger-icon" title="Delete asset" aria-label={`Delete ${asset.title}`} disabled={workingId === asset._id} onClick={() => removeAsset(asset)}><Trash2 size={16} /></button></div></div>)}</div>}
    </section>

    <section className="panel"><div className="panel-heading"><div><div className="eyebrow">Custom work</div><h2>Commission requests <span className="heading-count">{commissions.length}</span></h2></div></div>
      {loading ? <div className="state-panel compact-state"><div className="spinner" />Loading requests…</div> : commissions.length === 0 ? <div className="empty-inline"><span className="empty-inline-icon"><FileImage /></span><strong>No requests yet</strong><p>Buyer requests will appear here so you can review and update their status.</p></div> : <div className="commission-list">{commissions.map(c => <article className="commission-item" key={c._id}><div className="commission-item-top"><span className={`status-chip status-${c.status.toLowerCase()}`}>{c.status}</span><span className="muted-small">Due {formatDate(c.deadline)}</span></div><h3>{c.buyer?.name || 'Buyer'} · {formatMoney(c.budget)}</h3><p>{c.details}</p><div className="commission-item-bottom"><span className="muted-small">Requested {formatDate(c.createdAt)}</span><div className="action-row">{c.status === 'Pending' && <button className="button button-light button-small" onClick={() => changeCommissionStatus(c, 'Accepted')} disabled={workingId === c._id}>Accept</button>}{c.status === 'Accepted' && <button className="button button-dark button-small" onClick={() => changeCommissionStatus(c, 'Delivered')} disabled={workingId === c._id}>Mark delivered</button>}</div></div></article>)}</div>}
    </section></div>

    <section className="panel sales-panel"><div className="panel-heading"><div><div className="eyebrow">Revenue activity</div><h2>Recent sales</h2></div><span className="muted-small">Demo transactions · refreshed {new Date(now).toLocaleTimeString()}</span></div>{earnings.sales.length === 0 ? <div className="empty-inline sales-empty"><strong>Your sales will appear here.</strong><p>When a buyer records a demo purchase, your 85% share appears in this table.</p></div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Asset</th><th>Date</th><th>Sale amount</th><th>Creator earnings</th><th>Platform fee</th></tr></thead><tbody>{earnings.sales.map(s => <tr key={s.purchaseId}><td><strong>{s.assetTitle}</strong></td><td>{formatDate(s.date)}</td><td>{formatMoney(s.amount)}</td><td className="money-positive">{formatMoney(s.creatorEarnings)}</td><td>{formatMoney(s.platformFee)}</td></tr>)}</tbody></table></div>}</section>
  </div>;
}
