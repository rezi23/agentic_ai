import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  User,
} from 'lucide-react';
import { AuthUser, useAuth } from '../context/AuthContext';

interface AuthGatePageProps {
  onSuccess: (user: AuthUser) => void;
  onBackToLanding: () => void;
  intentLabel?: string;
}

/**
 * Procedural HTML5 Canvas rendering Three Classical Architectural Pillars
 * in authentic monochrome ASCII / Halftone Dot-Matrix style (matching Brutalism Ui.jpg).
 */
const DotMatrixPillarsCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 4x4 Bayer ordered dithering matrix normalized 0..1
    const bayer4x4 = [
      [0 / 16, 8 / 16, 2 / 16, 10 / 16],
      [12 / 16, 4 / 16, 14 / 16, 6 / 16],
      [3 / 16, 11 / 16, 1 / 16, 9 / 16],
      [15 / 16, 7 / 16, 13 / 16, 5 / 16],
    ];

    // Pseudo-random deterministic hash for organic stone stippling
    const hash2d = (x: number, y: number): number => {
      const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      return h - Math.floor(h);
    };

    const renderScene = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(480, Math.floor(rect.height));

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Clear background to match inner frame obsidian (#101114)
      ctx.fillStyle = '#101114';
      ctx.fillRect(0, 0, width, height);

      // Grid cell size for crisp dot-matrix look (3.2px spacing)
      const cell = 3.2;
      const cols = Math.floor(width / cell);
      const rows = Math.floor(height / cell);

      // Three classical pillars matching Brutalism Ui.jpg composition:
      // Left tall pillar, Center medium recessed pillar, Right tall foreground pillar
      const pillars = [
        {
          cx: 0.22, // 22% from left of right-panel
          topY: 0.0,
          bottomY: 0.985,
          shaftHalfW: 0.058,
          capitalHeight: 0.145,
          baseHeight: 0.085,
          flutes: 7,
          brightness: 0.92,
        },
        {
          cx: 0.52, // Center pillar (starts slightly lower, recessed)
          topY: 0.125,
          bottomY: 0.985,
          shaftHalfW: 0.052,
          capitalHeight: 0.135,
          baseHeight: 0.08,
          flutes: 6,
          brightness: 0.84,
        },
        {
          cx: 0.81, // Right foreground tall pillar
          topY: 0.0,
          bottomY: 0.985,
          shaftHalfW: 0.068,
          capitalHeight: 0.155,
          baseHeight: 0.09,
          flutes: 8,
          brightness: 1.0,
        },
      ];

      for (let gy = 0; gy < rows; gy++) {
        const ny = gy / rows; // 0..1 vertical

        for (let gx = 0; gx < cols; gx++) {
          const nx = gx / cols; // 0..1 horizontal
          let intensity = 0;

          for (let pIdx = 0; pIdx < pillars.length; pIdx++) {
            const p = pillars[pIdx];
            if (ny < p.topY || ny > p.bottomY) continue;

            const localH = p.bottomY - p.topY;
            const py = (ny - p.topY) / localH; // 0 at pillar top, 1 at pillar bottom
            const dx = nx - p.cx;
            const adx = Math.abs(dx);

            const capRatio = p.capitalHeight / localH;
            const baseRatio = p.baseHeight / localH;

            let halfW = p.shaftHalfW;
            let sectionType: 'capital' | 'shaft' | 'base' = 'shaft';
            let sectionProgress = 0;

            if (py < capRatio) {
              sectionType = 'capital';
              sectionProgress = py / capRatio; // 0 at top abacus -> 1 at necking
              // Corinthian/Ionic capital flare: wide abacus at top, volute curves, tapering to shaft
              const abacusFlare =
                sectionProgress < 0.18
                  ? 1.75
                  : sectionProgress < 0.55
                  ? 1.65 -
                    0.35 *
                      Math.sin(((sectionProgress - 0.18) / 0.37) * Math.PI)
                  : 1.55 - ((sectionProgress - 0.55) / 0.45) * 0.55;
              halfW = p.shaftHalfW * abacusFlare;
            } else if (py > 1 - baseRatio) {
              sectionType = 'base';
              sectionProgress = (py - (1 - baseRatio)) / baseRatio; // 0 at base top -> 1 at plinth bottom
              // Stepped attic base mouldings (torus + scotia + wide plinth)
              const stepFlare =
                sectionProgress < 0.35
                  ? 1.22 + 0.12 * Math.sin((sectionProgress / 0.35) * Math.PI)
                  : sectionProgress < 0.65
                  ? 1.38
                  : 1.72;
              halfW = p.shaftHalfW * stepFlare;
            } else {
              // Classical entasis: slight taper towards top of shaft
              const shaftPos = (py - capRatio) / (1 - capRatio - baseRatio);
              halfW = p.shaftHalfW * (0.93 + 0.09 * shaftPos);
            }

            if (adx > halfW) continue;

            // Normalized horizontal position across the column cross-section (-1 left edge .. +1 right edge)
            const u = dx / halfW;

            // Cylindrical normal & strong left-side grazing architectural key light
            const nz = Math.sqrt(Math.max(0, 1 - u * u));
            // Light coming from top-left (-0.75, -0.2, 0.62)
            let lum = Math.max(0, -u * 0.72 + nz * 0.58);

            if (sectionType === 'shaft') {
              // Vertical concave flutes carved into the marble shaft
              const fluteAngle = u * p.flutes * Math.PI;
              const fluteRidge = Math.pow(Math.abs(Math.cos(fluteAngle)), 2.6);
              const fluteShadow = 0.55 + 0.45 * Math.sin(fluteAngle);

              // Sharp bright arris ridges + deep fluted grooves
              lum = lum * (0.48 + 0.42 * fluteShadow) + fluteRidge * 0.38 * lum;

              // Subtle horizontal ashlar drum joints along the column
              const drumJoint = Math.abs(((py * 9) % 1) - 0.5);
              if (drumJoint < 0.018) {
                lum *= 0.45;
              }
            } else if (sectionType === 'capital') {
              // Ornate Corinthian acanthus & volute scroll relief texture
              const scrollFreqX = Math.cos(u * 4.5 * Math.PI);
              const scrollFreqY = Math.sin(sectionProgress * 5.0 * Math.PI);
              const acanthusLeaves =
                0.5 + 0.5 * Math.sin(u * 9 * Math.PI + sectionProgress * 8);
              const noise = hash2d(gx * 0.7, gy * 0.7);

              lum =
                lum *
                (0.45 +
                  0.35 * acanthusLeaves +
                  0.25 * scrollFreqX * scrollFreqY +
                  0.2 * noise);

              // Necking ring mouldings at bottom of capital
              if (sectionProgress > 0.88) {
                lum = Math.max(lum, (1 - Math.abs(u) * 0.6) * 0.75);
              }
            } else if (sectionType === 'base') {
              // Horizontal torus rings and plinth shadow bands
              const ringBand = Math.sin(sectionProgress * 4 * Math.PI);
              lum = lum * (0.65 + 0.35 * ringBand);
              if (sectionProgress > 0.82) {
                // Ground plinth highlight on left & scatter
                lum = Math.max(lum, (0.65 - u * 0.45) * 0.7);
              }
            }

            // Dramatic right-side shadow falloff (eastern side of pillar dissolves into sparse dots)
            if (u > 0.25) {
              lum *= Math.max(0.08, 1 - (u - 0.25) * 1.15);
            }

            // Crisp left rim highlight
            if (u < -0.68 && u > -0.96) {
              lum = Math.min(1, lum + 0.26);
            }

            intensity = Math.max(intensity, lum * p.brightness);
          }

          if (intensity <= 0.06) continue;

          // Combine Bayer 4x4 ordered matrix with subtle organic stone jitter
          const threshold =
            bayer4x4[gy % 4][gx % 4] * 0.82 + hash2d(gx, gy) * 0.18;

          if (intensity > threshold) {
            const px = gx * cell;
            const py = gy * cell;

            // Vary dot brightness and size slightly based on intensity for rich depth
            const alpha = Math.min(0.95, 0.35 + intensity * 0.65);
            ctx.fillStyle = `rgba(232, 234, 237, ${alpha.toFixed(2)})`;

            if (intensity > 0.78) {
              // Dense bright ASCII block / cross dot
              ctx.fillRect(px, py, 2.1, 2.1);
            } else if (intensity > 0.45) {
              ctx.fillRect(px, py, 1.6, 1.6);
            } else {
              ctx.fillRect(px + 0.3, py + 0.3, 1.15, 1.15);
            }
          }
        }
      }
    };

    renderScene();
    window.addEventListener('resize', renderScene);
    return () => window.removeEventListener('resize', renderScene);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Visual Tiga Pilar Arsitektur Monolitik VDE Corpora"
      className="w-full h-full block select-none pointer-events-none"
    />
  );
};

export const AuthGatePage: React.FC<AuthGatePageProps> = ({
  onSuccess,
  onBackToLanding,
  intentLabel,
}) => {
  const { login, signUp, loginWithGoogle, loginDemo } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'login') {
      const res = login(email, password);
      if (!res.ok || !res.user) {
        setErrorMsg(res.error || 'Gagal masuk. Periksa kembali data Anda.');
        return;
      }
      onSuccess(res.user);
    } else {
      const res = signUp({
        fullName,
        companyName,
        email,
        password,
      });
      if (!res.ok || !res.user) {
        setErrorMsg(res.error || 'Gagal mendaftar. Periksa kembali data Anda.');
        return;
      }
      onSuccess(res.user);
    }
  };

  const handleGoogleLogin = () => {
    setErrorMsg(null);
    const loggedUser = loginWithGoogle();
    onSuccess(loggedUser);
  };

  const handleDemoQuickAccess = () => {
    setErrorMsg(null);
    const demoUser = loginDemo();
    onSuccess(demoUser);
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0C0E] text-white font-sans antialiased flex items-stretch justify-center lg:p-10 xl:p-14 selection:bg-white selection:text-[#0B0C0E]">
      {/* Framed Main Container (1px thin border on desktop matching Brutalism Ui.jpg, full-bleed clean on mobile) */}
      <div className="w-full max-w-[1320px] min-h-screen lg:min-h-[680px] bg-[#101114] lg:border lg:border-white/[0.10] rounded-none lg:rounded-sm grid grid-cols-1 lg:grid-cols-12 overflow-hidden relative shadow-2xl">
        {/* Top-Left Back to Home Link */}
        <div className="absolute top-5 left-5 sm:top-7 sm:left-8 z-20 flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda</span>
          </button>
        </div>

        {/* ================================================================ */}
        {/* LEFT COLUMN (5 Cols): Sharp Minimalist Brutalist Auth Form       */}
        {/* ================================================================ */}
        <div className="lg:col-span-5 flex flex-col justify-center px-5 py-16 sm:px-10 lg:px-12 xl:px-14 relative z-10">
          <div className="w-full max-w-[330px] mx-auto space-y-6">
            {/* Top Centered White Geometric 3-Pillar Emblem */}
            <div className="flex flex-col items-center text-center space-y-3">
              <div
                title="Mesin Proposal — BY VDE CORPORA"
                className="w-11 h-11 rounded-full border-2 border-white flex items-center justify-center bg-[#101114] shadow-sm"
              >
                <svg
                  viewBox="0 0 100 100"
                  className="w-6 h-6"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g fill="#FFFFFF">
                    <polygon points="15,24 38,24 38,43.2" />
                    <polygon points="15,31.2 38,50.4 38,85 15,85" />
                    <polygon points="43,14 66,14 66,66.5 43,47.3" />
                    <polygon points="43,54.5 66,73.7 66,85 43,85" />
                    <polygon points="71,29 94,29 94,85 71,70.7" />
                    <polygon points="71,77.9 82.4,85 71,85" />
                  </g>
                </svg>
              </div>

              {intentLabel && (
                <div className="px-2.5 py-1 rounded-sm bg-white/[0.04] border border-white/[0.09] font-mono text-[10px] text-zinc-300 tracking-wide">
                  {intentLabel}
                </div>
              )}
            </div>

            {/* Form Error Banner */}
            {errorMsg && (
              <div className="px-3 py-2.5 rounded-sm bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}

            {/* Main Login / Sign Up Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'signup' && (
                <>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-fullname"
                      className="block text-xs font-medium text-zinc-200"
                    >
                      Nama Lengkap
                    </label>
                    <div className="relative flex items-center">
                      <User className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 pointer-events-none" />
                      <input
                        id="auth-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nama lengkap Anda"
                        className="w-full h-11 pl-9 pr-3.5 rounded-sm bg-[#16181D] border border-white/[0.12] focus:border-white/50 text-xs text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-company"
                      className="block text-xs font-medium text-zinc-200"
                    >
                      Nama Perusahaan / Instansi{' '}
                      <span className="text-zinc-500 font-normal">
                        (Opsional)
                      </span>
                    </label>
                    <div className="relative flex items-center">
                      <Building2 className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 pointer-events-none" />
                      <input
                        id="auth-company"
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="PT Nusantara Kapital Mandiri"
                        className="w-full h-11 pl-9 pr-3.5 rounded-sm bg-[#16181D] border border-white/[0.12] focus:border-white/50 text-xs text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Email Field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-zinc-200"
                >
                  Email
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hello@vdecorpora.id"
                    className="w-full h-11 pl-9 pr-3.5 rounded-sm bg-[#16181D] border border-white/[0.12] focus:border-white/50 text-xs text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-zinc-200"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <KeyRound className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 pointer-events-none" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password Anda"
                    className="w-full h-11 pl-9 pr-10 rounded-sm bg-[#16181D] border border-white/[0.12] focus:border-white/50 text-xs text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? 'Sembunyikan Password'
                        : 'Tampilkan Password'
                    }
                    className="absolute right-3 text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Primary Solid White CTA Button (Exact Brutalism Ui.jpg Match) */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full h-11 rounded-sm bg-white hover:bg-zinc-200 text-[#111315] font-semibold text-xs tracking-normal transition-colors cursor-pointer"
                >
                  {mode === 'login' ? 'Masuk' : 'Daftar'}
                </button>
              </div>
            </form>

            {/* Centered Mode Switch Link */}
            <div className="text-center text-xs text-zinc-400">
              {mode === 'login' ? (
                <>
                  Belum punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setMode('signup');
                    }}
                    className="text-zinc-200 hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Daftar
                  </button>
                </>
              ) : (
                <>
                  Sudah punya akun?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setMode('login');
                    }}
                    className="text-zinc-200 hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Masuk
                  </button>
                </>
              )}
            </div>

            {/* Thin Horizontal Divider with "atau" */}
            <div className="relative flex items-center justify-center py-1">
              <div className="w-full border-t border-white/[0.10]" />
              <span className="px-3 bg-[#101114] text-[11px] text-zinc-500">
                atau
              </span>
              <div className="w-full border-t border-white/[0.10]" />
            </div>

            {/* Secondary Framed Dark Button: Lanjutkan dengan Google */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full h-11 rounded-sm bg-[#090A0C] hover:bg-white/[0.06] border border-white/[0.15] text-white font-medium text-xs inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              {/* Monochrome clean Google G SVG */}
              <svg
                className="w-3.5 h-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M21.35 11.1H12v2.9h5.35c-.25 1.4-1.05 2.6-2.25 3.4v2.8h3.65c2.15-1.95 3.4-4.85 3.4-8.3 0-.6-.05-1.2-.15-1.8z" />
                <path d="M12 22c2.95 0 5.45-.95 7.25-2.6l-3.65-2.8c-1 .65-2.25 1.05-3.6 1.05-2.8 0-5.15-1.9-6-4.45H2.25v2.9C4.05 19.65 7.75 22 12 22z" />
                <path d="M6 13.2c-.2-.65-.35-1.35-.35-2.1s.15-1.45.35-2.1V6.1H2.25C1.45 7.65 1 9.4 1 11.1s.45 3.45 1.25 5l3.75-2.9z" />
                <path d="M12 4.55c1.6 0 3.05.55 4.2 1.65l3.15-3.15C17.45 1.25 14.95.2 12 .2 7.75.2 4.05 2.55 2.25 6.1L6 9c.85-2.55 3.2-4.45 6-4.45z" />
              </svg>
              <span>Lanjutkan dengan Google</span>
            </button>

            {/* Quick Demo Access Link (Phase 1 Client Testing — High Contrast) */}
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={handleDemoQuickAccess}
                className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-zinc-300 hover:text-white underline underline-offset-4 transition-colors cursor-pointer"
              >
                <span>Masuk cepat dengan Akun Demo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* RIGHT COLUMN (7 Cols, Desktop Only): 3 Architectural Pillars     */}
        {/* Procedural ASCII / Halftone Dot-Matrix matching Brutalism Ui.jpg */}
        {/* ================================================================ */}
        <div className="hidden lg:flex lg:col-span-7 relative bg-[#101114] overflow-hidden select-none">
          <DotMatrixPillarsCanvas />
        </div>
      </div>
    </div>
  );
};
