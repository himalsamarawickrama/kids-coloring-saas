import React, { useEffect, useRef, useState } from 'react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { Download, RotateCcw, Share2, Sparkles, X } from 'lucide-react';
import { useAppStore } from '../../context/AppContext';
import { getChildProfile } from '../personalization/childProfile';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

interface BringToLifeModalProps {
  coloredSvgElement: SVGSVGElement | null;
  pageTitle: string;
  onClose: () => void;
}

function playRevealChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.13);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.13);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + idx * 0.13 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.13 + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.13);
      osc.stop(ctx.currentTime + idx * 0.13 + 0.85);
    });
  } catch {
    // Ignore if audio context is blocked
  }
}

function speakCelebration(childName: string, pageTitle: string) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const text =
      childName && childName !== 'Little Artist'
        ? `Wow ${childName}! Your ${pageTitle} came to life!`
        : `Ta-da! Your ${pageTitle} came to life!`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95;
    utter.pitch = 1.18;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore if TTS unavailable
  }
}

function buildLineArtSvgUrl(svgEl: SVGSVGElement): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll('path, circle, rect, ellipse, polygon').forEach((node) => {
    const fill = node.getAttribute('fill');
    if (fill && fill !== 'none' && fill !== '#000' && fill !== '#000000' && fill !== '#111827') {
      node.setAttribute('fill', '#ffffff');
    }
  });
  const str = new XMLSerializer().serializeToString(clone);
  return URL.createObjectURL(new Blob([str], { type: 'image/svg+xml;charset=utf-8' }));
}

export const BringToLifeModal: React.FC<BringToLifeModalProps> = ({
  coloredSvgElement,
  pageTitle,
  onClose,
}) => {
  const { user, loginWithGoogle } = useAppStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(true);
  const [replaySeed, setReplaySeed] = useState(0);
  const [authError, setAuthError] = useState<string | null>(null);
  const [parentCheckPassed, setParentCheckPassed] = useState(false);
  const [parentAnswer, setParentAnswer] = useState('');
  const [parentCheckError, setParentCheckError] = useState<string | null>(null);

  const childName = getChildProfile().nickname;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !coloredSvgElement) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setVideoUrl(null);
    setVideoBlob(null);
    setIsRecording(true);
    playRevealChime();
    speakCelebration(childName, pageTitle);

    const serializer = new XMLSerializer();
    const coloredSvgStr = serializer.serializeToString(coloredSvgElement);
    const coloredUrl = URL.createObjectURL(
      new Blob([coloredSvgStr], { type: 'image/svg+xml;charset=utf-8' })
    );
    const lineArtUrl = buildLineArtSvgUrl(coloredSvgElement);

    const coloredImg = new Image();
    const lineImg = new Image();
    let loadedCount = 0;
    let animFrameId = 0;
    let recorder: MediaRecorder | null = null;
    const chunks: BlobPart[] = [];

    const onBothLoaded = () => {
      loadedCount += 1;
      if (loadedCount < 2) return;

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
          const blob = new Blob(chunks, { type: 'video/webm' });
          setVideoBlob(blob);
          setVideoUrl(URL.createObjectURL(blob));
          setIsRecording(false);
        };
        recorder.start();
      } catch {
        setIsRecording(false);
      }

      const start = performance.now();
      const DURATION_MS = 6500;

      const render = (now: number) => {
        const elapsed = now - start;
        const t = elapsed / 1000;
        const w = canvas.width;
        const h = canvas.height;

        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#7dd3fc');
        sky.addColorStop(0.55, '#fef08a');
        sky.addColorStop(1, '#86efac');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.translate(w * 0.82, h * 0.15);
        ctx.rotate(t * 0.35);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
        for (let r = 0; r < 8; r++) {
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-10, -140, 20, 280);
        }
        ctx.restore();

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(w * 0.82, h * 0.15, 58, 0, Math.PI * 2);
        ctx.fill();

        const drawCloud = (cx: number, cy: number, scale: number) => {
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.beginPath();
          ctx.arc(cx, cy, 38 * scale, 0, Math.PI * 2);
          ctx.arc(cx + 32 * scale, cy - 10 * scale, 46 * scale, 0, Math.PI * 2);
          ctx.arc(cx + 70 * scale, cy, 36 * scale, 0, Math.PI * 2);
          ctx.fill();
        };
        drawCloud(((t * 38) % (w + 200)) - 100, h * 0.22, 1.0);
        drawCloud(((t * 24 + 340) % (w + 200)) - 100, h * 0.31, 0.78);

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.ellipse(w * 0.28 + Math.cos(t * 0.9) * 24, h * 0.86, 480, 220, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(w * 0.76 - Math.cos(t * 0.9) * 28, h * 0.91, 510, 235, 0, 0, Math.PI * 2);
        ctx.fill();

        const hopPhase = Math.max(0, Math.sin(t * 5.2));
        const jumpY = elapsed > 1600 ? -hopPhase * 52 : 0;
        const shadowScale = 1 - hopPhase * 0.25;
        ctx.fillStyle = 'rgba(20, 83, 45, 0.22)';
        ctx.beginPath();
        ctx.ellipse(w / 2, h * 0.74, 155 * shadowScale, 26 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        const artSize = 520;
        const artX = -artSize / 2;
        const artY = -artSize / 2;
        const tilt = elapsed > 1600 ? Math.sin(t * 4.5) * 0.08 : 0;
        const squashX = elapsed > 1600 ? 1 + Math.cos(t * 10.4) * 0.045 : 1;
        const squashY = elapsed > 1600 ? 1 - Math.cos(t * 10.4) * 0.045 : 1;

        ctx.save();
        ctx.translate(w / 2, h * 0.54 + jumpY);
        ctx.rotate(tilt);
        ctx.scale(squashX, squashY);

        ctx.drawImage(lineImg, artX, artY, artSize, artSize);

        const wipeProgress = Math.min(1, elapsed / 1600);
        const revealHeight = artSize * wipeProgress;
        ctx.save();
        ctx.beginPath();
        ctx.rect(artX, artY + artSize - revealHeight, artSize, revealHeight);
        ctx.clip();
        ctx.drawImage(coloredImg, artX, artY, artSize, artSize);
        ctx.restore();

        if (wipeProgress < 1) {
          const beamY = artY + artSize - revealHeight;
          const beamGrad = ctx.createLinearGradient(artX, 0, artX + artSize, 0);
          beamGrad.addColorStop(0, '#f43f5e');
          beamGrad.addColorStop(0.5, '#facc15');
          beamGrad.addColorStop(1, '#38bdf8');
          ctx.fillStyle = beamGrad;
          ctx.fillRect(artX, beamY - 6, artSize, 12);
        }

        ctx.restore();

        for (let i = 0; i < 8; i++) {
          const angle = t * 1.6 + (i * Math.PI) / 4;
          const bx = w / 2 + Math.cos(angle) * (230 + (i % 3) * 35);
          const by = h * 0.48 + Math.sin(angle * 1.4) * 165;
          ctx.font = '34px system-ui, sans-serif';
          ctx.fillText(i % 2 === 0 ? '🦋' : '💖', bx, by);
        }

        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.roundRect(w / 2 - 250, 48, 500, 96, 32);
        ctx.fill();

        ctx.fillStyle = '#7e22ce';
        ctx.font = '900 24px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          childName && childName !== 'Little Artist'
            ? `✨ STARRING ${childName.toUpperCase()} ✨`
            : '✨ MAGIC ART REVEAL ✨',
          w / 2,
          88
        );

        ctx.fillStyle = '#0f172a';
        ctx.font = '800 30px system-ui, sans-serif';
        ctx.fillText(pageTitle, w / 2, 126);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.beginPath();
        ctx.roundRect(w / 2 - 190, h - 88, 380, 50, 25);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px system-ui, sans-serif';
        ctx.fillText('🎨 Made on colorjoy.studio', w / 2, h - 55);

        if (elapsed < DURATION_MS) {
          animFrameId = requestAnimationFrame(render);
        } else if (recorder && recorder.state === 'recording') {
          recorder.stop();
        }
      };

      animFrameId = requestAnimationFrame(render);
    };

    coloredImg.onload = onBothLoaded;
    lineImg.onload = onBothLoaded;
    coloredImg.src = coloredUrl;
    lineImg.src = lineArtUrl;

    return () => {
      cancelAnimationFrame(animFrameId);
      if (recorder && recorder.state === 'recording') recorder.stop();
      URL.revokeObjectURL(coloredUrl);
      URL.revokeObjectURL(lineArtUrl);
    };
  }, [coloredSvgElement, pageTitle, childName, replaySeed]);

  const handleNativeShare = async () => {
    if (!videoBlob || !navigator.share) return;
    try {
      const file = new File([videoBlob], `${pageTitle.toLowerCase().replace(/\s+/g, '-')}-colorjoy.webm`, {
        type: 'video/webm',
      });
      await navigator.share({
        title: `${childName}'s ${pageTitle} came to life!`,
        text: `Look at what ${childName} colored on colorjoy.studio!`,
        files: [file],
      });
    } catch {
      // User cancelled share
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-[2rem] bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-purple-600">
            <Sparkles className="h-5 w-5" />
            <span className="text-xs font-black uppercase tracking-wider">
              {childName !== 'Little Artist' ? `Starring ${childName}!` : 'Brought to Life!'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReplaySeed((s) => s + 1)}
              aria-label="Replay animation"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-800 hover:bg-amber-200"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reveal"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        <div className="mt-3 overflow-hidden rounded-3xl border-4 border-amber-200 bg-sky-100 shadow-inner">
          <canvas
            ref={canvasRef}
            width={720}
            height={1280}
            className="mx-auto max-h-[50vh] w-auto object-contain"
          />
        </div>

        <div className="mt-4 flex gap-2">
          {videoUrl ? (
            <>
              <a
                href={videoUrl}
                download={`${pageTitle.toLowerCase().replace(/\s+/g, '-')}-colorjoy.webm`}
                className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-black text-white shadow-md transition hover:bg-emerald-600"
              >
                <Download className="h-5 w-5" />
                Save Clip
              </a>
              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-purple-600 px-5 text-sm font-black text-white shadow-md transition hover:bg-purple-700"
                >
                  <Share2 className="h-5 w-5" />
                  Share
                </button>
              )}
            </>
          ) : (
            <div className="flex h-14 w-full items-center justify-center rounded-2xl bg-slate-100 text-xs font-extrabold text-slate-600">
              {isRecording ? 'Filming your Before → After magic movie...' : 'Movie ready!'}
            </div>
          )}
        </div>

        {!user && GOOGLE_CLIENT_ID && !parentCheckPassed && (
          <div className="mt-4 rounded-2xl bg-purple-50 p-4 text-center">
            <p className="text-sm font-extrabold text-slate-800">Grown-up check</p>
            <label htmlFor="reveal-parent-answer" className="mt-2 block text-sm font-bold text-slate-700">
              8 + 4 = ?
            </label>
            <input
              id="reveal-parent-answer"
              type="number"
              inputMode="numeric"
              value={parentAnswer}
              onChange={(event) => {
                setParentAnswer(event.target.value);
                setParentCheckError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  if (parentAnswer.trim() === '12') setParentCheckPassed(true);
                  else setParentCheckError('Please ask a grown-up to answer the question.');
                }
              }}
              className="mt-2 h-12 w-full rounded-xl border border-purple-200 bg-white px-3 text-center text-base font-bold outline-none focus:border-purple-500"
            />
            {parentCheckError && (
              <p className="mt-2 text-xs font-bold text-rose-600">{parentCheckError}</p>
            )}
            <button
              type="button"
              onClick={() => {
                if (parentAnswer.trim() === '12') setParentCheckPassed(true);
                else setParentCheckError('Please ask a grown-up to answer the question.');
              }}
              className="mt-3 h-12 w-full rounded-xl bg-purple-600 text-sm font-extrabold text-white hover:bg-purple-700"
            >
              Continue to Parent Sign-In
            </button>
          </div>
        )}

        {!user && GOOGLE_CLIENT_ID && parentCheckPassed && (
          <div className="mt-4 rounded-2xl bg-purple-50 p-4 text-center">
            <p className="text-xs font-extrabold text-slate-800">
              Save {childName !== 'Little Artist' ? `${childName}'s` : 'this'} artwork to your Fridge Gallery?
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Grown-ups: sign in with Google to save artwork to your Fridge Gallery.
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
