import { useState, useEffect } from "react";

interface ShareAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt: any;
  onTriggerInstall: () => void;
}

export default function ShareAppModal({ isOpen, onClose, deferredPrompt, onTriggerInstall }: ShareAppModalProps) {
  const [appUrl, setAppUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setAppUrl(window.location.origin);
  }, []);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(appUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in" id="share-modal-root">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full text-center relative shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          id="btn-close-share"
          className="absolute top-4 right-4 text-slate-400 hover:text-white font-extrabold text-xl p-1 transition cursor-pointer"
        >
          ×
        </button>

        {/* Title */}
        <div className="space-y-1">
          <h3 className="text-xl font-black text-white" id="modal-share-title">Instalar o Compartir App</h3>
          <p className="text-xs text-slate-400 font-medium">Usa la aplicación directamente en tu pantalla principal.</p>
        </div>

        {/* Actions layout */}
        <div className="space-y-3 pt-2">
          {/* Main Install Button */}
          <button
            onClick={deferredPrompt ? onTriggerInstall : () => {
              alert("💡 Para instalar la aplicación:\n\n• En Android (Chrome): Toca los 3 puntos arriba a la derecha y selecciona 'Instalar aplicación'.\n\n• En iPhone (Safari): Toca el botón 'Compartir' de abajo y elige 'Agregar a Inicio'.");
            }}
            id="btn-trigger-modal-install"
            className="w-full py-3 px-4 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white hover:opacity-100 transition duration-150"
          >
            📥 Instalar App
          </button>

          {/* Copy / Share Button */}
          <button
            onClick={handleCopyLink}
            id="btn-trigger-modal-share"
            className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-755 text-slate-200 border border-slate-700 font-black text-xs uppercase tracking-wider rounded-xl transition active:scale-95 cursor-pointer"
          >
            {copied ? "✨ ¡Enlace Copiado!" : "🔗 Copiar Enlace Directo"}
          </button>
        </div>
      </div>
    </div>
  );
}
