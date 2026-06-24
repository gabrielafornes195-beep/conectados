interface StatsPanelProps {
  reportsCount: number;
  registeredCount: number;
}

export default function StatsPanel({ reportsCount, registeredCount }: StatsPanelProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 font-sans mb-6">
      {/* Metric 1 */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex items-center justify-between">
        <div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Búsquedas Activas
          </span>
          <span className="text-2xl font-bold font-display text-white mt-1 block">
            {reportsCount} Mascotas
          </span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center text-xl">
          🔍
        </div>
      </div>

      {/* Metric 2 */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex items-center justify-between">
        <div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Mascotas Protegidas
          </span>
          <span className="text-2xl font-bold font-display text-white mt-1 block">
            {registeredCount} Registradas
          </span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-xl">
          🐶
        </div>
      </div>

      {/* Metric 3 */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex items-center justify-between col-span-1 sm:col-span-2 md:col-span-1">
        <div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Reunidos con Éxito
          </span>
          <span className="text-2xl font-bold font-display text-emerald-400 mt-1 block font-mono">
            96% Coincidencias
          </span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-xl">
          🎉
        </div>
      </div>
    </div>
  );
}
export function TipsSection() {
  return (
    <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl mt-6 font-sans">
      <h3 className="text-base font-bold font-display text-fuchsia-400 flex items-center gap-2 mb-3">
        <span>🐾</span> ¿Qué hacer ante un extravío?
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-300 leading-relaxed border-b border-slate-800 pb-5 mb-5">
        <div className="space-y-2">
          <h4 className="font-bold text-white uppercase text-[10px] tracking-wider border-b border-slate-800 pb-1">
            Si perdiste a tu mascota
          </h4>
          <ul className="list-disc list-inside space-y-1 text-slate-400">
            <li>Revisa el mapa periódicamente para buscar avistamientos de animales encontrados.</li>
            <li>Inscribe a tu mascota en nuestro <strong>registro preventivo</strong> con su foto característica.</li>
            <li>Coloca carteles en un radio de 1 km y avisa a clínicas veterinarias del sector.</li>
          </ul>
        </div>
        <div className="space-y-2">
          <h4 className="font-bold text-white uppercase text-[10px] tracking-wider border-b border-slate-800 pb-1">
            Si encontraste una mascota
          </h4>
          <ul className="list-disc list-inside space-y-1 text-slate-400">
            <li>Tómale una fotografía nítida y súbela con la ubicación exacta donde la viste.</li>
            <li>Revisa si tiene collar, placa identificadora o marca distintiva.</li>
            <li>Llévalo a una clínica para verificar si cuenta con microchip subcutáneo de registro.</li>
          </ul>
        </div>
      </div>

      {/* Security row to address false ownership claims */}
      <div className="bg-purple-500/10 border border-fuchsia-500/20 p-4 rounded-xl text-slate-300">
        <h4 className="text-fuchsia-400 text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
          🛡️ Protocolo Antifraude: Evita reclamos falsos
        </h4>
        <p className="text-xs mb-2 leading-relaxed">
          Para garantizar que la mascota regrese con su <strong>verdadero dueño</strong> y no con impostores, siempre exige las siguientes pruebas antes de entregar al animal:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] font-medium text-slate-400 mt-1">
          <div className="bg-white/5 p-2 rounded-lg border border-white/5">
            <span className="text-sm block mb-1">📋</span>
            <strong className="text-slate-200 block">1. Carnet Veterinario</strong>
            Documento con vacunas, nombre y descripción oficial.
          </div>
          <div className="bg-white/5 p-2 rounded-lg border border-white/5">
            <span className="text-sm block mb-1">📸</span>
            <strong className="text-slate-200 block">2. Fotos Familiares</strong>
            Archivos previos en el celular del dueño con poses claras o marcas.
          </div>
          <div className="bg-white/5 p-2 rounded-lg border border-white/5">
            <span className="text-sm block mb-1">🧬</span>
            <strong className="text-slate-200 block">3. Microchip o Reacción</strong>
            Lectura de chip oficial o comprobación de la afinidad/reacción real.
          </div>
        </div>
      </div>
    </div>
  );
}
