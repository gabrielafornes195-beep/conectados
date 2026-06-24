import React, { useEffect, useRef, useState } from "react";
import { PetReport, Location } from "../types";

interface MapViewProps {
  reports: PetReport[];
  onSelectLocation?: (loc: Location) => void;
  selectedLocation?: Location | null;
  highlightedReportId?: string | null;
  referenceLocation?: Location | null;
  alertRadius?: number | null;
}

export default function MapView({
  reports,
  onSelectLocation,
  selectedLocation,
  highlightedReportId,
  referenceLocation,
  alertRadius
}: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const userPinMarkerRef = useRef<any>(null);
  const alertCircleLayerRef = useRef<any>(null);
  
  const [addressSearch, setAddressSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    const L = (window as any).L;
    if (!L) {
      console.error("Leaflet is not loaded on the window object.");
      return;
    }

    // Default center at Concordia as friendly default fallback
    const defaultLat = -31.4011;
    const defaultLng = -58.0197;

    // Create Leaflet Map Instance if not defined yet
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [defaultLat, defaultLng],
        zoom: 13,
        zoomControl: true
      });

      // Try to adapt map zoom instantly to user's actual zone/city via secure browser geolocation
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            map.setView([latitude, longitude], 13, { animate: true });
            
            // Optionally, we can reverse-geocode this live address to pre-fill map location!
            fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`)
              .then(res => res.json())
              .then(data => {
                if (data && data.display_name && onSelectLocation && !selectedLocation) {
                  const parts = data.display_name.split(",");
                  onSelectLocation({
                    lat: latitude,
                    lng: longitude,
                    address: parts.slice(0, 3).join(",")
                  });
                }
              })
              .catch(e => console.log("Silent location search error", e));
          },
          (err) => {
            console.log("Geolocation permission not allowed or timed out. Defaulting gracefully.", err);
          },
          { enableHighAccuracy: true, timeout: 10000 }
        );
      }

      // Warm, high-contrast Mapbox or CartoDB Voyager tiles (very clean and elegant overlay)
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
      }).addTo(map);

      // Initialize an independent layer group for markers
      const markersLayer = L.layerGroup().addTo(map);
      markersLayerRef.current = markersLayer;
      mapInstanceRef.current = map;

      // Handle map clicks to place custom report pins
      if (onSelectLocation) {
        map.on("click", async (e: any) => {
          const { lat, lng } = e.latlng;
          
          // Request simple reverse geocoding to find address
          let address = `Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            if (res.ok) {
              const data = await res.json();
              if (data && data.display_name) {
                // Shorten address for convenience
                const parts = data.display_name.split(",");
                address = parts.slice(0, 3).join(",");
              }
            }
          } catch (err) {
            console.error("Nominatim reverse geocode failing: ", err);
          }

          onSelectLocation({ lat, lng, address });
        });
      }
    }

    // Cleanup on destroy
    return () => {
      // We don't necessarily want to destroy map on every hot re-render,
      // but if the component unmounts, cleaning it up avoids leaks.
    };
  }, [onSelectLocation]);

  // Update lost/found markings layer
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapInstanceRef.current || !markersLayerRef.current) return;

    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    markersLayer.clearLayers();

    // Render each report
    reports.forEach((report) => {
      if (report.resolved) return;

      const isLost = report.type === "lost";
      const petEmoji = report.petType === "dog" ? "🐶" : "🐱";
      
      // Beautiful HTML SVG Badge as standard Leaflet Marker
      const customHtmlIcon = L.divIcon({
        className: "custom-marker-badge",
        html: `
          <div class="relative flex items-center justify-center w-10 h-10 rounded-full border-2 bg-slate-900 shadow-md transition-all duration-300 transform hover:scale-115 cursor-pointer
            ${isLost ? 'border-rose-500 ring-4 ring-rose-500/20' : 'border-emerald-500 ring-4 ring-emerald-500/20'}
            ${highlightedReportId === report.id ? 'animate-bounce ring-8 ring-fuchsia-500' : ''}">
            <div class="absolute -top-1 -right-1 text-xs px-1 rounded-full text-white font-semibold shadow-sm
              ${isLost ? 'bg-rose-500' : 'bg-emerald-500'}">
              ${isLost ? '!' : '✓'}
            </div>
            <span class="text-xl -mt-0.5">${petEmoji}</span>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
      });

      const popupHtml = `
        <div class="p-2 font-sans text-sm max-w-xs text-slate-800">
          <div class="flex items-center gap-1.5 mb-1">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold
              ${isLost ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}">
              ${isLost ? 'Perdido 🔴' : 'Encontrado 🟢'}
            </span>
            <span class="text-slate-500 text-xs">${report.date} • ${report.hour}</span>
          </div>
          <strong class="block text-slate-900 capitalize text-sm mb-1">${report.petType === 'dog' ? 'Perro' : 'Gato'} (${report.color})</strong>
          <p class="text-xs text-slate-600 line-clamp-2 mb-2 italic">"${report.description}"</p>
          <div class="text-xs font-medium border-t pt-1.5 text-slate-500">
            📍 ${report.location.address}
          </div>
          <div class="text-xs text-slate-700 font-bold mt-1 bg-slate-50 p-1 rounded border">
            📞 ${report.contactInfo}
          </div>
        </div>
      `;

      const marker = L.marker([report.location.lat, report.location.lng], {
        icon: customHtmlIcon
      })
      .bindPopup(popupHtml)
      .addTo(markersLayer);

      // Pan to report if prioritized/highlighted
      if (highlightedReportId === report.id) {
        map.setView([report.location.lat, report.location.lng], 15, { animate: true });
        // Delay opening popup for smooth pan transition
        setTimeout(() => {
          marker.openPopup();
        }, 300);
      }
    });

  }, [reports, highlightedReportId]);

  // Update selected report pin marker
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Erase former draft user marker
    if (userPinMarkerRef.current) {
      userPinMarkerRef.current.remove();
      userPinMarkerRef.current = null;
    }

    if (selectedLocation) {
      const pinHtmlIcon = L.divIcon({
        className: "custom-pin-marker",
        html: `
          <div class="relative flex items-center justify-center w-10 h-10 rounded-full border-2 border-fuchsia-500 bg-slate-900 shadow-lg ring-4 ring-fuchsia-500/35 animate-pulse">
            <span class="text-xl">📍</span>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
      });

      const userMarker = L.marker([selectedLocation.lat, selectedLocation.lng], {
        icon: pinHtmlIcon
      })
      .bindPopup(`<div class="p-1 font-semibold text-xs font-sans">📍 Reporte listo para enviar aquí</div>`)
      .addTo(map);

      userPinMarkerRef.current = userMarker;
      userMarker.openPopup();
      map.setView([selectedLocation.lat, selectedLocation.lng], 14, { animate: true });
    }
  }, [selectedLocation]);

  // Update alert zone circle layer
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Erase old circle
    if (alertCircleLayerRef.current) {
      alertCircleLayerRef.current.remove();
      alertCircleLayerRef.current = null;
    }

    if (referenceLocation && alertRadius) {
      // alertRadius is in km, L.circle expects radius in meters (alertRadius * 1000)
      const circle = L.circle([referenceLocation.lat, referenceLocation.lng], {
        color: "#6366f1", // Elegant Indigo
        fillColor: "#6366f1",
        fillOpacity: 0.1,
        radius: alertRadius * 1000,
        weight: 1.5,
        dashArray: "4, 6"
      }).addTo(map);

      // Simple click popups
      circle.bindPopup(`
        <div class="p-1.5 font-sans text-xs text-slate-800">
          <strong class="text-indigo-650 block">🛡️ Mi Zona de Alerta</strong>
          <span>Radio de exclusión: ${alertRadius} km</span>
        </div>
      `);

      alertCircleLayerRef.current = circle;
    }
  }, [referenceLocation, alertRadius]);

  // Handle address geocoding search
  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressSearch.trim()) return;
    
    setSearching(true);
    const L = (window as any).L;

    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressSearch)}`);
      if (res.ok) {
        const results = await res.json();
        if (results && results.length > 0) {
          const first = results[0];
          const lat = parseFloat(first.lat);
          const lng = parseFloat(first.lon);
          
          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView([lat, lng], 14, { animate: true });
            
            // If dragging pin callback available, auto set it there
            if (onSelectLocation) {
              onSelectLocation({
                lat,
                lng,
                address: first.display_name.split(",").slice(0, 3).join(",")
              });
            }
          }
        } else {
          alert("No se encontró el sector en el mapa. Intenta con otra dirección o comuna.");
        }
      }
    } catch (err) {
      console.error("Nominatim search failing", err);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-slate-800 shadow-inner bg-slate-950">
      {/* Absolute Search Area */}
      <form 
        onSubmit={handleSearchSubmit}
        className="absolute top-3 left-3 z-50 flex items-center gap-1.5 w-[320px] max-w-[calc(100vw-30px)] bg-slate-900/95 backdrop-blur-md p-1.5 rounded-xl border border-slate-800 shadow-lg"
      >
        <input
          type="text"
          id="address-search-bar"
          placeholder="Buscar Plaza, Comuna, Dirección..."
          value={addressSearch}
          onChange={(e) => setAddressSearch(e.target.value)}
          className="flex-1 text-xs px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-pink-500 font-sans text-white placeholder:text-slate-500"
        />
        <button
          type="submit"
          id="search-btn"
          disabled={searching}
          className="bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white px-3 py-2 rounded-lg text-xs hover:opacity-90 transition shadow font-bold disabled:opacity-50"
        >
          {searching ? "..." : "Buscar"}
        </button>
      </form>

      {/* Map Target Canvas Container */}
      <div 
        ref={mapContainerRef} 
        id="leaflet-map-target"
        className="w-full h-full"
      />

      {/* Instructions Overlay */}
      {showInstructions && (
        <div className="absolute bottom-3 right-3 z-50 bg-slate-900/90 text-[11px] text-slate-100 p-2.5 rounded-xl border border-slate-700/50 shadow-md backdrop-blur-sm max-w-[240px] animate-fade-in">
          <div className="flex justify-between items-start gap-2">
            <div className="font-semibold text-cyan-400 mb-0.5">💡 ¿Cómo reportar?</div>
            <button 
              type="button" 
              onClick={() => setShowInstructions(false)}
              className="text-slate-400 hover:text-white font-bold text-xs bg-slate-950/60 rounded px-1 -mr-1 -mt-0.5 transition cursor-pointer"
              title="Ocultar cartel"
            >
              ×
            </button>
          </div>
          Haz clic en cualquier punto del mapa para fijar automáticamente las coordenadas de tu reporte.
        </div>
      )}
    </div>
  );
}
