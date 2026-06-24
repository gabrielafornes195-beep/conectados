import React, { useState } from "react";
import { Notification, PetReport } from "../types";

interface NotificationFeedProps {
  notifications: Notification[];
  onMarkAllRead: () => void;
  onSelectReport?: (reportId: string) => void;
}

export default function NotificationFeed({
  notifications,
  onMarkAllRead,
  onSelectReport
}: NotificationFeedProps) {
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSelectNotification = (n: Notification) => {
    setSelectedNotification(n);
    // Mark as read locally or trigger unread state updates if needed
    n.read = true;
  };

  const handleBackToList = () => {
    setSelectedNotification(null);
  };

  // Helper to safely render pet metrics when reportDetails is loaded
  const details: PetReport | undefined = selectedNotification?.reportDetails as PetReport | undefined;

  return (
    <div id="notification-feed-container" className="bg-slate-900 rounded-2xl border border-slate-800 shadow-lg overflow-hidden font-sans text-slate-200">
      
      {/* Header section */}
      <div className="p-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-xl">🔔</span>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-100">Centro de Notificaciones</h3>
            <p className="text-[10px] text-slate-400">Alertas en tiempo real & IA Coincidencias</p>
          </div>
        </div>
        {unreadCount > 0 && !selectedNotification && (
          <span className="bg-rose-500 text-white text-[10px] px-2 py-0.5 rounded-full font-extrabold animate-pulse">
            {unreadCount} Nuevas
          </span>
        )}
      </div>

      {selectedNotification ? (
        /* DETAIL PANEL VIEW: "al entrar que aparezca una lista previa y al seleccionarla los detalles" */
        <div className="p-5 animate-fade-in space-y-4 max-h-[460px] overflow-y-auto">
          
          <button
            onClick={handleBackToList}
            type="button"
            className="text-slate-400 hover:text-slate-100 text-xs font-bold flex items-center gap-1.5 pb-2"
          >
            ← Volver al listado previo
          </button>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3.5">
            <div className="flex items-center gap-2">
              <span className="text-xl">
                {selectedNotification.type === "match" ? "🤖" : selectedNotification.type === "new_report" ? "📢" : "ℹ️"}
              </span>
              <div>
                <span className={`text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full ${
                  selectedNotification.type === "match" 
                    ? "bg-cyan-400/20 text-cyan-300 border border-cyan-500/20" 
                    : selectedNotification.type === "new_report" 
                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/20" 
                    : "bg-slate-800 text-slate-300"
                }`}>
                  {selectedNotification.type === "match" ? "Coincidencia Inteligente" : selectedNotification.type === "new_report" ? "Alerta Comunitaria" : "Notificación de Sistema"}
                </span>
                <h4 className="text-xs font-black text-white mt-1">{selectedNotification.title}</h4>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-900 p-3 rounded-xl border border-slate-800 shadow-sm whitespace-pre-line font-medium">
              {selectedNotification.message}
            </p>
          </div>

          {/* If the notification has an attached report details, render its beautiful profile card */}
          {details ? (
            <div className="border border-slate-800 rounded-2xl p-4 space-y-4">
              <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">📝 Ficha Técnica del Reporte</h5>
              
              {details.image && (
                <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                  <img 
                     src={details.image} 
                     alt="Pet Snapshot" 
                     referrerPolicy="no-referrer"
                     className="w-full h-full object-contain" 
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/60">
                  <span className="text-slate-500 block text-[9px] uppercase font-bold">Tipo Mascota</span>
                  <span className="text-slate-200 font-extrabold capitalize">{details.petType === 'dog' ? '🐶 Perro' : details.petType === 'cat' ? '🐱 Gato' : '🐾 Otro'}</span>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/60">
                  <span className="text-slate-500 block text-[9px] uppercase font-bold">Género / Sexo</span>
                  <span className="text-slate-200 font-extrabold capitalize">{details.gender}</span>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/60">
                  <span className="text-slate-500 block text-[9px] uppercase font-bold">Color Pelaje</span>
                  <span className="text-slate-200 font-extrabold capitalize">{details.color}</span>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/60">
                  <span className="text-slate-500 block text-[9px] uppercase font-bold">Tamaño</span>
                  <span className="text-slate-200 font-extrabold capitalize">{details.size}</span>
                </div>
              </div>

              <div className="bg-purple-500/10 border border-fuchsia-500/20 p-3 rounded-xl text-xs text-fuchsia-300 space-y-1">
                <div className="font-extrabold flex items-center gap-1">
                  <span>📍 Dirección de Avistamiento:</span>
                </div>
                <p className="font-semibold text-slate-100 text-[11px] leading-normal">{details.location.address}</p>
                <p className="text-[9px] text-fuchsia-400 font-bold mt-1">Sucedió el: {details.date} a las {details.hour} hrs.</p>
              </div>

              {details.description && (
                <div className="space-y-1">
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Descripción / Detalles Adicionales:</span>
                  <p className="text-xs text-slate-300 leading-relaxed font-semibold italic bg-slate-950 p-3 rounded-xl border border-slate-850">
                    "{details.description}"
                  </p>
                </div>
              )}

              {/* Direct action Contact button */}
              {details.contactInfo && (
                <div className="pt-2">
                  <a
                    href={`tel:${details.contactInfo}`}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition active:scale-98"
                  >
                    <span>📞</span> Llamar a Informante: {details.contactInfo}
                  </a>
                </div>
              )}

              {selectedNotification.reportId && onSelectReport && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectReport(selectedNotification.reportId!);
                    handleBackToList();
                  }}
                  className="w-full bg-slate-950 hover:bg-slate-800 text-white font-extrabold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 border border-slate-800 transition active:scale-98"
                >
                  <span>🗺️</span> Ubicar en el Mapa Principal
                </button>
              )}

            </div>
          ) : (
            <div className="text-center py-6 text-xs text-slate-500">
              Esta alerta del sistema no posee registros adjuntos asociados.
            </div>
          )}

          <div className="pt-2">
            <button
              onClick={handleBackToList}
              type="button"
              className="w-full py-2.5 text-center text-slate-400 hover:text-slate-200 font-semibold text-xs border border-slate-800 rounded-xl"
            >
              Cerrar Detalles y Volver
            </button>
          </div>

        </div>
      ) : (
        /* PREVIEW LIST VIEW - "al entrar que aparezca una lista previa" */
        <div>
          <div className="p-2 divide-y divide-slate-800 max-h-[380px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs font-mono">
                No tienes alertas o notificaciones por el momento.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleSelectNotification(n)}
                  className={`p-3.5 rounded-xl transition-all cursor-pointer hover:bg-slate-950 group border border-transparent ${
                    !n.read ? "bg-fuchsia-500/10 border-l-4 border-fuchsia-500 text-white" : "text-slate-300"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-base mt-0.5 flex-shrink-0">
                      {n.type === "match" ? "🤖" : n.type === "new_report" ? "📢" : "ℹ️"}
                    </span>
                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-slate-250 group-hover:text-fuchsia-400 transition truncate">
                          {n.title}
                        </h4>
                        {!n.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500 flex-shrink-0 animate-ping" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5 leading-relaxed">
                        {n.message}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[9px] text-slate-550 font-medium font-mono">{n.date}</span>
                        <span className="text-[10px] font-bold text-fuchsia-400 group-hover:underline flex items-center gap-0.5">
                          Ver Detalles 🔍
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {unreadCount > 0 && (
            <div className="p-3 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                onClick={onMarkAllRead}
                type="button"
                className="text-[11px] font-bold text-slate-450 hover:text-slate-200 transition"
              >
                Marcar todas como leídas ✓
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
