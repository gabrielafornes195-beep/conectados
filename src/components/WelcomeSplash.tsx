import { useState, useEffect, useRef } from "react";
const sambayonImg = new URL("../assets/images/sambayon_detective_1781547355557.jpg", import.meta.url).href;

interface WelcomeSplashProps {
  onComplete: (pane?: string) => void;
  reportsCount: number;
  registeredCount: number;
  onSetGeographicZone: (zone: {
    country: string;
    province: string;
    city: string;
    municipality: string;
    neighborhood: string;
  }) => void;
}

export default function WelcomeSplash({ onComplete, reportsCount, registeredCount, onSetGeographicZone }: WelcomeSplashProps) {
  const [introStep, setIntroStep] = useState<"plain" | "dressing" | "ready">("plain");
  const [isBarking, setIsBarking] = useState(false);
  const [subText, setSubText] = useState("Escaneando el vecindario...");
  const [dogPosition, setDogPosition] = useState(20); // horizontal percentage for the walk stage
  const [pawGlow, setPawGlow] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [diagoWelcomeAccepted, setDiagoWelcomeAccepted] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const [audioStarted, setAudioStarted] = useState(false);
  const [tick, setTick] = useState(0);

  // Step-by-Step interactive guide states
  const [guideStep, setGuideStep] = useState<"welcome_intro" | "select_area" | "tell_me_help" | "choose_intent">("welcome_intro");
  const [country, setCountry] = useState("Argentina");
  const [province, setProvince] = useState("Entre Ríos");
  const [city, setCity] = useState("Concordia");
  const [municipality, setMunicipality] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [searchIntent, setSearchIntent] = useState<"buscar" | "encontrar" | "avisar">("buscar");

  // Smooth breathing and walking micro-animations using a simple, lightweight ticker
  useEffect(() => {
    let animId: number;
    const update = () => {
      setTick((t) => t + 1);
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, []);

  const audioCtxRef = useRef<AudioContext | null>(null);

  // A realistic medium-sized dog "woof! woof!" bark sound synthesiser using pure Web Audio API
  const playSyntheticBark = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = audioCtxRef.current || new AudioContextClass();
      if (!audioCtxRef.current) audioCtxRef.current = ctx;
      
      // Resume if suspended (browser requirements)
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      
      const now = ctx.currentTime;
      
      const barkSingle = (timeOffset: number) => {
        try {
          const time = now + timeOffset;
          
          // 1. Organic low-frequency vocal chest sweep
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();
          osc.type = "sawtooth";
          // Sweeping downward to simulate chest cavity vocal compression of a beagle/hound
          osc.frequency.setValueAtTime(320, time);
          osc.frequency.exponentialRampToValueAtTime(70, time + 0.14);
          
          // Lowpass filter to muffle the raw sawtooth buzz and make it a warm throat vocalization
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(380, time);
          
          // Volume Envelope (snappy decay)
          oscGain.gain.setValueAtTime(0, time);
          oscGain.gain.linearRampToValueAtTime(0.3, time + 0.01);
          oscGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
          
          osc.connect(filter);
          filter.connect(oscGain);
          oscGain.connect(ctx.destination);
          
          // 2. Throat air friction (White Noise) for the realistic draft/chuff sound
          const bufferSize = ctx.sampleRate * 0.14;
          const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const noiseData = noiseBuffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            noiseData[i] = Math.random() * 2 - 1;
          }
          
          const noiseNode = ctx.createBufferSource();
          noiseNode.buffer = noiseBuffer;
          
          const noiseFilter = ctx.createBiquadFilter();
          noiseFilter.type = "bandpass";
          noiseFilter.frequency.setValueAtTime(450, time);
          noiseFilter.Q.setValueAtTime(1.5, time);
          
          const noiseGain = ctx.createGain();
          noiseGain.gain.setValueAtTime(0, time);
          noiseGain.gain.linearRampToValueAtTime(0.2, time + 0.015);
          noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
          
          noiseNode.connect(noiseFilter);
          noiseFilter.connect(noiseGain);
          noiseGain.connect(ctx.destination);
          
          // Trigger both nodes synchronously
          osc.start(time);
          osc.stop(time + 0.15);
          
          noiseNode.start(time);
          noiseNode.stop(time + 0.15);
        } catch (innerAudioErr) {
          // Ignore inner audio API errors gracefully
        }
      };
      
      // Real dogs usually bark in doublets: "ruff ruff!"
      barkSingle(0);
      barkSingle(0.15);
    } catch (e) {
      // Stay silent during context restriction, avoid console noise
    }
  };

  // High quality natural bark sound playing using the offline-first custom-designed beagle/hound synthesis
  const playBarkSound = () => {
    try {
      playSyntheticBark();
    } catch (e) {
      // Fail silently without console logs
    }
  };

  const triggerClickBark = () => {
    if (isBarking) return;
    setIsBarking(true);
    playBarkSound();
    setTimeout(() => setIsBarking(false), 200);
  };

  // Dog barking micro-intervals during the intro plain screen - VISUAL ONLY to respect autoplay restrictions and prevent errors on load!
  useEffect(() => {
    if (introStep !== "plain") return;
    const t = setInterval(() => {
      setIsBarking(true);
      // We animate visually without triggering audio context warnings before first user click
      setTimeout(() => setIsBarking(false), 300);
    }, 1800);
    return () => clearInterval(t);
  }, [introStep]);

  // Play a retro friendly detective melody using the Web Audio API
  const playMelody = () => {
    if (audioStarted) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = audioCtxRef.current || new AudioContextClass();
      if (!audioCtxRef.current) audioCtxRef.current = ctx;
      setAudioStarted(true);

      const now = ctx.currentTime;

      const playNote = (freq: number, startTime: number, duration: number, type: OscillatorType = "triangle") => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);

        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.12, startTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      // Playful mystery detective melody compatible on mobile and desktop
      playNote(164.81, now, 0.45);        // E3
      playNote(196.00, now + 0.6, 0.45);  // G3 
      playNote(246.94, now + 1.2, 0.5);   // B3 
      playNote(233.08, now + 1.8, 0.5, "sawtooth"); // Bb3
      playNote(246.94, now + 2.4, 0.5);   // B3 
      playNote(196.00, now + 3.0, 0.45);  // G3

      // Keep playing beautifully to cover the entire 8 seconds search path!
      playNote(164.81, now + 3.6, 0.45);  // E3
      playNote(196.00, now + 4.2, 0.45);  // G3
      playNote(220.00, now + 4.8, 0.45);  // A3
      playNote(246.94, now + 5.4, 0.45);  // B3
      playNote(293.66, now + 6.0, 0.6);   // D4
      
      // Magical victory chime exactly when paw is identified at 7.0 seconds
      const chimeTime = now + 6.9;
      playNote(523.25, chimeTime, 0.12, "sine");       // C5
      playNote(659.25, chimeTime + 0.08, 0.12, "sine");  // E5
      playNote(783.99, chimeTime + 0.16, 0.12, "sine");  // G5
      playNote(1046.50, chimeTime + 0.28, 1.0, "sine"); // C6 - Triumph!

    } catch (e) {
      console.warn("Web Audio API not supported/blocked by user custom settings.", e);
    }
  };

  // Play a specialized double bark followed by a magical dressing glissando
  const playDressingChime = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = audioCtxRef.current || new AudioContextClass();
      if (!audioCtxRef.current) audioCtxRef.current = ctx;

      const now = ctx.currentTime;

      // Use the premium synthetic bark immediately
      playBarkSound();

      const playSparkleSound = (freq: number, time: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, time);

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.14, time + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + dur);
      };

      // Magical clothes appearing ascending glissando
      const mTime = now + 0.35;
      playSparkleSound(523.25, mTime, 0.25);        // C5
      playSparkleSound(659.25, mTime + 0.12, 0.25);  // E5
      playSparkleSound(783.99, mTime + 0.24, 0.25);  // G5
      playSparkleSound(987.77, mTime + 0.36, 0.25);  // B5
      playSparkleSound(1174.66, mTime + 0.48, 0.5);  // D6
    } catch (e) {
      console.warn("Failed playing interactive dressing up audio feedback.", e);
    }
  };

  const handleStartDressingUp = () => {
    playDressingChime();
    setAudioStarted(true);
    setIntroStep("dressing");
    
    // Simulate marvelous wardrobe dress-up sequence, then advance to ready scanning state
    setTimeout(() => {
      setIntroStep("ready");
    }, 1800);
  };

  useEffect(() => {
    if (introStep !== "ready") return;

    // Start melody attempts
    playMelody();

    // Play initial barks when Diago starts tracking!
    playBarkSound();

    // 1. Move puppy smoothly over the progress coordinate bar to stop at 54% in 7.2 seconds
    const interval = setInterval(() => {
      setDogPosition((prev) => {
        if (prev < 54) {
          return prev + 0.94; // 34 distance / 36 steps over 7.2s
        }
        clearInterval(interval);
        return 54;
      });
    }, 200);

    // 2. Responsive scanning ceremony events scheduled over exactly 8 seconds!
    
    // At 1.5 seconds: Sniffing around active message
    const t1 = setTimeout(() => {
      setSubText("¡Diago investiga el perímetro con su lupa! 🕵️‍♂️🔎");
    }, 1500);

    // At 3.5 seconds: Fresh scent alert
    const t2 = setTimeout(() => {
      setSubText("¡Olfatea un rastro muy fresco en el cuadrante! 🐕👃🐾");
    }, 3500);

    // At 5.5 seconds: Spotting the glowing paw trace
    const t3 = setTimeout(() => {
      setPawGlow(true);
      setSubText("¡Ojo! Divisó un residuo brillante en el suelo... ✨👣");
    }, 5500);

    // At 7.0 seconds: Success match sound & message
    const t4 = setTimeout(() => {
      setSuccess(true);
      setSubText("¡Huella detectada con Inteligencia Artificial! 🎉🐾❤️");
    }, 7000);

    // At 8.0 seconds: Beautiful Transition into the Solid interactive Guide phase!
    const t5 = setTimeout(() => {
      setShowGuide(true);
    }, 8000);

    return () => {
      clearInterval(interval);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [introStep]);

  // Handle choice submission with beautiful transition
  const handleSelectChoice = (targetPane: string) => {
    setFadeOut(true);
    setTimeout(() => {
      onComplete(targetPane);
    }, 700);
  };

  return (
    <div
      id="welcome-splash-screen"
      onClick={playMelody}
      className={`fixed inset-0 z-[9999] transition-all duration-700 select-none px-4 flex flex-col items-center justify-start overflow-y-auto ${
        fadeOut ? "opacity-0 scale-95 pointer-events-none" : "opacity-100 scale-100"
      } ${showGuide ? "bg-slate-950" : "bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 py-6 sm:py-12"}`}
    >
      
      {/* Background radial highlights for the scanning stage */}
      {!showGuide && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
          <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-fuchsia-500/10 rounded-full blur-[100px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cyan-500/15 rounded-full blur-[120px] animate-pulse" />
        </div>
      )}

      {/* --------------------------------------------------------
          STEP 1: PRE-WELCOME INTERACTION (PLAIN SAMBAYÓN BARKING)
          -------------------------------------------------------- */}
      {(introStep === "plain" || introStep === "dressing") && (
        <div className="max-w-md w-full text-center flex flex-col items-center justify-center my-auto px-2 py-4 animate-fade-in relative z-10">
          
          <style dangerouslySetInnerHTML={{ __html: `
            @keyframes bounce-subtle {
              0%, 100% { transform: translateY(0); }
              50% { transform: translateY(-8px); }
            }
            .animate-bounce-subtle {
              animation: bounce-subtle 2s ease-in-out infinite;
            }
            .speech-bubble::after {
              content: '';
              position: absolute;
              bottom: -15px;
              left: 50%;
              transform: translateX(-50%);
              border-width: 15px 15px 0;
              border-style: solid;
              border-color: #ff2e93 transparent transparent;
            }
          `}} />

          {introStep === "plain" ? (
            <>
              {/* Globo de Diálogo de Diago */}
              <div 
                className="relative bg-gradient-to-r from-pink-500 via-fuchsia-600 to-indigo-600 text-white px-8 py-5 rounded-[2.5rem] shadow-[0_10px_30px_rgba(255,46,147,0.3)] mb-12 max-w-[95%] speech-bubble animate-fade-in border-4 border-slate-950 z-20 cursor-pointer hover:scale-[1.02] transition-transform active:scale-95"
                onClick={triggerClickBark}
                style={{
                  transform: isBarking ? "scale(1.05)" : "none",
                  transition: "transform 0.1s ease-out"
                }}
              >
                <h1 className="text-xl sm:text-2xl font-black text-center leading-tight">
                  ¡Hola! Soy Diago y voy a ayudarte
                </h1>
              </div>

              {/* Imagen de Diago Sherlock */}
              <div 
                className="relative w-64 h-64 sm:w-72 sm:h-72 mb-10 animate-bounce-subtle cursor-pointer select-none"
                onClick={triggerClickBark}
              >
                <div className="absolute inset-0 bg-fuchsia-500/20 rounded-full blur-3xl opacity-50 transform scale-110"></div>
                {imageError ? (
                  <div className="relative w-full h-full rounded-full border-8 border-slate-800 bg-slate-950 flex items-center justify-center text-7xl shadow-2xl z-10 font-bold select-none text-white">
                    🕵️‍♂️🐶
                  </div>
                ) : (
                  <img 
                    src={sambayonImg} 
                    alt="Diago Detective Sherlock" 
                    onError={() => setImageError(true)}
                    referrerPolicy="no-referrer"
                    className="relative w-full h-full object-cover rounded-full border-8 border-slate-800 shadow-[0_0_35px_rgba(255,46,147,0.25)] z-10 hover:brightness-105 transition duration-150"
                  />
                )}

                {/* Bark comic rays */}
                {isBarking && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 flex items-center gap-1.5 animate-bounce z-30">
                    <span className="text-lg">🐾</span>
                    <span className="bg-gradient-to-r from-pink-500 to-fuchsia-500 text-white font-black text-[11px] uppercase tracking-wider px-3.5 py-1.5 rounded-2xl border-2 border-slate-950 shadow-md">
                      ¡Guau!
                    </span>
                    <span className="text-lg">🐾</span>
                  </div>
                )}
              </div>

              {/* Texto de Pregunta */}
              <div className="text-center mb-10 px-4">
                <p className="text-xl sm:text-2xl font-black text-slate-100 leading-snug">
                  ¿Perdiste o encontraste un compañero peludo?
                </p>
              </div>

              {/* Botón de Inicio destacado con efecto 3D */}
              <button 
                type="button"
                onClick={handleStartDressingUp}
                className="w-full max-w-xs bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 hover:brightness-110 active:scale-95 transition-all duration-200 text-white font-black py-4.5 px-8 rounded-3xl shadow-[0_8px_0_0_#9d174d] hover:shadow-[0_6px_0_0_#9d174d] active:shadow-none border-2 border-slate-950 flex items-center justify-center gap-3 text-lg group cursor-pointer shadow-[0_0_20px_rgba(255,46,147,0.3)]"
              >
                <span>Tocar para empezar</span>
                <span className="text-xl group-hover:rotate-12 transition-transform">🐾</span>
              </button>
            </>
          ) : (
            /* Dressing up Transition Block */
            <div className="space-y-6 py-12 animate-fade-in text-center">
              <div className="relative w-32 h-32 mx-auto">
                <div className="absolute inset-0 bg-fuchsia-500/30 rounded-full blur-xl animate-ping" />
                <div className="w-32 h-32 rounded-full border-4 border-fuchsia-500 border-t-cyan-400 animate-spin flex items-center justify-center bg-slate-950 text-4xl select-none shadow-[0_0_25px_rgba(255,46,147,0.4)]">
                  🕵️‍♂️🔎
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-white text-lg font-black tracking-wide animate-pulse uppercase flex items-center justify-center gap-2 font-display">
                  🕵️‍♂️ ¡Vistiéndose de Detective!
                </h3>
                <p className="text-cyan-400 text-xs font-black tracking-widest uppercase animate-bounce duration-1000">
                  Acomodando el abrigo y la súper lupa... 🔎🐾
                </p>
              </div>
            </div>
          )}

        </div>
      )}

      {/* --------------------------------------------------------
          STEP 3: ACTIVE GAMEFLOW (SCANNING PREVIEW & CHOICES)
          -------------------------------------------------------- */}
      {introStep === "ready" && (
        <>
          {/* Floating sound notification pill to invite users */}
          {!audioStarted && (
            <div className="absolute top-6 mx-auto bg-white/15 hover:bg-white/20 text-[10px] text-slate-200 font-extrabold px-4 py-1.5 rounded-full border border-white/20 tracking-wide backdrop-blur-sm animate-bounce cursor-pointer flex items-center gap-1.5 z-40">
              <span>🔊</span> Toca la pantalla para activar sonido
            </div>
          )}

          {/* ========================================================
              PHASE 1: THE SCANNING SCAN PREVIEW STAGE
              ======================================================== */}
          {!showGuide ? (
        <div className="max-w-xl w-full text-center flex flex-col items-center relative z-10 my-auto">
          
          {/* Scanning Box Container */}
          <div className="relative w-full h-56 bg-slate-900/40 border border-white/10 rounded-3xl overflow-visible mb-8 flex items-end px-8 pb-4 shadow-2xl backdrop-blur-md">
            
            {/* Ground guide line */}
            <div className="absolute bottom-5 left-4 right-4 h-[2px] bg-gradient-to-r from-transparent via-slate-700 to-transparent opacity-60" />

            {/* Target Paw identified coordinates */}
            <div 
              style={{ left: "54%" }}
              className="absolute bottom-6 transform -translate-x-1/2 transition-all duration-500"
            >
              <div className={`relative p-2.5 rounded-full bg-fuchsia-500/10 border transition-all duration-700 ${
                pawGlow 
                  ? "border-fuchsia-400/80 scale-110 shadow-[0_0_25px_rgba(255,46,147,0.5)]" 
                  : "border-transparent scale-90"
              }`}>
                {success && (
                  <>
                    <div className="absolute inset-0 rounded-full border-2 border-fuchsia-400 animate-ping opacity-90" />
                    <div className="absolute inset-[-10px] rounded-full border border-cyan-500/30 animate-pulse" />
                  </>
                )}

                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  viewBox="0 0 24 24" 
                  fill="currentColor" 
                  className={`w-8 h-8 transition-all duration-500 ${
                    success ? "text-fuchsia-400 scale-110" : pawGlow ? "text-fuchsia-500/70" : "text-slate-800"
                  }`}
                >
                  <circle cx="12" cy="14" r="4" />
                  <circle cx="6.5" cy="9.5" r="2" />
                  <circle cx="10" cy="6" r="2" />
                  <circle cx="14" cy="6" r="2" />
                  <circle cx="17.5" cy="9.5" r="2" />
                </svg>
              </div>
              {success && (
                <span className="absolute -top-4 left-1/2 transform -translate-x-1/2 text-[9px] bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white font-black px-2 py-0.5 rounded-md uppercase tracking-wider whitespace-nowrap animate-bounce shadow-md">
                  ¡Rastro Confirmado!
                </span>
              )}
            </div>

            {/* HARMONIOUS AND FLUID mascot image placement (bobs smoothly) */}
            <div 
              style={{ 
                left: `${dogPosition}%`,
                transition: "left 0.15s ease-out"
              }}
              className="absolute bottom-4 transform -translate-x-1/2 flex flex-col items-center overflow-visible z-30"
            >
              {/* Soft ground shadow that coordinates with walk step height */}
              <div 
                style={{
                  transform: `scaleX(${success ? 1.0 : 1.1 - (Math.abs(Math.sin(tick * 0.18)) * 8) / 30})`,
                  opacity: success ? 0.6 : 0.65 - (Math.abs(Math.sin(tick * 0.18)) * 8) / 40,
                  transition: "transform 0.1s ease-out, opacity 0.1s ease-out"
                }}
                className="absolute bottom-[-2px] left-1/2 transform -translate-x-1/2 w-14 h-2.5 bg-black/80 rounded-full blur-sm" 
              />

              <div 
                style={{
                  transform: `scale(${success ? 1.0 : 1.1 + Math.sin(tick * 0.08) * 0.03}) rotate(${success ? 0 : Math.sin(tick * 0.18) * 9}deg) translateY(${success ? 3 : -Math.abs(Math.sin(tick * 0.18)) * 8}px)`,
                  transition: "transform 0.1s ease-out"
                }}
                className="relative"
              >
                {/* 100% borderless and frame-free image of the puppy to walk naturally */}
                <div className="relative">
                  {imageError ? (
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-slate-900 border-2 border-fuchsia-500 flex items-center justify-center text-4xl shadow-lg">
                      🕵️‍♂️🐶
                    </div>
                  ) : (
                    <img 
                      src={sambayonImg} 
                      alt="Caminando buscando con la lupa" 
                      onError={() => setImageError(true)}
                      referrerPolicy="no-referrer"
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover shadow-lg" 
                    />
                  )}
                  {/* Clean magnifying lens glow accent wrapping the image natively */}
                  <div className="absolute inset-0 rounded-full border border-fuchsia-500/50 shadow-[0_0_15px_rgba(255,46,147,0.35)] pointer-events-none" />
                </div>
                {/* Lens / magnifying glass / micro badge indicator */}
                <div className="absolute -bottom-1 -right-1 bg-gradient-to-tr from-pink-500 to-fuchsia-500 text-white p-2 rounded-full text-xs font-black shadow-lg animate-pulse">
                  🕵️‍♂️🔎
                </div>
              </div>

              {/* Little cute walking paws coming out from under the dog */}
              <div className="flex gap-8 -mt-2 mb-1.5 relative z-20 justify-center w-full">
                {/* Left paw */}
                <div 
                  style={{
                    transform: `translateY(${success ? 0 : Math.sin(tick * 0.18) * 7}px) translateX(${success ? 0 : Math.cos(tick * 0.18) * 5}px)`,
                    transition: "transform 0.05s ease-out"
                  }}
                  className="bg-cyan-400 text-slate-950 rounded-full text-[12px] p-0.5 shadow-md flex items-center justify-center font-bold select-none animate-cyber-pulse"
                >
                  🐾
                </div>
                {/* Right paw */}
                <div 
                  style={{
                    transform: `translateY(${success ? 0 : -Math.sin(tick * 0.18) * 7}px) translateX(${success ? 0 : -Math.cos(tick * 0.18) * 5}px)`,
                    transition: "transform 0.05s ease-out"
                  }}
                  className="bg-cyan-400 text-slate-950 rounded-full text-[12px] p-0.5 shadow-md flex items-center justify-center font-bold select-none animate-cyber-pulse"
                >
                  🐾
                </div>
              </div>

              {/* Paw tracks trace wiggles */}
              <div className="flex gap-4 mt-1 select-none">
                <span className={`text-[10px] duration-150 transition-all ${Math.sin(tick * 0.18) > 0 ? "scale-90 opacity-20" : "scale-110 opacity-100 text-cyan-400"}`}>🐾</span>
                <span className={`text-[10px] duration-155 transition-all ${Math.sin(tick * 0.18) <= 0 ? "scale-90 opacity-20" : "scale-110 opacity-100 text-cyan-400"}`}>🐾</span>
              </div>
            </div>

            {/* Searching dots */}
            {!success && (
              <div className="absolute left-1/3 bottom-7 text-slate-500/30 text-xs tracking-widest animate-pulse">
                • • • • •
              </div>
            )}
          </div>

          {/* Core Messages */}
          <div className="space-y-4 px-2">
            <div className="inline-flex items-center gap-2 bg-fuchsia-500/10 border border-fuchsia-500/25 px-3.5 py-1.5 rounded-full shadow-md">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-fuchsia-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-fuchsia-500"></span>
              </span>
              <span className="text-[10px] sm:text-xs font-black text-fuchsia-400 uppercase tracking-widest">
                ¡Misión de Búsqueda Activa! 🐾
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl sm:text-5xl font-black font-display tracking-tight text-white leading-tight">
                ¡Bienvenidos a <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-fuchsia-400 to-cyan-400">Conectados</span>!
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm font-medium max-w-sm mx-auto leading-relaxed pt-2 opacity-90">
                La plataforma inteligente de búsqueda y protección de mascotas en tu vecindario.
              </p>
            </div>
          </div>

          {/* App Stats indicators */}
          <div className="mt-6 flex gap-2.5 text-xs justify-center flex-wrap max-w-xs mx-auto">
            <div className="bg-rose-500/10 border border-rose-500/25 px-3 py-1.5 rounded-xl flex items-center gap-1.5 backdrop-blur-sm">
              <span className="text-xs">🚨</span>
              <span className="text-[9px] sm:text-[10px] font-bold text-rose-300">
                Alertas Activas: <strong className="text-rose-400 font-black">{reportsCount}</strong>
              </span>
            </div>
            <div className="bg-cyan-500/10 border border-cyan-500/25 px-3 py-1.5 rounded-xl flex items-center gap-1.5 backdrop-blur-sm">
              <span className="text-xs">🛡️</span>
              <span className="text-[9px] sm:text-[10px] font-bold text-cyan-300">
                Mascotas en Bóveda: <strong className="text-cyan-400 font-black">{registeredCount}</strong>
              </span>
            </div>
          </div>

          {/* Subtitle updates logs */}
          <div className="mt-8 py-2 px-4 rounded-xl bg-slate-900/60 border border-slate-800/50 max-w-xs mx-auto">
            <p className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase animate-pulse">
              🔍 {subText}
            </p>
          </div>

          {/* Fast Skip Link */}
          <button
            type="button"
            onClick={() => handleSelectChoice("home")}
            className="mt-6 text-[10px] text-fuchsia-450 hover:text-cyan-400 transition-all duration-300 uppercase tracking-widest font-black flex items-center justify-center gap-1 mx-auto hover:translate-x-0.5 active:scale-95"
          >
            Ir directo a la app ➜
          </button>
        </div>
      ) : (

        // ========================================================
        // PHASE 2: INTERACTIVE GUIDANCE FROM DIAGO - "FONDO LISO"
        // ========================================================
        !diagoWelcomeAccepted ? (
          <div className="max-w-md w-full text-center flex flex-col items-center justify-center my-auto px-4 py-8 animate-fade-in font-sans">
            {/* Beautiful 3D Puppy Avatar with elegant highlight aura */}
            <div 
              style={{
                transform: `translateY(${Math.sin(tick * 0.05) * 5}px) rotate(${Math.sin(tick * 0.03) * 3}deg)`,
                transition: "transform 0.15s ease-out-in"
              }}
              className="relative mb-6"
            >
              <div className="absolute inset-0 rounded-full bg-fuchsia-500/20 blur-xl animate-pulse" />
              <div className="relative p-1.5 rounded-full bg-gradient-to-tr from-fuchsia-500 via-purple-600 to-pink-500 shadow-[0_0_40px_rgba(244,63,94,0.35)] animate-cyber-pulse">
                {imageError ? (
                  <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-slate-900 border-2 border-slate-950 flex items-center justify-center text-5xl">
                    🕵️‍♂️🐶
                  </div>
                ) : (
                  <img 
                    src={sambayonImg} 
                    className="w-32 h-32 sm:w-40 sm:h-40 rounded-full object-cover scale-102 border-2 border-slate-950" 
                    onError={() => setImageError(true)}
                    alt="Diago Detective"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <span className="absolute -bottom-2.5 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-pink-505 to-fuchsia-600 text-white text-xs font-black uppercase px-4 py-1 rounded-full shadow-lg border border-slate-950">
                DIAGO
              </span>
            </div>

            {/* Talk speech bubble */}
            <div className="w-full bg-slate-950/70 backdrop-blur-md border-2 border-fuchsia-500/30 rounded-3xl p-6 mb-7 relative shadow-[0_10px_35px_rgba(217,70,239,0.15)] text-left">
              {/* Speech bubble tip */}
              <div className="absolute top-[-11px] left-1/2 transform -translate-x-1/2 w-5 h-5 bg-slate-950 border-l-2 border-t-2 border-fuchsia-500/30 rotate-45" />
              
              <div className="relative z-10 space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-fuchsia-400 tracking-widest uppercase flex items-center gap-1.5">
                    <span>🕵️‍♂️🐶</span> Diago dice:
                  </h2>
                  {guideStep !== "welcome_intro" && (
                    <button
                      type="button"
                      onClick={() => {
                        playBarkSound();
                        if (guideStep === "select_area") setGuideStep("welcome_intro");
                        else if (guideStep === "tell_me_help") setGuideStep("select_area");
                        else if (guideStep === "choose_intent") setGuideStep("tell_me_help");
                      }}
                      className="text-[10px] text-slate-300 hover:text-cyan-400 font-extrabold flex items-center gap-1 bg-slate-900 px-2.5 py-1.5 rounded-xl border border-white/5 transition active:scale-95 cursor-pointer"
                    >
                      <span>← Volver</span>
                    </button>
                  )}
                </div>

                {guideStep === "welcome_intro" && (
                  <div className="space-y-4 animate-fade-in text-center">
                    <p className="text-white text-base sm:text-lg font-black leading-relaxed p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/20 shadow-inner">
                      Te voy a ayudar en la búsqueda.
                    </p>
                    
                    <button
                      type="button"
                      onClick={() => {
                        playBarkSound();
                        setGuideStep("select_area");
                      }}
                      className="btn-3d-rose w-full py-3.5 text-xs tracking-widest uppercase flex items-center justify-center gap-1.5"
                    >
                      <span>Siguiente Paso</span>
                      <span>➜</span>
                    </button>
                  </div>
                )}

                {guideStep === "select_area" && (
                  <div className="space-y-4 animate-fade-in">
                    <p className="text-white text-base font-black leading-snug">
                      “Selecciona un área de interés (solo recibirás notificaciones en tu radio).”
                    </p>
                    
                    {/* Inputs panel */}
                    <div className="space-y-2.5 bg-slate-950/90 p-4 rounded-2xl border border-slate-850">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">País:</label>
                          <input
                            type="text"
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            className="w-full text-xs p-2.5 bg-slate-900 border border-slate-800 text-white rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                            placeholder="Ej: Argentina"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Provincia / Estado:</label>
                          <input
                            type="text"
                            value={province}
                            onChange={(e) => setProvince(e.target.value)}
                            className="w-full text-xs p-2.5 bg-slate-900 border border-slate-800 text-white rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                            placeholder="Ej: Entre Ríos"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Ciudad / Localidad:</label>
                          <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            className="w-full text-xs p-2.5 bg-slate-900 border border-slate-800 text-white rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                            placeholder="Ej: Concordia"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Municipio / Comuna:</label>
                          <input
                            type="text"
                            value={municipality}
                            onChange={(e) => setMunicipality(e.target.value)}
                            className="w-full text-xs p-2.5 bg-slate-900 border border-slate-800 text-white rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                            placeholder="Ej: Concordia"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Barrio / Sector (Recomendado):</label>
                        <input
                          type="text"
                          value={neighborhood}
                          onChange={(e) => setNeighborhood(e.target.value)}
                          className="w-full text-xs p-2.5 bg-slate-900 border border-slate-800 text-white rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          placeholder="Ej: Barrio Centro, Villa Adela"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playBarkSound();
                        if (!country.trim() || !province.trim() || !city.trim()) {
                          alert("Por favor, completa País, Provincia y Ciudad para asegurar filtros de radio precisos.");
                          return;
                        }
                        setGuideStep("tell_me_help");
                      }}
                      className="btn-3d-sky w-full py-3.5 text-xs tracking-widest uppercase flex items-center justify-center gap-1.5"
                    >
                      <span>Siguiente ➜</span>
                    </button>
                  </div>
                )}
 
                 {guideStep === "tell_me_help" && (
                   <div className="space-y-4 animate-fade-in text-center">
                     <div className="p-4 bg-indigo-950/40 rounded-2xl border border-indigo-500/20 text-center space-y-3 shadow-inner">
                       <span className="text-3xl animate-bounce block">🐕💬</span>
                       <p className="text-white text-base sm:text-lg font-black leading-snug">
                         “Contame en qué te puedo ayudar...”
                       </p>
                       <p className="text-slate-300 text-xs font-semibold leading-relaxed">
                         En el paso que sigue, podrás elegir si quieres registrar una mascota, buscar una perdida o reportar una encontrada.
                       </p>
                     </div>
 
                     <button
                       type="button"
                       onClick={() => {
                         playBarkSound();
                         setGuideStep("choose_intent");
                       }}
                       className="btn-3d-rose w-full py-3.5 text-xs tracking-widest uppercase flex items-center justify-center gap-1.5"
                     >
                       <span>Entendido ➜</span>
                     </button>
                   </div>
                 )}
 
                 {guideStep === "choose_intent" && (
                   <div className="space-y-4 animate-fade-in">
                     <p className="text-white text-sm font-black leading-snug text-center">
                       “Elige la opción que buscas realizar hoy para ingresar:”
                     </p>
 
                     <div className="grid grid-cols-1 gap-4">
                       <button
                         type="button"
                         onClick={() => {
                           playBarkSound();
                           setSearchIntent("buscar");
                           
                           // Autotrack zone & transition instantly to lost flow
                           onSetGeographicZone({ country, province, city, municipality, neighborhood });
                           setDiagoWelcomeAccepted(true);
                           onComplete("flow-lost");
                         }}
                         className="btn-3d-rose w-full text-left p-4.5 flex items-center gap-4 group"
                       >
                         <span className="text-2xl p-2 bg-white/10 rounded-xl group-hover:scale-110 transition-transform">🔴</span>
                         <div>
                           <strong className="block text-xs font-black uppercase text-white tracking-wider">Perro Perdido</strong>
                           <span className="text-[11px] block text-rose-100/90 font-medium leading-tight">Quiero alertar y buscar a mi compañero extraviado</span>
                         </div>
                       </button>
 
                       <button
                         type="button"
                         onClick={() => {
                           playBarkSound();
                           setSearchIntent("encontrar");
 
                           // Autotrack zone & transition instantly to found flows
                           onSetGeographicZone({ country, province, city, municipality, neighborhood });
                           setDiagoWelcomeAccepted(true);
                           onComplete("flow-found");
                         }}
                         className="btn-3d-emerald w-full text-left p-4.5 flex items-center gap-4 group"
                       >
                         <span className="text-2xl p-2 bg-white/10 rounded-xl group-hover:scale-110 transition-transform">🟢</span>
                         <div>
                           <strong className="block text-xs font-black uppercase text-white tracking-wider">Perro Encontrado</strong>
                           <span className="text-[11px] block text-emerald-100/90 font-medium leading-tight">Avisté o retuve a un perrito callejero/perdido</span>
                         </div>
                       </button>
 
                       <button
                         type="button"
                         onClick={() => {
                           playBarkSound();
                           setSearchIntent("avisar");
 
                           // Autotrack zone & transition instantly to preventivo registration
                           onSetGeographicZone({ country, province, city, municipality, neighborhood });
                           setDiagoWelcomeAccepted(true);
                           onComplete("flow-register");
                         }}
                         className="btn-3d-sky w-full text-left p-4.5 flex items-center gap-4 group"
                       >
                         <span className="text-2xl p-2 bg-white/10 rounded-xl group-hover:scale-110 transition-transform">🛡️</span>
                         <div>
                           <strong className="block text-xs font-black uppercase text-white tracking-wider">Subir Preventivo</strong>
                           <span className="text-[11px] block text-sky-100/90 font-medium leading-tight">Registrar mis datos de manera segura y preventiva</span>
                         </div>
                       </button>
                     </div>
                   </div>
                 )}
               </div>
             </div>
           </div>
        ) : (
          <div className="max-w-md w-full text-center flex flex-col items-center justify-center my-auto px-2 py-4 animate-fade-in">
            {/* Beautiful 3D Puppy Avatar with elegant highlight aura and physics breath wave */}
            <div 
              style={{
                transform: `translateY(${Math.sin(tick * 0.05) * 5}px) rotate(${Math.sin(tick * 0.03) * 3}deg)`,
                transition: "transform 0.15s ease-out-in"
              }}
              className="relative mb-6"
            >
              <div className="absolute inset-0 rounded-full bg-fuchsia-500/20 blur-xl animate-pulse" />
              <div className="relative p-1.5 rounded-full bg-gradient-to-tr from-pink-500 via-purple-600 to-cyan-400 shadow-[0_0_40px_rgba(255,46,147,0.35)] animate-cyber-pulse">
                {imageError ? (
                  <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-slate-900 border-2 border-slate-950 flex items-center justify-center text-5xl">
                    🕵️‍♂️🐶
                  </div>
                ) : (
                  <img 
                    src={sambayonImg} 
                    className="w-36 h-36 sm:w-44 sm:h-44 rounded-full object-cover scale-102 border-2 border-slate-950" 
                    onError={() => setImageError(true)}
                    alt="Diago Detective"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <span className="absolute -bottom-2 right-1.5 bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-full shadow-lg border border-slate-950">
                GUÍA ACTIVO
              </span>
            </div>

            {/* Talk speech bubble */}
            <div className="w-full bg-slate-950/70 backdrop-blur-md border-2 border-fuchsia-500/30 rounded-2xl p-5 mb-7 relative shadow-[0_10px_35px_rgba(217,70,239,0.15)] text-left">
              {/* Speach bubble tip */}
              <div className="absolute top-[-11px] left-1/2 transform -translate-x-1/2 w-5 h-5 bg-slate-950 border-l-2 border-t-2 border-fuchsia-500/30 rotate-45" />
              
              <div className="relative z-10 space-y-2.5">
                <h2 className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-fuchsia-400 tracking-wide uppercase flex items-center gap-1.5">
                  <span>🕵️‍♂️🐶</span> Diago dice:
                </h2>
                <p className="text-white text-base font-black leading-snug">
                  “Dime, <span className="text-white font-extrabold underline decoration-fuchsia-400 decoration-2">¿qué situación</span> se presenta hoy?”
                </p>
                <p className="text-slate-300 text-xs font-semibold leading-relaxed">
                  Por favor elige una opción de búsqueda o protección preventiva:
                </p>
              </div>
            </div>

            {/* Action Choice Buttons */}
            <div className="w-full space-y-4">
              {/* Option 1: ENCONTRÉ (Hacia reportar hallazgo) */}
              <button
                onClick={() => handleSelectChoice("flow-found")}
                id="btn-splash-guide-found"
                className="btn-3d-emerald w-full text-left p-4.5 flex items-center gap-4 group animate-fade-in"
              >
                <div className="bg-white/10 text-white w-12 h-12 rounded-xl flex items-center justify-center text-3xl font-bold flex-shrink-0 shadow-md group-hover:scale-110 transition-transform">
                  🟢
                </div>
                <div>
                  <h4 className="text-white font-extrabold text-sm group-hover:text-cyan-200 transition-colors">
                    Encontré a un compañero
                  </h4>
                  <p className="text-[11px] text-emerald-100 font-medium mt-0.5 leading-tight">
                    Vi o recogí una mascota perdida y quiero reportarla en el mapa.
                  </p>
                </div>
              </button>

              {/* Option 2: PERDÍ (Hacia iniciar búsqueda) */}
              <button
                onClick={() => handleSelectChoice("flow-lost")}
                id="btn-splash-guide-lost"
                className="btn-3d-rose w-full text-left p-4.5 flex items-center gap-4 group animate-fade-in"
              >
                <div className="bg-white/10 text-white w-12 h-12 rounded-xl flex items-center justify-center text-3xl font-bold flex-shrink-0 shadow-md group-hover:scale-110 transition-transform">
                  🔴
                </div>
                <div>
                  <h4 className="text-white font-extrabold text-sm group-hover:text-pink-200 transition-colors">
                    Perdí a un compañero
                  </h4>
                  <p className="text-[11px] text-rose-100 font-medium mt-0.5 leading-tight">
                    Busco a mi mascota y quiero crear una alerta inmediata.
                  </p>
                </div>
              </button>

              {/* Option 3: REGISTRO PREVENTIVO */}
              <button
                onClick={() => handleSelectChoice("flow-register")}
                id="btn-splash-guide-register"
                className="btn-3d-sky w-full text-left p-4.5 flex items-center gap-4 group animate-fade-in"
              >
                <div className="bg-white/10 text-white w-12 h-12 rounded-xl flex items-center justify-center text-3xl font-bold flex-shrink-0 shadow-md group-hover:scale-110 transition-transform border border-white/5">
                  🛡️
                </div>
                <div>
                  <h4 className="text-white font-extrabold text-sm group-hover:text-cyan-200 transition-colors">
                    Registrar preventivamente a mi perro
                  </h4>
                  <p className="text-[11px] text-sky-100 font-medium mt-0.5 leading-tight">
                    Guardarlo privadamente por prevención por si se extravía.
                  </p>
                </div>
              </button>

              {/* Option 4: SOLO EXPLORAR */}
              <button
                onClick={() => handleSelectChoice("home")}
                id="btn-splash-guide-explore"
                className="btn-3d-slate w-full text-center py-3 rounded-2xl animate-fade-in"
              >
                <span className="text-xs text-slate-100 font-black flex items-center justify-center gap-1.5 uppercase tracking-wider">
                  🗺️ Solo quiero explorar el mapa
                </span>
              </button>
            </div>

            {/* Little footer */}
            <p className="text-[10px] text-slate-500 mt-8 font-mono">
              Conectados 🕵️‍♂️ • Tecnología y Solidaridad Vecinal
            </p>
          </div>
        )
      )}
        </>
      )}
    </div>
  );
}
