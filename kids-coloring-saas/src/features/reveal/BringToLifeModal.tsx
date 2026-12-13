import React, { useEffect, useRef, useState } from 'react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { Download, Sparkles, X } from 'lucide-react';
import { useAppStore } from '../../context/AppContext';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

interface BringToLifeModalProps {
  coloredSvgElement: SVGSVGElement | null;
  pageTitle: string;
  onClose: () => void;
}

function playRevealChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.75);
    });
  } catch {
    // Ignore if browser blocks audio before interaction
  }
}

export const BringToLifeModal: React.FC<BringToLifeModalProps> = ({
  coloredSvgElement,
  pageTitle,
  onClose,
}) => {
  const { user, loginWithGoogle } = useAppStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !coloredSvgElement) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    playRevealChime();

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(coloredSvgElement);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgObjectUrl = URL.createObjectURL(svgBlob);

    const artImg = new Image();
    let animFrameId = 0;
    let recorder: MediaRecorder | null = null;
    const chunks: BlobPart[] = [];

    artImg.onload = () => {
      try {
        const stream = canvas.captureStream(30);
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm';
        recorder = new MediaRecorder(stream, { mimeType });
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = () => {
          const clipBlob = new Blob(chunks, { type: 'video/webm' });
          setVideoUrl(URL.createObjectURL(clipBlob));
          setIsRecording(false);
        };
        recorder.start();
      } catch {
        setIsRecording(false);
      }

      const start = performance.now();
      const DURATION_MS = 6000;

      const render = (now: number) => {
        const elapsed = now - start;
        const t = elapsed / 1000;
        const w = canvas.width;
        const h = canvas.height;

        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#bae6fd');
        sky.addColorStop(0.65, '#fef9c3');
        sky.addColorStop(1, '#bbf7d0');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(w * 0.8 + Math.sin(t) * 14, h * 0.16, 68, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.ellipse(w * 0.3 + Math.cos(t * 0.8) * 18, h * 0.86, 460, 210, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.ellipse(w * 0.75 - Math.cos(t * 0.8) * 22, h * 0.9, 480, 220, 0, 0, Math.PI * 2);
        ctx.fill();

        const entrance = Math.min(1, elapsed / 700);
        const bounceY = Math.sin(t * 4) * 14;
        const breatheScale = (0.85 + 0.15 * entrance) * (1 + Math.sin(t * 3) * 0.025);

        ctx.save();
        ctx.translate(w / 2, h * 0.52 + bounceY);
        ctx.scale(breatheScale, breatheScale);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.roundRect(-270, -270, 540, 540, 48);
        ctx.fill();

        ctx.drawImage(artImg, -245, -245, 490, 490);
        ctx.restore();

        for (let i = 0; i < 10; i++) {
          const sx = ((i * 97 + t * 45) % (w - 80)) + 40;
          const sy = h * 0.22 + Math.sin(t * 2.5 + i) * 180;
          const r = 6 + Math.sin(t * 5 + i) * 3;
          ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#f472b6';
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(2, r), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pageTitle, w / 2, 95);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.roundRect(w / 2 - 170, h - 92, 340, 52, 26);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px system-ui, sans-serif';
        ctx.fillText('✨ colorjoy.studio', w / 2, h - 58);

        if (elapsed < DURATION_MS) {
          animFrameId = requestAnimationFrame(render);
        } else if (recorder && recorder.state === 'recording') {
          recorder.stop();
        }
      };

      animFrameId = requestAnimationFrame(render);
    };

    artImg.src = svgObjectUrl;

    return () => {
      cancelAnimationFrame(animFrameId);
      if (recorder && recorder.state === 'recording') recorder.stop();
      URL.revokeObjectURL(svgObjectUrl);
    };
  }, [coloredSvgElement, pageTitle]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-[2rem] bg-white p-5 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reveal"
          className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
        >
          <X className="h-6 w-6" />
        </button>

        <div className="flex items-center gap-2 text-purple-600">
          <Sparkles className="h-5 w-5" />
          <span className="text-xs font-black uppercase tracking-wider">Brought to Life!</span>
        </div>

        <div className="mt-3 overflow-hidden rounded-3xl border-4 border-amber-200 bg-sky-100 shadow-inner">
          <canvas
            ref={canvasRef}
            width={720}
            height={1280}
            className="mx-auto max-h-[52vh] w-auto object-contain"
          />
        </div>

        <div className="mt-4">
          {videoUrl ? (
            <a
              href={videoUrl}
              download={`${pageTitle.toLowerCase().replace(/\s+/g, '-')}-colorjoy.webm`}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-black text-white shadow-md transition hover:bg-emerald-600"
            >
              <Download className="h-5 w-5" />
              Save Video Clip to Share
            </a>
          ) : (
            <div className="flex h-14 w-full items-center justify-center rounded-2xl bg-slate-100 text-xs font-extrabold text-slate-600">
              {isRecording ? 'Creating your 6-second video clip...' : 'Animation ready!'}
            </div>
          )}
        </div>

        {!user && GOOGLE_CLIENT_ID && (
          <div className="mt-4 rounded-2xl bg-purple-50 p-4 text-center">
            <p className="text-xs font-extrabold text-slate-800">
              Save this artwork to your Fridge Gallery?
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Grown-ups: sign in with Google in 1 tap (free).
            </p>
            {authError && <p className="mt-1 text-xs font-bold text-rose-600">{authError}</p>}
            <div className="mt-3 flex justify-center">
              <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                <GoogleLogin
                  onSuccess={async (cred) => {
                    if (!cred.credential) return;
                    try {
                      await loginWithGoogle(cred.credential);
                    } catch (e: unknown) {
                      setAuthError(e instanceof Error ? e.message : 'Sign-in failed');
                    }
                  }}
                  onError={() => setAuthError('Google sign-in popup failed')}
                  shape="pill"
                  size="medium"
                />
              </GoogleOAuthProvider>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
