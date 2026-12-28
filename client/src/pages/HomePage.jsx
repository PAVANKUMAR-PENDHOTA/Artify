import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck, Brush, LockKeyhole, ShieldCheck, Sparkles, UploadCloud } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const pieces = [
  { id: '01', title: 'Worlds worth wandering', tag: '3D model', cls: 'art-tile-lilac', mark: '◈' },
  { id: '02', title: 'Color outside the lines', tag: 'Digital painting', cls: 'art-tile-peach', mark: '✳' },
  { id: '03', title: 'Details make the difference', tag: 'Creator original', cls: 'art-tile-blue', mark: '✦' }
];

export default function HomePage() {
  const { user } = useAuth();
  return <>
    <section className="hero-section container-wide">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> A marketplace made for makers</div>
        <h1>Good art deserves<br />a <span className="text-gradient">better home.</span></h1>
        <p className="hero-subtitle">Discover independent digital artists, collect original work, and commission the next thing you imagined.</p>
        <div className="hero-actions"><Link to="/marketplace" className="button button-dark">Explore the marketplace <ArrowUpRight size={17} /></Link><Link to={user?.role === 'CREATOR' ? '/creator/dashboard' : '/register'} className="button button-light">{user?.role === 'CREATOR' ? 'Creator dashboard' : 'Become a creator'}</Link></div>
        <div className="hero-social-proof"><div className="avatar-stack"><span>✿</span><span>◈</span><span>✦</span><span>+</span></div><div><strong>Made by independent artists</strong><small>Original work. Direct creator support.</small></div></div>
      </div>
      <div className="hero-art" aria-label="Abstract digital art preview">
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        <div className="hero-art-card hero-art-card-back"><span className="art-card-label">FORM / 001</span><div className="sculpture-shape shape-back" /></div>
        <div className="hero-art-card hero-art-card-front"><span className="art-card-label">STUDY IN SHAPES</span><div className="sculpture-shape shape-front" /><span className="art-card-footer">Digital sculpture · 2026</span></div>
        <div className="floating-note"><span className="floating-note-icon"><ShieldCheck size={16} /></span><div><strong>Creator-first</strong><small>Protected originals</small></div></div>
        <div className="hero-sparkle sparkle-a">✳</div><div className="hero-sparkle sparkle-b">✦</div>
      </div>
    </section>

    <section className="trust-strip"><div className="container-wide trust-inner"><span><ShieldCheck size={17} /> Protected original files</span><span><Brush size={17} /> Watermarked previews</span><span><BadgeCheck size={17} /> Clear creator royalties</span><span><LockKeyhole size={17} /> Time-limited downloads</span></div></section>

    <section className="section container-wide"><div className="section-heading"><div><div className="eyebrow">The collection</div><h2>Explore made-by-human creativity.</h2><p>From render-ready 3D models to one-of-a-kind digital paintings.</p></div><Link to="/marketplace" className="text-link">View marketplace <ArrowRight size={16} /></Link></div>
      <div className="art-grid">{pieces.map((piece, index) => <Link to="/marketplace" className={`art-tile ${piece.cls}`} key={piece.id}><div className="art-tile-top"><span>{piece.tag}</span><span>{piece.id}</span></div><div className={`tile-graphic tile-graphic-${index + 1}`}><span>{piece.mark}</span></div><div className="art-tile-bottom"><h3>{piece.title}</h3><span className="circle-arrow"><ArrowUpRight size={17} /></span></div></Link>)}</div>
    </section>

    <section className="creator-cta"><div className="container-wide cta-inner"><div className="cta-icon"><Sparkles size={25} /></div><div><div className="eyebrow eyebrow-light">Your next chapter</div><h2>Your work. Your terms. Your audience.</h2><p>Put your digital work in front of people who value it, then deliver originals through a protected download flow.</p></div><Link to={user?.role === 'CREATOR' ? '/creator/dashboard' : '/register'} className="button button-white">{user?.role === 'CREATOR' ? 'Open dashboard' : 'Open your creator shop'} <ArrowUpRight size={17} /></Link></div></section>
  </>;
}
