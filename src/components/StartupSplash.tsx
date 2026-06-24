import { useState, useEffect } from "react";

interface StartupSplashProps {
  onFinish: () => void;
}

export default function StartupSplash({ onFinish }: StartupSplashProps) {
  const [mounted, setMounted] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);
  const [scaleUp, setScaleUp] = useState(false);

  useEffect(() => {
    // Initiate scale up bounce
    const t0 = setTimeout(() => {
      setScaleUp(true);
    }, 50);

    // Fade out after 2.1 seconds
    const t1 = setTimeout(() => {
      setFadeOut(true);
    }, 2100);

    // Unmount after animation completes
    const t2 = setTimeout(() => {
      setMounted(false);
      onFinish();
    }, 2800);

    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onFinish]);

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-[100000] flex flex-col items-center justify-center bg-slate-950 transition-all duration-700 ease-in-out select-none ${
        fadeOut ? "opacity-0 scale-98 pointer-events-none" : "opacity-100 scale-100"
      }`}
    >
      <div className="max-w-xs w-full text-center flex flex-col items-center justify-center space-y-6">
        
        {/* Glow behind puppy */}
        <div className="absolute w-52 h-52 bg-fuchsia-500/15 rounded-full blur-[80px] animate-pulse" />

        {/* Scalable and bounce-in puppy avatar */}
        <div
          className={`relative transform transition-all duration-1000 ease-out-bounce ${
            scaleUp ? "scale-100 opacity-100" : "scale-50 opacity-0"
          }`}
        >
          {/* Adorable Vector Puppy (Mascot detective dog modeled on customer requirements) */}
          <svg viewBox="0 0 512 512" className="w-56 h-56 drop-shadow-[0_15px_30px_rgba(255,46,147,0.35)] overflow-visible">
            <defs>
              <linearGradient id="tweedGradSplash" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#b45309" />
                <stop offset="50%" stop-color="#8a3003" />
                <stop offset="100%" stop-color="#7c2d12" />
              </linearGradient>
              <linearGradient id="furWarmSplash" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#f59e0b" />
                <stop offset="100%" stop-color="#d97706" />
              </linearGradient>
              <linearGradient id="furDarkSplash" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#92400e" />
                <stop offset="100%" stop-color="#78350f" />
              </linearGradient>
              <linearGradient id="bowTieGradSplash" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#38bdf8" />
                <stop offset="100%" stop-color="#0284c7" />
              </linearGradient>
              <linearGradient id="magnifierRingSplash" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#cbd5e1" />
                <stop offset="100%" stop-color="#64748b" />
              </linearGradient>
              <linearGradient id="lensReflectSplash" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="rgba(186, 230, 253, 0.55)" />
                <stop offset="100%" stop-color="rgba(14, 165, 233, 0.05)" />
              </linearGradient>
            </defs>

            <g transform="translate(10, -20) scale(0.95)">
              {/* Tail */}
              <path d="M 320 280 Q 375 190 335 155 Q 320 142 310 162 Q 315 195 285 255 Z" fill="url(#furWarmSplash)" stroke="#451a03" stroke-width="5" stroke-linejoin="round" />
              <path d="M 335 155 Q 320 142 310 162 C 313 158, 321 168, 319 175 C 322 172, 332 166, 335 155 Z" fill="#ffffff" stroke="#451a03" stroke-width="3" />

              {/* Back Leg */}
              <ellipse cx="305" cy="335" rx="15" ry="20" fill="url(#furWarmSplash)" stroke="#451a03" stroke-width="5" />
              <path d="M 290 332 C 290 348, 320 348, 320 332 Z" fill="#ffffff" stroke="#451a03" stroke-width="5" stroke-linecap="round" />

              {/* Body */}
              <path d="M 200 270 Q 250 250 300 285 L 290 325 Q 230 335 190 300 Z" fill="url(#furWarmSplash)" />

              {/* Front Leg Right */}
              <path d="M 265 295 L 265 338 Q 265 348 278 348 Q 290 348 290 338 L 290 295 Z" fill="url(#furWarmSplash)" stroke="#451a03" stroke-width="5" stroke-linejoin="round" />
              <path d="M 265 338 C 265 348, 290 348, 290 338 Z" fill="#ffffff" stroke="#451a03" stroke-width="4.5" />
              <line x1="273" y1="338" x2="273" y2="346" stroke="#451a03" stroke-width="3.5" stroke-linecap="round" />
              <line x1="282" y1="338" x2="282" y2="346" stroke="#451a03" stroke-width="3.5" stroke-linecap="round" />

              {/* Front Leg Left */}
              <path d="M 213 298 L 213 338 Q 213 348 226 348 Q 238 348 238 338 L 238 298 Z" fill="url(#furWarmSplash)" stroke="#451a03" stroke-width="5" stroke-linejoin="round" />
              <path d="M 213 338 C 213 348, 238 348, 238 338 Z" fill="#ffffff" stroke="#451a03" stroke-width="4.5" />
              <line x1="221" y1="338" x2="221" y2="346" stroke="#451a03" stroke-width="3.5" stroke-linecap="round" />
              <line x1="230" y1="338" x2="230" y2="346" stroke="#451a03" stroke-width="3.5" stroke-linecap="round" />

              {/* Cape / Cloak */}
              <path d="M 180 250 Q 235 210 290 250 Q 300 275 285 305 Q 235 285 185 300 Q 175 275 180 250 Z" fill="url(#tweedGradSplash)" stroke="#451a03" stroke-width="5" stroke-linejoin="round" />
              <path d="M 195 240 Q 235 215 275 245" stroke="#9a3412" stroke-width="2" stroke-dasharray="4 3" fill="none" />
              <path d="M 210 285 Q 235 260 265 280" stroke="#9a3412" stroke-width="2" stroke-dasharray="4 3" fill="none" />
              <path d="M 195 235 L 218 260 L 235 242" fill="#9a3412" stroke="#451a03" stroke-width="4.5" stroke-linejoin="round" />
              <path d="M 265 235 L 242 260 L 225 242" fill="#9a3412" stroke="#451a03" stroke-width="4.5" stroke-linejoin="round" />
              <circle cx="212" cy="272" r="5.5" fill="#fbbf24" stroke="#451a03" stroke-width="3" />
              <circle cx="248" cy="272" r="5.5" fill="#fbbf24" stroke="#451a03" stroke-width="3" />

              {/* Bow Tie */}
              <g transform="translate(230, 238)">
                <path d="M 0 0 C -16 -12, -22 12, 0 0 Z" fill="url(#bowTieGradSplash)" stroke="#1e3a8a" stroke-width="4" stroke-linejoin="round" />
                <path d="M 0 0 C 16 -12, 22 12, 0 0 Z" fill="url(#bowTieGradSplash)" stroke="#1e3a8a" stroke-width="4" stroke-linejoin="round" />
                <rect x="-5" y="-4" width="10" height="8" rx="2" fill="#0284c7" stroke="#1e3a8a" stroke-width="3.5" />
              </g>

              {/* Ears */}
              <path d="M 175 160 C 145 160, 134 220, 154 240 C 174 260, 194 210, 184 170 Z" fill="url(#furDarkSplash)" stroke="#451a03" stroke-width="5" stroke-linejoin="round" />
              <path d="M 165 170 C 150 175, 148 215, 160 225" stroke="#b45309" stroke-width="3" stroke-linecap="round" fill="none" />
              <path d="M 285 160 C 315 160, 326 220, 306 240 C 286 260, 266 210, 276 170 Z" fill="url(#furDarkSplash)" stroke="#451a03" stroke-width="5" stroke-linejoin="round" />
              <path d="M 295 170 C 310 175, 312 215, 300 225" stroke="#b45309" stroke-width="3" stroke-linecap="round" fill="none" />

              {/* Head */}
              <circle cx="230" cy="180" r="48" fill="url(#furWarmSplash)" stroke="#451a03" stroke-width="5" />
              <ellipse cx="230" cy="198" rx="30" ry="24" fill="#ffffff" stroke="#451a03" stroke-width="4.5" />
              
              {/* Patches and eyes */}
              <ellipse cx="205" cy="164" rx="16" ry="19" fill="#f59e0b" opacity="0.65" />
              <ellipse cx="255" cy="164" rx="16" ry="19" fill="#f59e0b" opacity="0.65" />
              <circle cx="206" cy="166" r="10" fill="#1e293b" />
              <circle cx="203" cy="162" r="4.5" fill="#ffffff" />
              <circle cx="210" cy="170" r="1.8" fill="#ffffff" />
              <circle cx="254" cy="166" r="10" fill="#1e293b" />
              <circle cx="251" cy="162" r="4.5" fill="#ffffff" />
              <circle cx="258" cy="170" r="1.8" fill="#ffffff" />

              {/* Brows */}
              <path d="M 194 150 Q 206 141 216 149" stroke="#451a03" stroke-width="4" stroke-linecap="round" fill="none" />
              <path d="M 244 150 Q 256 141 266 149" stroke="#451a03" stroke-width="4" stroke-linecap="round" fill="none" />

              {/* Nose and mouth */}
              <polygon points="220,188 240,188 230,198" fill="#1e293b" stroke="#451a03" stroke-width="3" stroke-linejoin="round" />
              <line x1="230" y1="198" x2="230" y2="208" stroke="#451a03" stroke-width="4" />
              <path d="M 215 204 Q 230 216 245 204" stroke="#451a03" stroke-width="5" stroke-linecap="round" fill="none" />
              <path d="M 219 205 C 219 221, 241 221, 241 205 Z" fill="#f43f5e" stroke="#451a03" stroke-width="3.5" />
              <line x1="230" y1="205" x2="230" y2="217" stroke="#991b1b" stroke-width="2" />

              {/* Hat */}
              <path d="M 178 140 C 178 82, 282 82, 282 140 Z" fill="url(#tweedGradSplash)" stroke="#451a03" stroke-width="5" stroke-linejoin="round" />
              <path d="M 183 138 Q 230 102 277 138" stroke="#9a3412" stroke-width="3" stroke-dasharray="6 4" fill="none" opacity="0.8" />
              <path d="M 205 138 Q 230 92 255 138" stroke="#9a3412" stroke-width="3" stroke-dasharray="6 4" fill="none" opacity="0.8" />
              <path d="M 230 88 L 230 140" stroke="#9a3412" stroke-width="3" stroke-dasharray="6 4" fill="none" opacity="0.8" />
              <path d="M 166 142 Q 230 149 294 142 L 284 133 Q 230 138 176 133 Z" fill="#9a3412" stroke="#451a03" stroke-width="4.5" stroke-linejoin="round" />
              <ellipse cx="230" cy="88" rx="8" ry="4" fill="#451a03" />
              <ellipse cx="230" cy="85" rx="3" ry="5" fill="#78350f" stroke="#451a03" stroke-width="2" />

              {/* Magnifying Glass */}
              <rect x="110" y="240" width="12" height="42" rx="6" fill="#7b3a1a" stroke="#451a03" stroke-width="4" transform="rotate(-30 116 261)" />
              <circle cx="95" cy="210" r="28" fill="url(#lensReflectSplash)" stroke="url(#magnifierRingSplash)" stroke-width="7" />
              <circle cx="95" cy="210" r="28" fill="none" stroke="#fbbf24" stroke-width="3" />
              <path d="M 80 205 A 20 20 0 0 1 104 188" stroke="white" stroke-width="4" stroke-linecap="round" opacity="0.85" />
              
              {/* Paw inside magnifying glass */}
              <g transform="translate(84, 201) scale(0.85)">
                <path d="M 12 21 C 18 21, 23 18, 23 14 C 23 9.5, 17 8.5, 12 8.5 C 7 8.5, 1 9.5, 1 14 C 1 18, 6 21, 12 21 Z" fill="#d97706" />
                <circle cx="5" cy="8" r="3.2" fill="#d97706" />
                <circle cx="10" cy="4" r="3.2" fill="#d97706" />
                <circle cx="15" cy="4" r="3.2" fill="#d97706" />
                <circle cx="20" cy="8" r="3.2" fill="#d97706" />
                <text x="12" y="16.5" font-family="system-ui, sans-serif" font-weight="900" font-size="7.5px" fill="#ffffff" text-anchor="middle">A</text>
              </g>

              {/* Paw holding magnifier handle */}
              <circle cx="132" cy="245" r="13" fill="url(#furWarmSplash)" stroke="#451a03" stroke-width="4.5" />
              <path d="M 132 235 C 132 232, 122 242, 122 248 C 122 254, 137 254, 137 245 Z" fill="#ffffff" stroke="#451a03" stroke-width="3" />
              <circle cx="125" cy="242" r="3.5" fill="#451a03" />
              <circle cx="132" cy="248" r="3.5" fill="#451a03" />

              {/* Sparkle Twinkle Stars */}
              <g transform="translate(138, 100) scale(0.65)">
                <path d="M 15 0 L 20 10 L 30 15 L 20 20 L 15 30 L 10 20 L 0 15 L 10 10 Z" fill="#fbbf24" stroke="#d97706" stroke-width="1.5" />
              </g>
              <g transform="translate(315, 135) scale(0.55)">
                <path d="M 15 0 L 20 10 L 30 15 L 20 20 L 15 30 L 10 20 L 0 15 L 10 10 Z" fill="#fbbf24" stroke="#d97706" stroke-width="1.5" />
              </g>
              <g transform="translate(325, 235) scale(0.6)">
                <path d="M 15 0 L 20 10 L 30 15 L 20 20 L 15 30 L 10 20 L 0 15 L 10 10 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1" />
              </g>
            </g>
          </svg>
        </div>

        {/* Brand name and subtitle */}
        <div className="space-y-2 relative z-10">
          <h1
            className={`text-4xl font-black font-display tracking-tight text-white transition-all duration-1000 delay-300 transform ${
              scaleUp ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            Conectados
          </h1>
          
          <div
            className={`h-0.5 bg-gradient-to-r from-transparent via-fuchsia-500 to-transparent w-24 mx-auto transition-all duration-1000 delay-500 scale-x-100`}
            style={{ width: scaleUp ? "96px" : "0px", transition: "width 0.8s ease-out 0.5s" }}
          />

          <p
            className={`text-[10px] text-fuchsia-400 font-extrabold tracking-widest uppercase transition-all duration-1000 delay-700 transform ${
              scaleUp ? "translate-y-0 opacity-80" : "translate-y-2 opacity-0"
            }`}
          >
            Buscando con el Corazón
          </p>
        </div>

        {/* Elegant loading bar */}
        <div className="w-24 h-1 bg-slate-900 rounded-full overflow-hidden mt-2 border border-slate-800">
          <div className="h-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-cyan-400 rounded-full animate-[shimmer_1.8s_infinite] w-full transform -translate-x-full" 
               style={{ animation: "shimmer 1.8s ease-in-out forwards" }} />
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(0%); }
        }
      `}} />
    </div>
  );
}
