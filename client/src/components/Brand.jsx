import { Link } from 'react-router-dom';
import { Palette } from 'lucide-react';

export default function Brand({ dark = false }) {
  return <Link to="/" className={`brand ${dark ? 'brand-dark' : ''}`} aria-label="Artify home"><span className="brand-icon"><Palette size={19} strokeWidth={2.4} /></span><span>artify<span className="brand-period">.</span></span></Link>;
}
