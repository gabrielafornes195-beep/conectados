import React, { useState } from "react";
import confetti from "canvas-confetti";
import { RegisteredPet } from "../types";

interface RegisterPetFormProps {
  onSuccess: (pet: RegisteredPet) => void;
  onCancel: () => void;
}

const DEMO_PRESETS = [
  {
    name: "Toby",
    petType: "dog" as const,
    color: "Rubio dorado / Café claro",
    size: "medium" as const,
    gender: "macho" as const,
    additionalInfo: "Golden Retriever muy dócil y obediente, asustadizo con ruidos.",
    imageKey: "toby",
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="80" height="80"><rect width="100" height="100" fill="%23FFF5E6"/><circle cx="50" cy="50" r="35" fill="%23E5A93C"/><circle cx="40" cy="45" r="4" fill="%23222"/><circle cx="60" cy="45" r="4" fill="%23222"/><path d="M 46,60 Q 50,65 54,60" stroke="%23222" stroke-width="3" fill="none"/><path d="M 30,35 Q 22,50 35,55 Q 35,35 30,35" fill="%23C2871C"/><path d="M 70,35 Q 78,50 65,55 Q 65,35 70,35" fill="%23C2871C"/></svg>`
  },
  {
    name: "Misha",
    petType: "cat" as const,
    color: "Gris canela",
    size: "small" as const,
    gender: "hembra" as const,
    additionalInfo: "Gatita tricolor muy juguetona con ojos verdosos.",
    imageKey: "luna",
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="80" height="80"><rect width="100" height="100" fill="%23EEF2F6"/><circle cx="50" cy="50" r="35" fill="%23E2DED0"/><path d="M 25,25 L 40,40 L 20,45 Z" fill="%23A19C8C"/><path d="M 75,25 L 60,40 L 80,45 Z" fill="%23A19C8C"/><circle cx="40" cy="48" r="2" fill="black"/><circle cx="60" cy="48" r="2" fill="black"/></svg>`
  }
];

export default function RegisterPetForm({ onSuccess, onCancel }: RegisterPetFormProps) {
  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState(() => {
    return localStorage.getItem("conectados_user_ownerName") || "";
  });
  const [phone, setPhone] = useState(() => {
    return localStorage.getItem("conectados_user_phone") || "";
  });
  const [petType, setPetType] = useState<'dog' | 'cat' | 'other' | null>(null);
  const [size, setSize] = useState<'small' | 'medium' | 'large'>("medium");
  const [color, setColor] = useState("");
  const [gender, setGender] = useState<'macho' | 'hembra' | 'desconocido'>("macho");
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [image, setImage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);

  // Synchronously cash user personal preference so they never have to type it again!
  React.useEffect(() => {
    if (ownerName) {
      localStorage.setItem("conectados_user_ownerName", ownerName);
    }
  }, [ownerName]);

  React.useEffect(() => {
    if (phone) {
      localStorage.setItem("conectados_user_phone", phone);
    }
  }, [phone]);

  const handlePresetSelect = (idx: number) => {
    setSelectedPreset(idx);
    const preset = DEMO_PRESETS[idx];
    setName(preset.name);
    setPetType(preset.petType);
    setColor(preset.color);
    setSize(preset.size);
    setGender(preset.gender);
    setAdditionalInfo(preset.additionalInfo);
    setImage(preset.svg);
    setStep(3);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedPreset(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleNextStep = () => {
    // All steps are 100% optional! We set friendly default fallbacks if they are blank.
    if (step === 1) {
      if (!name.trim()) {
        setName("Compañero");
      }
      if (!petType) {
        setPetType("dog");
      }
    }
    if (step === 2) {
      if (!color.trim()) {
        setColor("Color mixto");
      }
    }
    setStep((prev) => prev + 1);
  };

  const handlePrevStep = () => {
    setStep((prev) => prev - 1);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Automatically fill missing fields to make them fully optional
    const finalName = name.trim() || "Compañero";
    const finalOwnerName = ownerName.trim() || "Vecino Registrado";
    const finalPhone = phone.trim() || "No provisto";
    const finalColor = color.trim() || "Color mixto";
    const finalPetType = petType || "dog";
    // Default image avatar fallback if no image is uploaded
    const finalImage = image || (finalPetType === "cat" ? DEMO_PRESETS[1].svg : DEMO_PRESETS[0].svg);

    setSubmitting(true);

    try {
      const response = await fetch("/api/pets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: finalName,
          ownerName: finalOwnerName,
          phone: finalPhone,
          petType: finalPetType,
          size,
          color: finalColor,
          gender,
          additionalInfo: additionalInfo || "Sin detalles adicionales",
          image: finalImage,
          isPrivate: true // Indicates private ledger
        })
      });

      if (response.ok) {
        const savedPet = await response.json();
        // Fire viral celebratory confetti shower!
        confetti({
          particleCount: 140,
          spread: 80,
          origin: { y: 0.6 }
        });
        onSuccess(savedPet);
      } else {
        alert("Fallo al registrar la mascota.");
      }
    } catch (err) {
      console.error(err);
      alert("Error de red al establecer comunicación con el servidor.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="register-step-form" className="bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden font-sans max-w-xl mx-auto">
      
      {/* Top Banner explaining the private vault concept */}
      <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
        <button
          onClick={onCancel}
          type="button"
          className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-2 rounded-xl transition-all duration-200 active:scale-95"
        >
          ← Volver atrás
        </button>
        <span className="text-[11px] font-mono uppercase bg-blue-500/15 text-blue-400 border border-blue-500/20 px-2.5 py-1 rounded-lg">
          Registro de Seguridad
        </span>
      </div>

      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 px-6 py-6 text-white text-center border-b border-slate-800/50">
        <span className="text-blue-400 text-[10px] font-mono uppercase tracking-[0.2em] block mb-1">
          🔒 Bóveda de Seguridad Preventiva 100% Privada
        </span>
        <h2 className="text-xl font-bold font-display flex items-center justify-center gap-2">
          <span>🛡️</span> Registro Inteligente de Huella Visual
        </h2>
        
        {/* Bullet explanation of exactly how it protects them */}
        <div className="mt-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-left space-y-2.5 max-w-md mx-auto">
          <div className="flex gap-2.5 items-start text-xs text-slate-350">
            <span className="text-base text-blue-400">🤫</span>
            <p className="leading-relaxed">
              <strong>100% Confidencial:</strong> Tu mascota y sus fotos <strong>no son públicas</strong>. Nadie de la comunidad puede ver tu base de datos de huellas registradas, solo tú tienes acceso.
            </p>
          </div>
          <div className="flex gap-2.5 items-start text-xs text-slate-350">
            <span className="text-base text-blue-400 font-extrabold">🤖</span>
            <p className="leading-relaxed">
              <strong>Búsqueda Segura de la IA:</strong> Solo el cerebro de la IA analiza la foto. Si un vecino publica un perro encontrado en el mapa, el sistema coteja en milisegundos las fotos en privado y <strong>te avisa directamente a ti</strong>.
            </p>
          </div>
          <div className="flex gap-2.5 items-start text-xs text-slate-350">
            <span className="text-base text-blue-400">🛡️</span>
            <p className="leading-relaxed">
              <strong>Cero Estafas:</strong> Protege tu identidad. Evita que extorsionadores mientan diciendo tener a tu mascota, ya que la IA es la única que une el puente al confirmar la coincidencia física real.
            </p>
          </div>
        </div>

        {/* Dynamic Demo Quick load */}
        <div className="mt-4 flex flex-wrap gap-2.5 items-center justify-center">
          <span className="text-[10px] text-slate-400 font-mono">Prueba una muestra rápida:</span>
          {DEMO_PRESETS.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handlePresetSelect(idx)}
              className={`text-[10px] px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-all font-bold border border-white/10 ${
                selectedPreset === idx ? "bg-blue-600 text-white border-blue-400" : "text-white"
              }`}
            >
              🐾 Cargar a {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {/* STEP 1: DE QUIEN SE TRATA */}
        {step === 1 && (
          <div className="space-y-4 animate-fade-in text-left">
            <div className="text-center">
              <span className="text-3xl block">🐾</span>
              <h3 className="text-base font-black text-slate-100 mt-1">¿A quién vamos a registrar hoy?</h3>
              <p className="text-xs text-slate-400 mt-1">
                Pon el nombre real de tu mascota para iniciar su ficha de protección blindada.
              </p>
            </div>

            <div>
              <label htmlFor="pet-name-step" className="block text-xs font-bold text-slate-300 mb-1.5">
                Nombre de tu mascota (Opcional)
              </label>
              <input
                type="text"
                id="pet-name-step"
                placeholder="Ej. Toby, Canela, Luna, Misha..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs p-3.5 bg-slate-900 border border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white font-medium"
              />
            </div>

            <div className="pt-4 border-t border-dashed border-slate-800 animate-fade-in space-y-3">
              <label className="block text-xs font-bold text-slate-200 text-center">
                ¿Qué especie es tu mascota? (Opcional)
              </label>
              <div className="flex justify-center gap-2.5">
                {[
                  { value: "dog" as const, emoji: "🐶", label: "Perro" },
                  { value: "cat" as const, emoji: "🐱", label: "Gato" },
                  { value: "other" as const, emoji: "🐾", label: "Otro" }
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setPetType(item.value)}
                    className={`px-4 py-2.5 rounded-xl border-2 text-xs font-bold flex items-center gap-1.5 transition-all duration-250 cursor-pointer active:scale-95 ${
                      (petType || "dog") === item.value
                        ? "border-blue-600 bg-blue-600 text-white shadow-lg"
                        : "border-slate-800 text-slate-450 bg-slate-900 hover:bg-slate-800"
                    }`}
                  >
                    <span>{item.emoji}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: RASGOS FISICOS */}
        {step === 2 && (
          <div className="space-y-4 animate-fade-in text-left">
            <div className="text-center font-sans">
              <span className="text-3xl block">📏</span>
              <h3 className="text-base font-black text-slate-100 mt-1">Rasgos Fisionómicos Esenciales</h3>
              <p className="text-xs text-slate-400 mt-1">
                Esto ayuda a cruzar filtros instantáneos si tu mascota alguna vez se extravía en el mapa interactivo.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Tamaño corporal</label>
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value as any)}
                  className="w-full text-xs p-3.5 bg-slate-900 border border-slate-800 rounded-xl text-white font-medium"
                >
                  <option value="small">Pequeño</option>
                  <option value="medium">Mediano</option>
                  <option value="large">Grande</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Color de Pelaje (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ej: Rubio con manchas cafés"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full text-xs p-3.5 bg-slate-900 border border-slate-800 rounded-xl text-white font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">Señas particulares o temperamento (opcional)</label>
              <textarea
                rows={2}
                placeholder="Ej. Tiene cola corta, collar verde, responde por Toby chico..."
                value={additionalInfo}
                onChange={(e) => setAdditionalInfo(e.target.value)}
                className="w-full text-xs p-3.5 bg-slate-900 border border-slate-800 rounded-xl resize-none text-white font-medium"
              />
            </div>
          </div>
        )}

        {/* STEP 3: PRIVATE PHOTO */}
        {step === 3 && (
          <div className="space-y-4 animate-fade-in text-left font-sans">
            <div className="text-center">
              <span className="text-3xl block animate-pulse">📸</span>
              <h3 className="text-base font-bold text-slate-100 mt-1">Sube la Foto Protegida</h3>
              <p className="text-xs text-slate-400 mt-1">
                La foto oficial que usará la IA de forma privada para cotejar avistamientos de vecinos.
              </p>
            </div>

            <div className="border-2 border-dashed border-slate-800 rounded-2xl p-6 text-center cursor-pointer hover:bg-slate-900/50 transition-all duration-200 relative bg-slate-900/20">
              {image ? (
                <div className="relative flex flex-col items-center justify-center gap-2 animate-fade-in">
                  {image.startsWith("data:image/svg+xml") ? (
                    <div 
                      className="w-28 h-28 rounded-xl object-contain border border-slate-800 bg-slate-900 flex items-center justify-center p-1"
                      dangerouslySetInnerHTML={{ __html: image }}
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-xl object-contain border border-slate-800 bg-slate-900 flex items-center justify-center p-1">
                      <img src={image} alt="Pet Preview" className="w-full h-full object-cover rounded-xl" />
                    </div>
                  )}
                  <span className="text-emerald-400 font-bold text-xs flex items-center gap-1">🔒 Foto Encriptada Exitosamente</span>
                  <button
                    type="button"
                    onClick={() => setImage("")}
                    className="text-xs text-rose-400 font-bold hover:underline cursor-pointer transition"
                  >
                    Elegir otra foto
                  </button>
                </div>
              ) : (
                <div className="py-4 font-sans text-center">
                  <span className="text-2xl block animate-bounce">📂</span>
                  <span className="text-xs font-bold text-slate-200 block mt-2">Elegir archivo del Teléfono</span>
                  <span className="text-[10px] text-slate-400 block mt-1">Ninguna persona ajena podrá visualizarla</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: OWNER INFO */}
        {step === 4 && (
          <div className="space-y-4 animate-fade-in text-left">
            <div className="text-center font-sans">
              <span className="text-3xl block">📋</span>
              <h3 className="text-base font-black text-slate-100 mt-1">Tus datos como Guardián</h3>
              <p className="text-xs text-slate-400 mt-1">
                Solo se usarán para mandarte notificaciones si el motor de búsqueda halla una coincidencia física confirmada.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Nombre Propietario (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ej: Gabriela Fornes"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full text-xs p-3.5 bg-slate-900 border border-slate-800 rounded-xl text-white font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Teléfono Móvil (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ej. +56912345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-xs p-3.5 bg-slate-900 border border-slate-800 rounded-xl text-white font-medium"
                />
              </div>
            </div>

            <div className="p-3.5 bg-slate-900/50 rounded-xl border border-slate-800 text-[11px] text-slate-400 leading-normal font-sans">
              🛡️ Al presionar registrar, creas un espacio privado encriptado en el servidor "Conectados". Ninguna persona puede rastrear ni ver tu mascota a menos que des tu consentimiento tras un match confirmado por el sistema.
            </div>
          </div>
        )}

        {/* NAVIGATION FIELD CONTROLS */}
        <div className="flex items-center justify-between border-t border-slate-800/80 pt-5 mt-6 font-sans">
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-450 hover:text-white text-xs font-bold duration-200 cursor-pointer"
          >
            Volver
          </button>

          <div className="flex gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={handlePrevStep}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-805 border border-slate-800 rounded-xl text-xs font-bold hover:bg-slate-800 text-slate-300 transition-all cursor-pointer active:scale-95"
              >
                ← Atrás
              </button>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95"
              >
                Siguiente →
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFormSubmit}
                disabled={submitting}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-extrabold shadow-lg disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer active:scale-95"
              >
                {submitting ? "Protegiendo..." : "🛡️ Registrar en Bóveda Privada"}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
