import React, { useState, useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import { PetReport, Location } from "../types";
import MapView from "./MapView";

const sambayonImg = new URL("../assets/images/sambayon_detective_1781547355557.jpg", import.meta.url).href;

interface PetReportFormProps {
  selectedLocation: Location | null;
  onSelectMapLocation: (loc: Location) => void;
  onSuccess: (result: { report: PetReport; matchFound: boolean; matchDetail: any }) => void;
  onCancel: () => void;
  initialType?: "lost" | "found" | null;
}

export default function PetReportForm({
  selectedLocation,
  onSelectMapLocation,
  onSuccess,
  onCancel,
  initialType = null
}: PetReportFormProps) {
  // We determine the mode: "found" (Encontré) vs "lost" (Perdí)
  const [reportType, setReportType] = useState<'lost' | 'found' | null>(initialType);
  const [step, setStep] = useState<number>(1);
  const [petType, setPetType] = useState<'dog' | 'cat' | 'other'>("dog");
  const [size, setSize] = useState<'small' | 'medium' | 'large'>("medium");
  const [color, setColor] = useState("");
  const [gender, setGender] = useState<'macho' | 'hembra' | 'desconocido'>("macho");
  const [description, setDescription] = useState("");
  const [name, setName] = useState(""); // optional for found, required for lost
  const [hour, setHour] = useState("");
  const [date, setDate] = useState("");
  const [contactInfo, setContactInfo] = useState(() => {
    return localStorage.getItem("conectados_user_contact") || "";
  });
  const [communityReports, setCommunityReports] = useState<PetReport[]>([]);

  // Persistent user contact detail caching
  useEffect(() => {
    if (contactInfo) {
      localStorage.setItem("conectados_user_contact", contactInfo);
    }
  }, [contactInfo]);
  
  // Custom Diago overlays states
  const [showStepGuide, setShowStepGuide] = useState(true);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [successDataRef, setSuccessDataRef] = useState<any>(null);

  // Auto-show guide on step or flow change
  useEffect(() => {
    setShowStepGuide(true);
  }, [step, reportType]);
  
  // Photo states
  const [image, setImage] = useState<string>("");
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [showCameraPrePrompt, setShowCameraPrePrompt] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isFrozen, setIsFrozen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Fetch community reports for local step map representation
  useEffect(() => {
    if (step === 2) {
      fetch("/api/reports")
        .then((res) => res.json())
        .then((data) => setCommunityReports(data || []))
        .catch((err) => console.error("Error fetching map reference points", err));
    }
  }, [step]);

  // Set default hours
  useEffect(() => {
    const now = new Date();
    setDate(now.toISOString().split("T")[0]);
    setHour(now.toTimeString().split(" ")[0].slice(0, 5));
  }, []);

  // Set initial state from prop if set
  useEffect(() => {
    if (initialType) {
      setReportType(initialType);
      setStep(1); // Reset to first step of that mode
    }
  }, [initialType]);

  // Clean stream on unmount & bind live stream to video element when it mounts
  useEffect(() => {
    if (cameraStream && videoRef.current) {
      try {
        videoRef.current.srcObject = cameraStream;
        videoRef.current.play().catch((err) => console.warn("Video play was interrupted:", err));
      } catch (e) {
        console.error("Failed to assign stream to video:", e);
      }
    }
  }, [cameraStream, isCameraActive, step]);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  const [detectingGPS, setDetectingGPS] = useState(false);

  const handleGPSDetect = () => {
    if (!navigator.geolocation) {
      alert("La geolocalización no está soportada por tu navegador.");
      return;
    }
    setDetectingGPS(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`)
          .then((res) => res.json())
          .then((data) => {
            const addressText = data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
            onSelectMapLocation({
              lat: latitude,
              lng: longitude,
              address: addressText,
            });
            setDetectingGPS(false);
          })
          .catch(() => {
            onSelectMapLocation({
              lat: latitude,
              lng: longitude,
              address: `Dirección GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`,
            });
            setDetectingGPS(false);
          });
      },
      (error) => {
        console.error("Geolocation error details:", error);
        alert("No se pudo obtener la ubicación GPS de tu celular o navegador. Asegúrate de otorgar permisos de ubicación.");
        setDetectingGPS(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Start Real Web Camera stream (wrapped in a Spanish explanation before browser popup)
  const startCamera = async (force: boolean = false) => {
    if (!force) {
      setShowCameraPrePrompt(true);
      return;
    }
    setShowCameraPrePrompt(false);
    setIsFrozen(false);
    setImage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" }, 
        audio: false 
      });
      setCameraStream(stream);
      setIsCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.warn("Camera fallback triggered due to iframe or hardware limits:", err);
      // Fallback: Simulate camera view actively
      setIsCameraActive(true);
    }
  };

  // Stop camera stream
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  // Capture Photo (Freeze frame)
  const capturePhoto = () => {
    if (isFrozen) {
      // IF already frozen, "Tomar otra foto" was clicked!
      // This resets everything back to live capture
      setIsFrozen(false);
      setImage("");
      if (cameraStream) {
        if (videoRef.current) {
          videoRef.current.play();
        }
      } else {
        startCamera();
      }
      return;
    }

    // Try capturing from webcam video track
    if (cameraStream && videoRef.current && canvasRef.current) {
      const v = videoRef.current;
      const c = canvasRef.current;
      c.width = v.videoWidth || 640;
      c.height = v.videoHeight || 480;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.drawImage(v, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL("image/jpeg");
        setImage(dataUrl);
        setIsFrozen(true);
        v.pause();
      }
    } else {
      // High-Fidelity Mock Illustration capture fallback
      const randomId = Math.floor(Math.random() * 10) + 1;
      const mockPics = [
        `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="%23FEF3C7"/><circle cx="50" cy="50" r="30" fill="%23D97706"/><circle cx="43" cy="46" r="3" fill="white"/><circle cx="57" cy="46" r="3" fill="white"/><ellipse cx="50" cy="54" rx="7" ry="4" fill="black"/><path d="M 45,68 Q 50,74 55,68" stroke="black" stroke-width="2" fill="none"/></svg>`,
        `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="%23E0F2FE"/><circle cx="50" cy="50" r="30" fill="%230284C7"/><circle cx="43" cy="46" r="3" fill="white"/><circle cx="57" cy="46" r="3" fill="white"/><ellipse cx="50" cy="54" rx="7" ry="4" fill="black"/><path d="M 45,68 Q 50,74 55,68" stroke="white" stroke-width="2" fill="none"/></svg>`,
        `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="%23FEE2E2"/><circle cx="50" cy="50" r="30" fill="%23DC2626"/><circle cx="43" cy="46" r="3" fill="white"/><circle cx="57" cy="46" r="3" fill="white"/><ellipse cx="50" cy="54" rx="7" ry="4" fill="black"/></svg>`
      ];
      setImage(mockPics[randomId % mockPics.length]);
      setIsFrozen(true);
    }
  };

  // Upload custom file from gallery
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    stopCamera();
    setIsFrozen(true);

    const reader = new FileReader();
    reader.onloadend = () => {
      setImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleNext = () => {
    // All form fields are 100% optional! We set fallback values for blank inputs to prevent blocking.
    if (reportType === "found") {
      // Flow "Encontré" (Paso 1: Foto opcional)
      if (step === 1) {
        if (!image) {
          // Beautiful default vector placeholder
          setImage(`data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="%23FEF3C7"/><circle cx="50" cy="50" r="30" fill="%23D97706"/><circle cx="43" cy="46" r="3" fill="white"/><circle cx="57" cy="46" r="3" fill="white"/></svg>`);
        }
        setStep(2);
        return;
      }

      // Paso 2: Ubicación en mapa (opcional)
      if (step === 2) {
        if (!selectedLocation) {
          onSelectMapLocation({
            lat: -31.4011,
            lng: -58.0197,
            address: "Concordia, Entre Ríos, Argentina (Ubicación por defecto)"
          });
        }
        setStep(3);
        return;
      }

      // Paso 3: Detalles y contacto
      if (step === 3) {
        if (!color.trim()) {
          setColor("Color mixto");
        }
        if (!contactInfo.trim()) {
          setContactInfo("Contacto vecinal / Comunicarse con Conectados");
        }
        submitReport();
      }
    } else {
      // Flow "Perdí" (Paso 1: Información general)
      if (step === 1) {
        if (!name.trim()) {
          setName("Mascota sin nombre");
        }
        if (!color.trim()) {
          setColor("Color mixto");
        }
        setStep(2);
        return;
      }

      // Paso 2: Mapa
      if (step === 2) {
        if (!selectedLocation) {
          onSelectMapLocation({
            lat: -31.4011,
            lng: -58.0197,
            address: "Concordia, Entre Ríos, Argentina (Ubicación por defecto)"
          });
        }
        setStep(3);
        return;
      }

      // Paso 3: Contacto y foto (opcional)
      if (step === 3) {
        if (!contactInfo.trim()) {
          setContactInfo("Contacto vecinal / Comunicarse con Conectados");
        }
        submitReport();
      }
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(prev => prev - 1);
    } else {
      stopCamera();
      onCancel(); // Returns to main selector
    }
  };

  const submitReport = async () => {
    setSubmitting(true);
    
    // Assign a lovely default vector placeholder if photo is missing (fully optional)
    let finalPhoto = image;
    if (!finalPhoto) {
      finalPhoto = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="%23CD853F" fill="none" stroke-width="2"><circle cx="60" cy="50" r="24"/><path d="M30 100 C 30 75, 90 75, 90 100" /><circle cx="52" cy="46" r="2" fill="%23000"/><circle cx="68" cy="46" r="2" fill="%23000"/></svg>`;
    }

    const finalName = name.trim() || "Mascota Anónima";
    const finalColor = color.trim() || "Color mixto";
    const finalContact = contactInfo.trim() || "Contacto vecinal / Conectados";
    const finalLocation = selectedLocation || { lat: -31.4011, lng: -58.0197, address: "Concordia, Entre Ríos, Argentina (Ubicación auto-centrada)" };

    const reportData = {
      type: reportType,
      petType,
      size,
      color: finalColor,
      gender,
      description: description || `Mascota de nombre ${finalName}, de color ${finalColor}.`,
      hour: hour || "12:00",
      date: date || new Date().toISOString().split("T")[0],
      contactInfo: finalContact,
      location: finalLocation,
      image: finalPhoto,
      name: finalName
    };

    if (!navigator.onLine) {
      stopCamera();
      const existing = localStorage.getItem("offlineReports");
      const list = existing ? JSON.parse(existing) : [];
      list.push(reportData);
      localStorage.setItem("offlineReports", JSON.stringify(list));
      
      // Fire celebration!
      confetti({
        particleCount: 160,
        spread: 90,
        origin: { y: 0.6 }
      });
      
      // Set offline success state with custom message triggers
      const localResult = {
        id: "offline-" + Date.now(),
        ...reportData,
        createdAt: new Date().toISOString(),
        offlinePending: true
      };
      
      setSuccessDataRef(localResult);
      setShowSuccessOverlay(true);
      setSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reportData)
      });

      if (response.ok) {
        stopCamera();
        const result = await response.json();
        
        // Fire celebration!
        confetti({
          particleCount: 160,
          spread: 90,
          origin: { y: 0.6 }
        });
        
        setSuccessDataRef(result);
        setShowSuccessOverlay(true);
      } else {
        alert("Fallo al registrar la alerta.");
      }
    } catch (err) {
      console.warn("Connection issue occurred, queueing report offline:", err);
      // Fallback: save offline if fetch fails halfway
      stopCamera();
      const existing = localStorage.getItem("offlineReports");
      const list = existing ? JSON.parse(existing) : [];
      list.push(reportData);
      localStorage.setItem("offlineReports", JSON.stringify(list));
      
      confetti({
         particleCount: 160,
         spread: 90,
         origin: { y: 0.6 }
      });
      
      const localResult = {
        id: "offline-" + Date.now(),
        ...reportData,
        createdAt: new Date().toISOString(),
        offlinePending: true
      };
      
      setSuccessDataRef(localResult);
      setShowSuccessOverlay(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (!reportType) return null;

  // Determine guides metadata
  let guideTitle = "";
  let guideText = "";
  let guideIcon = "🕵️‍♂️🐶";

  if (reportType === "found") {
    if (step === 1) {
      guideTitle = "Paso 1: Captura de Foto 📸";
      guideText = "¡Gracias por ayudar! Primero, saca una foto clara de la mascota encontrada con tu cámara o sube un archivo de tu biblioteca.\n\nEsto servirá para compararla inmediatamente con las fotos del vecindario.";
      guideIcon = "📸";
    } else if (step === 2) {
      guideTitle = "Paso 2: Punto de Encuentro 🗺️";
      guideText = "¡Excelente foto! Ahora te pido que toques en el mapa el lugar aproximado donde la viste o la retuviste.\n\nEsto creará un pin de alerta geolocalizado en tiempo real para todos los dueños del sector.";
      guideIcon = "🗺️";
    } else if (step === 3) {
      guideTitle = "Paso 3: Rasgos Clave 📝";
      guideText = "¡Ubicación registrada! Por último, indícanos detalles como su tamaño, especie y un número de contacto.\n\nAl terminar de rellenar esto, daremos de alta el reporte comunitariamente.";
      guideIcon = "📝";
    }
  } else {
    // lost
    if (step === 1) {
      guideTitle = "Paso 1: Perfil de tu Mascota 🔴";
      guideText = "¡Lo siento mucho! Nos pondremos en marcha ya mismo.\n\nDetalla el nombre de tu mascota, su especie, tamaño y una foto para poder generar el afiche de búsqueda inmediata.";
      guideIcon = "🐕";
    } else if (step === 2) {
      guideTitle = "Paso 2: Última vez visto 🗺️";
      guideText = "¡Perfil listo! Ahora selecciona en el mapa dónde se perdió o fue vista por última vez.\n\nSe delimitará un cuadrante de búsqueda y se activarán los radares de vecinos cercanos.";
      guideIcon = "🗺️";
    } else if (step === 3) {
      guideTitle = "Paso 3: Contacto Urgente 📞";
      guideText = "¡Solo falta un detalle! Registra tu número de contacto para que cualquiera que la aviste te avise de forma directa.\n\nAl confirmar, se subirá con éxito y se activará la alerta comunitaria general.";
      guideIcon = "📞";
    }
  }

  if (showSuccessOverlay) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center max-w-md mx-auto items-center justify-center flex flex-col py-10 animate-fade-in text-slate-100 font-sans shadow-2xl my-6">
        {/* Animated celebration aura */}
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-emerald-500/20 blur-2xl animate-pulse" />
          <div className="relative w-36 h-36 rounded-full bg-gradient-to-tr from-pink-500 via-fuchsia-500 to-emerald-500 p-1 bg-white shadow-xl flex items-center justify-center border-4 border-slate-950">
            <img 
              src={sambayonImg} 
              className="w-full h-full object-cover rounded-full" 
              alt="Diago Detective"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="absolute -bottom-2 right-1.5 bg-emerald-500 text-slate-950 text-xs font-black uppercase px-3 py-1 rounded-full shadow-lg border border-slate-950 animate-bounce">
            ¡LOGRADO!
          </span>
        </div>

        {successDataRef?.offlinePending ? (
          <>
            <h3 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-fuchsia-400 mb-2">¡Guardado Offline!</h3>
            <p className="text-sm font-semibold text-fuchsia-450 mb-4 flex items-center justify-center gap-1.5 animate-pulse">
              <span>📡</span> Sincronización Pendiente 🕵️‍♂️🐶
            </p>

            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4.5 text-left text-xs mb-6 space-y-3.5 w-full">
              <p className="text-slate-300 font-medium leading-relaxed">
                ¡Tu foto y reporte han quedado guardados de forma 100% segura en tu celular! Se publicarán automáticamente en el mapa e informes de <strong>Conectados</strong> sin que tengas que hacer nada cuando tu señal de internet retorne.
              </p>
              <div className="p-3 bg-purple-950/40 border border-fuchsia-500/20 rounded-xl text-fuchsia-300 font-bold space-y-1">
                <span className="block text-[10px] uppercase font-mono text-fuchsia-400">Detalle Desconectado:</span>
                <p className="text-xs">📍 {selectedLocation?.address || "Ubicación Georreferenciada (Offline)"}</p>
                <p className="text-xs">🏷️ Tipo: {reportType === "found" ? "Mascota Encontrada 🟢" : "Mascota Perdida 🔴"}</p>
              </div>
            </div>
          </>
        ) : (
          <>
            <h3 className="text-2xl font-black text-white mb-2">¡Reporte Enviado!</h3>
            <p className="text-sm font-semibold text-emerald-400 mb-4 flex items-center justify-center gap-1.5">
              <span>🛡️</span> Radar de Diago Activado 🕵️‍♂️🐶
            </p>

            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4.5 text-left text-xs mb-6 space-y-3.5 w-full">
              <p className="text-slate-300 font-medium leading-relaxed">
                Hemos subido tu reporte a la red vecinal de <strong>Conectados</strong>. Se ha generado un afiche digital de búsqueda instantánea y un pin interactivo en nuestro mapa.
              </p>
              <div className="p-3 bg-emerald-950/40 border border-emerald-500/20 rounded-xl text-emerald-300 font-bold space-y-1">
                <span className="block text-[10px] uppercase font-mono text-emerald-400">Detalle del Registro:</span>
                <p className="text-xs">📍 {selectedLocation?.address || "Ubicación Georreferenciada"}</p>
                <p className="text-xs">🏷️ Tipo: {reportType === "found" ? "Mascota Encontrada 🟢" : "Mascota Perdida 🔴"}</p>
              </div>
            </div>
          </>
        )}

        <button
          onClick={() => {
            if (successDataRef) {
              onSuccess(successDataRef);
            }
          }}
          className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-500 text-slate-950 font-black text-sm uppercase tracking-widest rounded-2xl shadow-xl transition-all duration-200 transform hover:scale-[1.01] active:scale-95"
        >
          Ver en el Mapa
        </button>
      </div>
    );
  }

  if (showStepGuide) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center max-w-md mx-auto items-center justify-center flex flex-col py-8 animate-fade-in text-slate-100 font-sans shadow-2xl relative my-6">
        {/* Animated Diago Guide Header */}
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-fuchsia-500/20 blur-xl animate-pulse" />
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-tr from-pink-500 via-purple-600 to-cyan-400 shadow-[0_0_20px_rgba(255,46,147,0.3)] animate-cyber-pulse p-1 shadow-lg flex items-center justify-center border-4 border-slate-950">
            <img 
              src={sambayonImg} 
              className="w-full h-full object-cover rounded-full" 
              alt="Diago Detective"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full shadow-md border border-slate-950 whitespace-nowrap">
            DIAGO DETECTIVE
          </span>
        </div>

        <div className="space-y-3.5 w-full">
          <span className="text-3xl inline-block mt-1">{guideIcon}</span>
          <h3 className="text-xl font-black text-white tracking-tight">{guideTitle}</h3>
          
          <div className="bg-slate-950/85 border border-slate-800 rounded-2xl p-5 text-left text-xs leading-relaxed space-y-2.5 text-slate-300">
            <h4 className="font-extrabold text-fuchsia-400 text-xs tracking-wider uppercase">🕵️‍♂️🐶 Diago te aconseja:</h4>
            {guideText.split("\n\n").map((para, idx) => (
              <p key={idx} className="font-semibold text-slate-300 leading-relaxed">
                {para}
              </p>
            ))}
          </div>
        </div>

        <button
          onClick={() => {
            // Play a friendly synthesized pitch sequence on click
            try {
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = audioCtx.createOscillator();
              const gain = audioCtx.createGain();
              osc.connect(gain);
              gain.connect(audioCtx.destination);
              osc.type = "sine";
              osc.frequency.setValueAtTime(320, audioCtx.currentTime);
              osc.frequency.exponentialRampToValueAtTime(140, audioCtx.currentTime + 0.15);
              gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
              gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
              osc.start();
              osc.stop(audioCtx.currentTime + 0.15);
            } catch (e) {
              // ignore safe context issues
            }
            setShowStepGuide(false);
          }}
          className="w-full mt-7 py-4 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all duration-200 transform hover:scale-[1.01] active:scale-95"
        >
          ¡Entendido! Empezar Paso
        </button>
      </div>
    );
  }

  return (
    <div id="pet-report-step-form" className="bg-slate-900 text-slate-100 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden font-sans max-w-xl mx-auto">
      
      {/* App Header with prominent arrow to go back */}
      <div className="bg-slate-950 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
        <button
          onClick={handleBack}
          type="button"
          className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-2 rounded-xl transition"
        >
          ← Volver atrás
        </button>
        <span className="text-[11px] font-mono uppercase bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20 px-2.5 py-1 rounded-lg">
          Paso {step} de 3
        </span>
      </div>

      <div className="p-6">
        {/* =========================================
            PATH A: ENCONTRÉ UNA MASCOTA (FOUND)
            ========================================= */}
        {reportType === "found" && (
          <div className="space-y-6">
            
            {/* Found - Step 1: Camera and Photo compulsory */}
            {step === 1 && (
              <div className="space-y-5 animate-fade-in">
                <div className="text-center">
                  <span className="text-3xl">📷</span>
                  <h3 className="text-lg font-black text-white mt-2">¡Excelente! Primero subamos la foto</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Toma una captura o sube una imagen de la mascota encontrada. Nuestra Inteligencia Artificial la contrastará preventivamente con los dueños del sector.
                  </p>
                </div>

                {/* Simulated / Real Video view box */}
                <div className="relative w-full aspect-video bg-slate-955 rounded-2xl overflow-hidden border border-slate-800 flex flex-col items-center justify-center text-white shadow-inner">
                  {image ? (
                    <div className="absolute inset-0 w-full h-full bg-slate-900 flex items-center justify-center">
                      <img src={image} alt="Taken Capture" className="w-full h-full object-contain" />
                      <div className="absolute top-3 right-3 bg-emerald-600 text-white text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md shadow-lg flex items-center gap-1">
                        <span>✓</span> Foto Lista
                      </div>
                    </div>
                  ) : isCameraActive ? (
                    cameraStream ? (
                      <video 
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      /* Gorgeous Active Camera Radar Mock */
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
                        <div className="w-16 h-16 rounded-full border-4 border-fuchsia-500/30 border-t-fuchsia-500 animate-spin flex items-center justify-center mb-3">
                          <span className="text-xl animate-pulse">🕵️‍♂️</span>
                        </div>
                        <p className="text-xs font-bold text-fuchsia-400 animate-pulse">LENTE DIGITAL DETECTIVE ACTIVO</p>
                        <p className="text-[10px] text-slate-400 mt-1">Simulador de cámara alta fidelidad en marcha</p>
                        <span className="absolute bottom-2 text-[9px] text-slate-550">Haz clic en "Capturar Foto en Vivo" para tomar la captura</span>
                      </div>
                    )
                  ) : (
                    <div className="text-center p-6 space-y-2">
                       <span className="text-4xl text-slate-700 block">📹</span>
                       <p className="text-xs text-slate-400 font-medium">Lente buscador apagado</p>
                       <p className="text-[10px] text-slate-550">Selecciona una de las opciones de abajo para tomar o subir una foto</p>
                    </div>
                  )}

                  {/* Canvas for processing */}
                  <canvas ref={canvasRef} className="hidden" />
                </div>

                {/* Camera / Upload Actions Control */}
                <div className="flex flex-col sm:flex-row gap-2.5 justify-center max-w-md mx-auto">
                  {image ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        setImage("");
                        setIsFrozen(false);
                      }}
                       className="w-full px-5 py-3.5 bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/30 text-rose-300 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition"
                    >
                      <span>🗑️</span> Quitar / Tomar otra foto
                    </button>
                  ) : (
                    <>
                      {/* Interactive In-App Camera Button */}
                      <button
                        type="button"
                        onClick={isCameraActive ? capturePhoto : startCamera}
                        className={`w-full px-5 py-3.5 rounded-2xl text-xs font-black flex items-center justify-center gap-2.5 shadow-md active:scale-95 transition-all duration-200 ${
                          isCameraActive
                            ? "bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white animate-pulse font-black"
                            : "bg-emerald-600 hover:bg-emerald-700 text-white"
                        }`}
                      >
                        <span>📸</span>
                        <span>
                          {isCameraActive ? "Capturar Foto" : "Activar Cámara"}
                        </span>
                      </button>

                      {/* Standard gallery select */}
                      <div className="relative w-full">
                        <button
                          type="button"
                          className="w-full px-5 py-3.5 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-200 rounded-2xl text-xs font-black flex items-center justify-center gap-2 active:scale-95 transition-all duration-200"
                        >
                          <span>📁</span> Subir de Galería
                        </button>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                        />
                      </div>
                    </>
                  )}
                </div>

                {image && (
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs text-center font-semibold animate-fade-in">
                    🎉 ¡Foto capturada correctamente! Presiona "Siguiente Paso" para ubicarla en el mapa.
                  </div>
                )}
              </div>
            )}

            {/* Found - Step 2: Location Setter */}
            {step === 2 && (
              <div className="space-y-4 animate-fade-in text-left font-sans" id="step-location-found">
                <div className="text-center">
                  <span className="text-3xl">🗺️</span>
                  <h3 className="text-lg font-black text-white mt-2">¿Dónde lo encontraste?</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Usa el mapa interactivo de abajo para fijar el pin de ubicación exacta, o escribe la dirección manualmente.
                  </p>
                </div>

                {/* Direct fully interactive Map embedded inside the step */}
                <div className="h-[250px] rounded-2xl overflow-hidden border border-slate-800 shadow-md relative mt-1 bg-slate-950">
                  <MapView
                    reports={communityReports}
                    selectedLocation={selectedLocation}
                    onSelectLocation={onSelectMapLocation}
                  />
                </div>

                {/* Editable/Manual text backup input - fully customizable! */}
                <div className="space-y-1.5 text-left">
                  <label htmlFor="manual-address-input-found" id="label-address-found" className="block text-xs font-bold text-slate-400">
                    Dirección del Hallazgo o Avistamiento *
                  </label>
                  <input
                    type="text"
                    id="manual-address-input-found"
                    required
                    placeholder="Ej. Providencia 456, Santiago"
                    value={selectedLocation ? selectedLocation.address : ""}
                    onChange={(e) => {
                      const text = e.target.value;
                      onSelectMapLocation({
                        lat: selectedLocation ? selectedLocation.lat : -33.4372,
                        lng: selectedLocation ? selectedLocation.lng : -70.6506,
                        address: text
                      });
                    }}
                    className="w-full text-xs p-3 bg-slate-950 border border-slate-800 rounded-xl focus:ring-2 focus:ring-pink-500 font-sans text-slate-100"
                  />
                  <p className="text-[10px] text-slate-500 font-medium">Puedes editar o ingresar manualmente la dirección si no se autodetecta.</p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="text-left">
                    <label htmlFor="date-input-found" id="label-date-found" className="block text-[11px] font-extrabold text-slate-450 uppercase mb-1">Fecha</label>
                    <input 
                      type="date"
                      id="date-input-found"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full text-xs p-3 border border-slate-805 rounded-xl bg-slate-950 text-slate-100"
                    />
                  </div>
                  <div className="text-left">
                    <label htmlFor="time-input-found" id="label-time-found" className="block text-[11px] font-extrabold text-slate-455 uppercase mb-1">Hora aproximada</label>
                    <input 
                      type="time"
                      id="time-input-found"
                      value={hour}
                      onChange={(e) => setHour(e.target.value)}
                      className="w-full text-xs p-3 border border-slate-805 rounded-xl bg-slate-955 text-slate-100"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Found - Step 3: Details & Contact */}
            {step === 3 && (
              <div className="space-y-4 animate-fade-in text-left">
                <div className="text-center">
                  <span className="text-3xl">📝</span>
                  <h3 className="text-lg font-black text-white mt-2">Detalles finales de ayuda</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Por favor dinos detalles básicos para agilizar la comparación inteligente.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Especie</label>
                    <select
                      value={petType}
                      onChange={(e) => setPetType(e.target.value as any)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white"
                    >
                      <option value="dog">🐶 Perro</option>
                      <option value="cat">🐱 Gato</option>
                      <option value="other">🐾 Otro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Color prevalente (Opcional)</label>
                    <input
                      type="text"
                      placeholder="Ej: Negro con blanco"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Tamaño</label>
                    <select
                      value={size}
                      onChange={(e) => setSize(e.target.value as any)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white"
                    >
                      <option value="small">Pequeño</option>
                      <option value="medium">Mediano</option>
                      <option value="large">Grande</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Género</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white"
                    >
                      <option value="macho">♂️ Macho</option>
                      <option value="hembra">♀️ Hembra</option>
                      <option value="desconocido">❓ No sé</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Tus datos de Contacto (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Ej: Ana Maria +56 9 1234 5678"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Se publicará con la alerta para que el dueño te contacte.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Comportamiento / Estado (opcional)</label>
                  <textarea
                    rows={2}
                    placeholder="Ej. Lleva collar rojo, es muy dócil, está asustado en una plaza..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white resize-none"
                  />
                </div>
              </div>
            )}

          </div>
        )}

        {/* =========================================
            PATH B: PERDÍ MI MASCOTA (LOST)
            ========================================= */}
        {reportType === "lost" && (
          <div className="space-y-6">
            
            {/* Lost - Step 1: Pet Core info + Optional photo */}
            {step === 1 && (
              <div className="space-y-4 animate-fade-in text-left">
                <div className="text-center">
                  <span className="text-3xl">😞🐾</span>
                  <h3 className="text-lg font-black text-white mt-2">¿A quién estamos buscando?</h3>
                  <p className="text-xs text-slate-400 mt-1 font-medium">
                    Cuéntanos sobre tu mascota querida para dar alerta vecinal instantánea.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-left">
                  <div>
                    <label htmlFor="input-lost-pet-name" id="lbl-lost-pet-name" className="block text-xs font-bold text-slate-400 mb-1">Nombre mascota (Opcional)</label>
                    <input
                      type="text"
                      id="input-lost-pet-name"
                      placeholder="Ej: Max, Luna"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 focus:ring-2 focus:ring-indigo-500 text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="select-lost-pet-type" id="lbl-lost-pet-type" className="block text-xs font-bold text-slate-400 mb-1">Especie Mascota</label>
                    <select
                      id="select-lost-pet-type"
                      value={petType}
                      onChange={(e) => setPetType(e.target.value as any)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white"
                    >
                      <option value="dog">🐶 Perro</option>
                      <option value="cat">🐱 Gato</option>
                      <option value="other">🐾 Otro</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-left">
                  <div>
                    <label htmlFor="input-lost-pet-color" id="lbl-lost-pet-color" className="block text-xs font-bold text-slate-400 mb-1">Color prevalente (Opcional)</label>
                    <input
                      type="text"
                      id="input-lost-pet-color"
                      placeholder="Ej: Crema con negro"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 focus:ring-2 focus:ring-indigo-500 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Tamaño habitual</label>
                    <select
                      value={size}
                      onChange={(e) => setSize(e.target.value as any)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white"
                    >
                      <option value="small">Pequeño</option>
                      <option value="medium">Mediano</option>
                      <option value="large">Grande</option>
                    </select>
                  </div>
                </div>

                {/* Optional Photo Attachment */}
                <div className="space-y-2 pt-2 text-left">
                  <label className="block text-xs font-bold text-slate-350">Foto de tu mascota (Opcional, muy recomendada)</label>

                  {/* Camera view screen for Path B if camera is active */}
                  {isCameraActive && !image && (
                    <div className="relative w-full aspect-video bg-slate-955 rounded-2xl overflow-hidden border border-slate-800 flex flex-col items-center justify-center text-white shadow-inner mb-3">
                      {cameraStream ? (
                        <video 
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        /* Gorgeous Active Camera Radar Mock */
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950 p-4 text-center">
                          <div className="w-12 h-12 rounded-full border-4 border-fuchsia-500/30 border-t-fuchsia-500 animate-spin flex items-center justify-center mb-2">
                            <span className="text-xl animate-pulse">🕵️‍♂️</span>
                          </div>
                          <p className="text-xs font-bold text-fuchsia-400 animate-pulse">LENTE DIGITAL DETECTIVE ACTIVO</p>
                          <p className="text-[9px] text-slate-400 mt-1">Simulador de cámara alta fidelidad en marcha</p>
                          <span className="absolute bottom-2 text-[8px] text-slate-500">Haz clic en "Capturar Foto" para tomar la captura</span>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {image ? (
                    <div className="border border-slate-800 bg-slate-950/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex-shrink-0">
                          <img src={image} alt="Lost Pet" className="w-full h-full object-cover rounded-lg" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-white">¡Foto cargada!</p>
                          <p className="text-[10px] text-emerald-400 font-bold">Lista para el reporte vecinal ✓</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          stopCamera();
                          setImage("");
                          setIsFrozen(false);
                        }}
                        className="px-4 py-2 bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-black transition"
                      >
                        Quitar foto
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                      {/* In-App Camera Button */}
                      <button
                        type="button"
                        onClick={isCameraActive ? capturePhoto : startCamera}
                        className={`w-full px-5 py-3.5 rounded-2xl text-xs font-black flex items-center justify-center gap-2.5 shadow-md active:scale-95 transition-all duration-200 ${
                          isCameraActive
                            ? "bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white hover:opacity-90 transition shadow-lg animate-pulse"
                            : "bg-emerald-600 hover:bg-emerald-700 text-white"
                        }`}
                      >
                        <span>📸</span>
                        <span>
                          {isCameraActive ? "Capturar Foto" : "Activar Cámara"}
                        </span>
                      </button>

                      {/* Standard gallery select */}
                      <div className="relative w-full">
                        <button
                          type="button"
                          className="w-full px-5 py-3.5 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-250 rounded-2xl text-xs font-black flex items-center justify-center gap-2 active:scale-95 transition-all duration-200"
                        >
                          <span>📁</span> Subir de Galería
                        </button>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Lost - Step 2: Location Setter */}
            {step === 2 && (
              <div className="space-y-4 animate-fade-in text-left font-sans" id="step-location-lost">
                <div className="text-center">
                  <span className="text-3xl">📍</span>
                  <h3 className="text-lg font-black text-white mt-2">¿Dónde se perdió {name || "tu mascota"}?</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Marca en el mapa interactivo de abajo el punto aproximado de extravío, o escribe la dirección manualmente.
                  </p>
                </div>

                {/* Direct fully interactive Map embedded inside the step */}
                <div className="h-[250px] rounded-2xl overflow-hidden border border-slate-800 shadow-md relative mt-1 bg-slate-95a">
                  <MapView
                    reports={communityReports}
                    selectedLocation={selectedLocation}
                    onSelectLocation={onSelectMapLocation}
                  />
                </div>

                {/* Editable/Manual text backup input - fully customizable! */}
                <div className="space-y-1.5 text-left">
                  <label htmlFor="manual-address-input-lost" id="label-address-lost" className="block text-xs font-bold text-slate-350">
                    Dirección aproximada de Extravío *
                  </label>
                  <input
                    type="text"
                    id="manual-address-input-lost"
                    required
                    placeholder="Ej. Providencia 456, Santiago"
                    value={selectedLocation ? selectedLocation.address : ""}
                    onChange={(e) => {
                      const text = e.target.value;
                      onSelectMapLocation({
                        lat: selectedLocation ? selectedLocation.lat : -33.4372,
                        lng: selectedLocation ? selectedLocation.lng : -70.6506,
                        address: text
                      });
                    }}
                    className="w-full text-xs p-3 bg-slate-950 border border-slate-800 rounded-xl focus:ring-2 focus:ring-pink-500 font-sans text-white"
                  />
                  <p className="text-[10px] text-slate-500 font-medium">Puedes editar o ingresar manualmente la dirección si no se autodetecta.</p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="text-left">
                    <label htmlFor="date-input-lost" id="label-date-lost" className="block text-[11px] font-extrabold text-slate-400 uppercase mb-1">Fecha de pérdida</label>
                    <input 
                      type="date"
                      id="date-input-lost"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white"
                    />
                  </div>
                  <div className="text-left">
                    <label htmlFor="time-input-lost" id="label-time-lost" className="block text-[11px] font-extrabold text-slate-400 uppercase mb-1">Hora aproximada</label>
                    <input 
                      type="time"
                      id="time-input-lost"
                      value={hour}
                      onChange={(e) => setHour(e.target.value)}
                      className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Lost - Step 3: Contact & Description */}
            {step === 3 && (
              <div className="space-y-4 animate-fade-in text-left">
                <div className="text-center">
                  <span className="text-3xl">📞</span>
                  <h3 className="text-lg font-black text-white mt-2">Información del propietario</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Queremos que los vecinos colaboren rápidamente si localizan a {name}.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Tu Nombre y Teléfono (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Ej: Pedro Valdivia - +56 9 9123 4567"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white focus:ring-2 focus:ring-indigo-505"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Señas particulares clave (opcional)</label>
                  <textarea
                    rows={3}
                    placeholder="Ej. Responde al nombre de Toby, tiene una cicatriz en el lomo, lleva collar de cuero marrón con chapita identificadora, es algo asustadizo..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full text-xs p-3 border border-slate-800 rounded-xl bg-slate-955 text-white resize-none"
                  />
                </div>
              </div>
            )}

          </div>
        )}

        {/* STEPPER ACTION BUTTONS */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-5 mt-6">
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-200 text-xs font-semibold"
          >
            Cancelar
          </button>
          
          <button
            type="button"
            onClick={handleNext}
            disabled={submitting}
            className={`px-6 py-3 rounded-xl text-xs font-bold text-white shadow-lg transition-all ${
              submitting
                ? "bg-slate-800"
                : step === 3
                ? "bg-slate-950 border border-slate-800 hover:bg-slate-850"
                : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            {submitting ? (
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Publicando...
              </span>
            ) : step === 3 ? (
              "🚀 Publicar Alerta Comunitaria"
            ) : (
              "Siguiente Paso →"
            )}
          </button>
        </div>

      </div>

      {/* Camera Pre-Permission Explanation Modal */}
      {showCameraPrePrompt && (
        <div className="fixed inset-0 z-[6500] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in" id="camera-preprompt-root">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full text-center relative shadow-2xl space-y-5">
            <span className="text-4xl block animate-bounce">📷</span>
            <h3 className="text-lg font-black text-white">Permitir Acceso a la Cámara</h3>
            <p className="text-xs text-slate-350 leading-relaxed font-semibold">
              Conectados necesita abrir tu cámara para capturar y analizar la foto de la mascota perdida. Al presionar 'Permitir', se activará el visor en vivo de tu celular.
            </p>
            
            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => {
                  startCamera(true);
                }}
                className="w-full py-3 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition hover:opacity-90 cursor-pointer"
              >
                🟢 Permitir Cámara
              </button>
              
              <button
                onClick={() => {
                  setShowCameraPrePrompt(false);
                }}
                className="w-full py-3 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 font-extrabold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer"
              >
                ❌ Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
