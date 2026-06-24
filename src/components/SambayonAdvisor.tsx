import { useState, useEffect } from "react";
const sambayonImg = new URL("../assets/images/sambayon_detective_1781547355557.jpg", import.meta.url).href;

interface SambayonAdvisorProps {
  currentPane: string;
}

export default function SambayonAdvisor({ currentPane }: SambayonAdvisorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [adviceText, setAdviceText] = useState("");
  const [title, setTitle] = useState("Diago Detective");
  const [acknowledgedPanes, setAcknowledgedPanes] = useState<string[]>([]);

  // Contextual tips dictionary matching user's active screen
  useEffect(() => {
    let text = "";
    let head = "Panel Diago";
    
    // We only show the guide automatically the first time they enter each pane to reduce stress
    if (acknowledgedPanes.includes(currentPane)) {
      setIsOpen(false);
      return;
    }

    switch (currentPane) {
      case "home":
        head = "Inicio Guiado 🕵️‍♂️";
        text = "¡Hola! Soy Diago, tu guía en el vecindario. He simplificado todo en tres opciones claras: Reportar Mascota Perdida (🔴), Reportar Mascota Encontrada (🟢), o Guardar preventivamente su huella (🛡️).";
        break;
      case "flow-found":
        head = "Reporte de Hallazgo 🟢";
        text = "¡Excelente gesto! Primero capturaremos la foto de la mascota. Mi sistema inteligente la cruzará en segundos con las mascotas de la Bóveda Privada para avisar al dueño.";
        break;
      case "flow-lost":
        head = "Alerta de Pérdida 🔴";
        text = "Lamento mucho que se haya extraviado tu mascota. Sube la foto más clara que tengas de ella y completaremos los rasgos. Marcaremos el mapa para alertar de inmediato a los vecinos del sector.";
        break;
      case "flow-register":
        head = "Bóveda Preventiva 🛡️";
        text = "¡Gran decisión! Registra a tu mascota antes de que ocurra cualquier imprevisto. Quedará resguardada en una bóveda privada inteligente lista para emparejarse si alguien la divisa.";
        break;
      case "flow-map":
        head = "Explorar Mapa 🗺️";
        text = "Este es el mapa interactivo comunitario del vecindario. Aquí verás pines que detallan mascotas perdidas (🔴) o encontradas (🟢). Puedes reportar avistamientos en tiempo real.";
        break;
      case "flow-list":
        head = "Alimentador Comunitario 📋";
        text = "Aquí figuran todos los reportes activos ordenados cronológicamente por cercanía y fecha. Puedes filtrar por especie o tamaño para ayudar en la búsqueda.";
        break;
      case "flow-notifications":
        head = "Alertas Inteligentes 🔔";
        text = "¡Bienvenido al centro de emparejamiento inteligente de Inteligencia Artificial! Si el reconocimiento visual y morfológico detecta que tu mascota coincide con el reporte de algún vecino, recibirás aviso inmediato.";
        break;
      default:
        return; // Don't trigger for unknown pages
    }

    setAdviceText(text);
    setTitle(head);
    setIsOpen(true);
  }, [currentPane, acknowledgedPanes]);

  const handleUnderstand = () => {
    setAcknowledgedPanes(prev => [...prev, currentPane]);
    setIsOpen(false);
  };

  if (!isOpen) {
    // If acknowledged and closed, WE DO NOT RENDER ANYTHING to avoid blocking options!
    // This is a strict fix for user's request.
    return null;
  }

  return (
    <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[5000] flex flex-col items-center justify-center p-6 animate-fade-in font-sans">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative text-center flex flex-col items-center justify-center space-y-5">
        
        {/* Glowing Aura and Diago Head */}
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-fuchsia-500/20 blur-xl animate-pulse" />
          <div className="relative p-1 rounded-full bg-gradient-to-tr from-pink-500 via-purple-600 to-cyan-400 shadow-[0_0_25px_rgba(255,46,147,0.35)] animate-cyber-pulse">
            {sambayonImg ? (
              <img 
                src={sambayonImg} 
                alt="Diago Detective" 
                referrerPolicy="no-referrer"
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover border-2 border-slate-950"
              />
            ) : (
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 border-slate-950 bg-gradient-to-tr from-pink-500 to-fuchsia-600 flex items-center justify-center text-4xl">
                🕵️‍♂️🐶
              </div>
            )}
          </div>
          <span className="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-slate-950">
            DIAGO
          </span>
        </div>

        {/* Badge & Title */}
        <div className="space-y-1">
          <p className="text-[10px] text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-fuchsia-400 font-extrabold tracking-widest uppercase">Guía de Seguridad Comunitaria</p>
          <h3 className="text-xl font-black text-white">{title}</h3>
        </div>

        {/* Guideline message speech bubble style */}
        <div className="w-full bg-slate-950/80 border border-slate-850 rounded-2xl p-4.5 text-left text-slate-100">
          <p className="text-xs sm:text-sm font-semibold leading-relaxed text-slate-300 whitespace-pre-line">
            “{adviceText}”
          </p>
        </div>

        {/* Aceptación Entendido Button */}
        <button
          onClick={handleUnderstand}
          type="button"
          className="w-full py-4 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-xl transition transform hover:scale-[1.01] active:scale-95 hover:opacity-90"
        >
          ¡Comprendido, Diago!
        </button>
      </div>
    </div>
  );
}
