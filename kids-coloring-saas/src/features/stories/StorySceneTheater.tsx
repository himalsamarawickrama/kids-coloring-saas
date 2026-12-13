import React, { useEffect, useRef, useState } from 'react';
import type { StoryChapter } from './types';

interface StorySceneTheaterProps {
  chapter: StoryChapter;
  storySlug: string;
  isPlaying: boolean;
  activeWordIndex: number;
  currentWord?: string;
}

interface Sparkle {
  id: number;
  x: number;
  y: number;
  emoji: string;
}

export const StorySceneTheater: React.FC<StorySceneTheaterProps> = ({
  chapter,
  storySlug,
  isPlaying,
  activeWordIndex,
  currentWord,
}) => {
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [ambienceOn, setAmbienceOn] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const isSpaceStory = storySlug.includes('luna') || storySlug.includes('starlight');
  const ch = chapter.chapterNumber;

  // Soft magical harp/chime ambience via Web Audio API while reading
  useEffect(() => {
    if (!isPlaying || !ambienceOn) return;

    let intervalId: number;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current || new AudioCtx();
      audioCtxRef.current = ctx;

      const notes = isSpaceStory ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 493.88, 587.33, 783.99];
      let step = 0;

      const playChime = () => {
        if (ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[step % notes.length], ctx.currentTime);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.45);
        step++;
      };

      playChime();
      intervalId = window.setInterval(playChime, 1800);
    } catch {}

    return () => {
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [isPlaying, ambienceOn, isSpaceStory]);

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ x: nx * 10, y: ny * 8 });
  };

  const triggerMagicTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const icons = isSpaceStory ? ['🌟', '✨', '🪐', '💫', '🚀'] : ['🦋', '🌸', '✨', '🌈', '💖'];
    const emoji = icons[Math.floor(Math.random() * icons.length)];
    const id = Date.now() + Math.random();

    setSparkles((prev) => [...prev.slice(-10), { id, x, y, emoji }]);
    setTimeout(() => {
      setSparkles((prev) => prev.filter((s) => s.id !== id));
    }, 1000);
  };

  return (
    <div
      onMouseMove={handlePointerMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      onClick={triggerMagicTap}
      className="group relative aspect-[4/3] min-h-[280px] lg:min-h-[340px] w-full cursor-pointer select-none overflow-hidden rounded-3xl border-4 border-amber-300/90 bg-slate-900 shadow-2xl transition-transform duration-300"
    >
      <style>{`
        @keyframes cinematicZoom {
          0%, 100% { transform: scale(1.02) translate(0px, 0px); }
          50% { transform: scale(1.08) translate(-4px, -3px); }
        }
        @keyframes breathe3D {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-5px) scale(1.025); }
        }
        @keyframes speakBounce {
          0%, 100% { transform: translateY(0px) rotate(0deg) scale(1); }
          30% { transform: translateY(-7px) rotate(-2deg) scale(1.04); }
          70% { transform: translateY(-4px) rotate(2deg) scale(1.03); }
        }
        @keyframes dustFloat {
          0% { transform: translateY(0px) translateX(0px); opacity: 0.2; }
          50% { opacity: 0.95; }
          100% { transform: translateY(-28px) translateX(12px); opacity: 0.15; }
        }
        @keyframes butterflyGlide {
          0%, 100% { transform: translate(0px, 0px) rotate(-8deg) scale(1); }
          50% { transform: translate(16px, -14px) rotate(10deg) scale(1.1); }
        }
        @keyframes equalizer {
          0%, 100% { height: 4px; }
          50% { height: 16px; }
        }
        @keyframes popSparkle {
          0% { opacity: 1; transform: translate(-50%, -50%) scale(0.4) rotate(0deg); }
          100% { opacity: 0; transform: translate(-50%, -155%) scale(1.75) rotate(25deg); }
        }
      `}</style>

      {/* Top Glass Controls Bar */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between">
        <span className="flex items-center gap-1.5 rounded-full bg-slate-950/65 px-3 py-1 text-[11px] font-extrabold text-white backdrop-blur-md border border-white/15">
          <span className={`h-2 w-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
          {isPlaying ? 'LIVE STORY SCENE' : '3D INTERACTIVE SCENE'}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setAmbienceOn((v) => !v);
          }}
          title="Toggle magical background music"
          className="rounded-full bg-slate-950/65 px-2.5 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-md border border-white/15 hover:bg-slate-900 cursor-pointer"
        >
          {ambienceOn ? '🎵 Music On' : '🔇 Music Off'}
        </button>
      </div>

      {/* Real MP4 Video if configured, else Rich 3D Multi-Layer Animated World */}
      {chapter.videoUrl ? (
        <video
          src={chapter.videoUrl}
          autoPlay
          loop
          muted
          playsInline
          style={{
            animation: isPlaying ? 'cinematicZoom 12s ease-in-out infinite' : 'none',
          }}
          className="h-full w-full object-cover"
        />
      ) : isSpaceStory ? (
        /* PIXAR-STYLE 3D COSMIC EXPRESS SCENE */
        <svg viewBox="0 0 480 330" className="h-full w-full">
          <defs>
            <radialGradient id="nebulaGlow" cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="45%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#090d16" />
            </radialGradient>
            <linearGradient id="auroraRibbon" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.1" />
              <stop offset="35%" stopColor="#34d399" stopOpacity="0.75" />
              <stop offset="70%" stopColor="#c084fc" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#f472b6" stopOpacity="0.1" />
            </linearGradient>
            <radialGradient id="planetGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#78350f" />
            </radialGradient>
            <linearGradient id="rocketMetallic" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
            <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width="480" height="330" fill="url(#nebulaGlow)" />

          {/* Far Parallax Layer: Stars & Glowing Moon */}
          <g style={{ transform: `translate(${-tilt.x * 0.5}px, ${-tilt.y * 0.5}px)` }}>
            {[
              [42, 46, 2.5], [115, 32, 1.8], [190, 58, 2.2], [295, 28, 3],
              [365, 65, 2], [435, 44, 2.8], [75, 135, 2], [415, 145, 2.4],
              [155, 110, 1.6], [330, 115, 2.1],
            ].map(([cx, cy, r], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill="#fef9c3"
                filter="url(#softGlow)"
                style={{
                  animation: `dustFloat ${2.5 + (i % 4) * 0.7}s ease-in-out infinite`,
                  animationDelay: `${i * 0.2}s`,
                }}
              />
            ))}

            {/* 3D Shaded Planet */}
            <circle cx="395" cy="72" r="32" fill="url(#planetGrad)" filter="url(#softGlow)" />
            <ellipse
              cx="395"
              cy="75"
              rx="52"
              ry="10"
              fill="none"
              stroke="#fde68a"
              strokeWidth="3.5"
              opacity="0.75"
              transform="rotate(-16 395 75)"
            />
          </g>

          {/* Northern Lights Volumetric Ribbon */}
          {(ch >= 2 || isPlaying) && (
            <path
              d="M -30 95 Q 130 30, 260 95 T 510 75 L 510 145 Q 340 165, 220 120 T -30 145 Z"
              fill="url(#auroraRibbon)"
              filter="url(#softGlow)"
              style={{ animation: 'breathe3D 4.5s ease-in-out infinite' }}
            />
          )}

          {/* Mid Parallax Layer: 3D Starlight Express Train/Rocket */}
          <g
            style={{
              transform: `translate(${tilt.x}px, ${tilt.y}px)`,
              transformOrigin: '240px 185px',
              animation: isPlaying
                ? 'speakBounce 1.15s ease-in-out infinite'
                : 'breathe3D 3.2s ease-in-out infinite',
            }}
          >
            {/* Thruster Glow */}
            <ellipse
              cx="105"
              cy="185"
              rx={isPlaying ? '48' : '32'}
              ry="16"
              fill="#fb923c"
              opacity="0.75"
              filter="url(#softGlow)"
            />
            <polygon
              points={isPlaying && activeWordIndex % 2 === 0 ? '125,198 62,185 125,172' : '125,195 82,185 125,175'}
              fill="#fef08a"
            />

            {/* Main Fuselage with 3D Shading */}
            <rect x="120" y="152" width="185" height="64" rx="32" fill="url(#rocketMetallic)" stroke="#6366f1" strokeWidth="3" />
            <path d="M 135 162 H 285" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
            {/* Nose Cone */}
            <path d="M 295 152 Q 345 184 295 216 Z" fill="#f43f5e" />
            {/* Tail Fins */}
            <polygon points="130,154 105,126 162,154" fill="#6366f1" />
            <polygon points="130,214 105,242 162,214" fill="#4f46e5" />

            {/* Illuminated Cabin Windows */}
            <circle cx="182" cy="184" r="19" fill="#0ea5e9" stroke="#312e81" strokeWidth="3.5" />
            <circle cx="242" cy="184" r="19" fill="#0ea5e9" stroke="#312e81" strokeWidth="3.5" />
            <text x="231" y="192" fontSize="22">👧</text>
            <text x="171" y="192" fontSize="21">🐱</text>
          </g>

          {/* Foreground Depth Clouds */}
          <g style={{ transform: `translate(${tilt.x * 1.4}px, ${tilt.y * 0.8}px)` }}>
            <ellipse cx="105" cy="315" rx="145" ry="44" fill="#312e81" opacity="0.85" />
            <ellipse cx="345" cy="318" rx="185" ry="48" fill="#4338ca" opacity="0.9" />
            <ellipse cx="220" cy="326" rx="170" ry="38" fill="#6366f1" opacity="0.7" />
          </g>
        </svg>
      ) : (
        /* PIXAR-STYLE 3D RAINBOW FOREST & BARNABY SCENE */
        <svg viewBox="0 0 480 330" className="h-full w-full">
          <defs>
            <linearGradient id="goldenSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#fef3c7" />
            </linearGradient>
            <radialGradient id="sunSphere" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#ea580c" />
            </radialGradient>
            <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
            <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="100%" stopColor="#16a34a" />
            </linearGradient>
            <radialGradient id="kittenFur" cx="40%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fed7aa" />
              <stop offset="60%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#c2410c" />
            </radialGradient>
            <filter id="warmGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width="480" height="330" fill="url(#goldenSky)" />

          {/* Volumetric Sunbeams */}
          <polygon points="75,65 240,330 140,330" fill="#fef08a" opacity="0.22" />
          <polygon points="75,65 390,330 290,330" fill="#fef08a" opacity="0.16" />

          {/* Far Parallax Layer: Sun, Rainbow & Fluffy Clouds */}
          <g style={{ transform: `translate(${-tilt.x * 0.5}px, ${-tilt.y * 0.5}px)` }}>
            {(ch >= 3 || isPlaying) && (
              <g opacity={ch >= 3 ? 0.92 : 0.48} filter="url(#warmGlow)">
                <path d="M 35 265 A 205 180 0 0 1 445 265" fill="none" stroke="#f43f5e" strokeWidth="11" />
                <path d="M 46 265 A 194 169 0 0 1 434 265" fill="none" stroke="#f59e0b" strokeWidth="11" />
                <path d="M 57 265 A 183 158 0 0 1 423 265" fill="none" stroke="#10b981" strokeWidth="11" />
                <path d="M 68 265 A 172 147 0 0 1 412 265" fill="none" stroke="#3b82f6" strokeWidth="11" />
              </g>
            )}

            <circle cx="76" cy="68" r="34" fill="url(#sunSphere)" filter="url(#warmGlow)" />

            {/* Soft 3D Clouds */}
            <g style={{ animation: 'breathe3D 5s ease-in-out infinite' }}>
              <ellipse cx="355" cy="64" rx="44" ry="20" fill="#ffffff" opacity="0.95" />
              <ellipse cx="388" cy="70" rx="34" ry="16" fill="#f8fafc" opacity="0.95" />
              <ellipse cx="326" cy="72" rx="28" ry="14" fill="#f1f5f9" opacity="0.95" />
            </g>
          </g>

          {/* Midground Hills */}
          <g style={{ transform: `translate(${tilt.x * 0.4}px, ${tilt.y * 0.3}px)` }}>
            <ellipse cx="135" cy="300" rx="220" ry="82" fill="url(#hillBack)" />
            <ellipse cx="365" cy="305" rx="215" ry="88" fill="url(#hillFront)" />
          </g>

          {/* Floating Golden Pollen / Magic Fireflies */}
          {[
            [110, 140], [160, 105], [320, 125], [375, 165], [240, 95],
          ].map(([dx, dy], idx) => (
            <circle
              key={idx}
              cx={dx}
              cy={dy}
              r="3.2"
              fill="#fef08a"
              filter="url(#warmGlow)"
              style={{
                animation: `dustFloat ${2.8 + idx * 0.4}s ease-in-out infinite`,
                animationDelay: `${idx * 0.3}s`,
              }}
            />
          ))}

          {/* Main Character: 3D Shaded Barnaby the Kitten */}
          <g
            style={{
              transform: `translate(${tilt.x}px, ${tilt.y}px)`,
              transformOrigin: '240px 220px',
              animation: isPlaying
                ? 'speakBounce 0.8s ease-in-out infinite'
                : 'breathe3D 3s ease-in-out infinite',
            }}
          >
            {/* Ground Contact Shadow */}
            <ellipse cx="240" cy="278" rx="52" ry="11" fill="#14532d" opacity="0.35" />

            {/* Swishing Tail */}
            <path
              d="M 275 248 Q 315 225 302 195"
              fill="none"
              stroke="#ea580c"
              strokeWidth="11"
              strokeLinecap="round"
            />

            {/* 3D Body */}
            <ellipse cx="240" cy="242" rx="44" ry="38" fill="url(#kittenFur)" />
            <ellipse cx="240" cy="246" rx="26" ry="24" fill="#ffedd5" opacity="0.85" />

            {/* Ears with Inner Pink */}
            <polygon points="198,176 212,135 232,165" fill="url(#kittenFur)" />
            <polygon points="205,171 213,144 226,164" fill="#fda4af" />
            <polygon points="282,176 268,135 248,165" fill="url(#kittenFur)" />
            <polygon points="275,171 267,144 254,164" fill="#fda4af" />

            {/* 3D Head */}
            <circle cx="240" cy="190" r="42" fill="url(#kittenFur)" />

            {/* Expressive Pixar Eyes with Catchlights */}
            <ellipse cx="224" cy="185" rx="6.5" ry="7.5" fill="#0f172a" />
            <circle cx="222" cy="182" r="2.3" fill="#ffffff" />
            <ellipse cx="256" cy="185" rx="6.5" ry="7.5" fill="#0f172a" />
            <circle cx="254" cy="182" r="2.3" fill="#ffffff" />

            {/* Rosy Cheeks */}
            <ellipse cx="212" cy="197" rx="6.5" ry="3.5" fill="#fb7185" opacity="0.55" />
            <ellipse cx="268" cy="197" rx="6.5" ry="3.5" fill="#fb7185" opacity="0.55" />

            {/* Whiskers */}
            <line x1="184" y1="192" x2="206" y2="195" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="184" y1="201" x2="206" y2="200" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="274" y1="195" x2="296" y2="192" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="274" y1="200" x2="296" y2="201" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />

            {/* Nose & Lip-Synced Mouth */}
            <polygon points="235,195 245,195 240,201" fill="#f43f5e" />
            {isPlaying && activeWordIndex % 2 === 0 ? (
              <ellipse cx="240" cy="210" rx="7.5" ry="6" fill="#be123c" />
            ) : (
              <path d="M 230 207 Q 240 215 250 207" fill="none" stroke="#7c2d12" strokeWidth="3" strokeLinecap="round" />
            )}
          </g>

          {/* Animated Butterflies */}
          {(ch >= 2 || isPlaying) && (
            <>
              <text x="125" y="150" fontSize="28" style={{ animation: 'butterflyGlide 2.4s ease-in-out infinite' }}>
                🦋
              </text>
              <text
                x="325"
                y="135"
                fontSize="26"
                style={{ animation: 'butterflyGlide 2.9s ease-in-out infinite', animationDelay: '0.6s' }}
              >
                🦋
              </text>
            </>
          )}
        </svg>
      )}

      {/* Interactive Touch Sparkles */}
      {sparkles.map((s) => (
        <span
          key={s.id}
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            animation: 'popSparkle 1s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
          className="pointer-events-none absolute z-30 text-3xl drop-shadow-md"
        >
          {s.emoji}
        </span>
      ))}

      {/* Bottom Cinematic Subtitle + Live Audio Equalizer Bar */}
      <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent px-3.5 pt-6 pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isPlaying ? (
              <div className="flex items-end gap-0.5 h-4 px-1">
                {[0, 1, 2, 3].map((bar) => (
                  <span
                    key={bar}
                    style={{
                      animation: `equalizer ${0.45 + bar * 0.12}s ease-in-out infinite`,
                      animationDelay: `${bar * 0.1}s`,
                    }}
                    className="w-1 rounded-full bg-amber-400"
                  />
                ))}
              </div>
            ) : (
              <span className="text-sm">✨</span>
            )}
            <span className="text-xs font-extrabold text-white drop-shadow-xs">
              {isPlaying && currentWord
                ? `"${currentWord.replace(/[^a-zA-Z0-9'-]/g, '')}"`
                : 'Move cursor or tap picture for 3D magic!'}
            </span>
          </div>

          <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950 shadow-xs">
            Scene {chapter.chapterNumber}
          </span>
        </div>
      </div>
    </div>
  );
};