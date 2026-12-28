import { useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { drawWatermark } from '../utils/watermark';
import { mediaUrl } from '../api/client';

export default function WatermarkedImage({ src, alt = 'Artify preview', className = '', objectFit = 'cover' }) {
  const canvasRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!src || !canvasRef.current) return undefined;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try { drawWatermark(canvasRef.current, image); }
      catch { setFailed(true); }
    };
    image.onerror = () => setFailed(true);
    image.src = mediaUrl(src);
    return () => { image.onload = null; image.onerror = null; };
  }, [src]);

  if (!src || failed) {
    return <div className={`preview-empty ${className}`} aria-label={alt}><ImageOff size={30} /><span>Preview unavailable</span></div>;
  }
  return <canvas ref={canvasRef} role="img" aria-label={`${alt}, watermarked preview`} className={`watermark-canvas ${className}`} style={{ objectFit }} />;
}
