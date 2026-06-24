import { useState, useEffect, useRef } from "react";
import { PetReport, RegisteredPet, Notification, Location } from "./types";
import { getDistanceKm } from "./utils";
import MapView from "./components/MapView";
import RegisterPetForm from "./components/RegisterPetForm";
import PetReportForm from "./components/PetReportForm";
import NotificationFeed from "./components/NotificationFeed";
import StatsPanel from "./components/StatsPanel";
import WelcomeSplash from "./components/WelcomeSplash";
import SambayonAdvisor from "./components/SambayonAdvisor";
import StartupSplash from "./components/StartupSplash";
import ShareAppModal from "./components/ShareAppModal";

type PaneType = "home" | "flow-found" | "flow-lost" | "flow-register" | "flow-map" | "flow-list" | "flow-notifications" | "flow-tips";

export default function App() {
  const [showStartup, setShowStartup] = useState(true);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [logoWiggling, setLogoWiggling] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [reports, setReports] = useState<PetReport[]>(() => {
    try {
      const saved = localStorage.getItem("conectados_reports");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [registeredPets, setRegisteredPets] = useState<RegisteredPet[]>(() => {
    try {
      const saved = localStorage.getItem("conectados_pets");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [notifications, setNotifications] = useState<Notification[]>(() => {
    try {
      const saved = localStorage.getItem("conectados_notifications");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [expandedCommentsId, setExpandedCommentsId] = useState<string | null>(null);
  const [commentAuthor, setCommentAuthor] = useState("");
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showLocationPrePrompt, setShowLocationPrePrompt] = useState(false);

  // Monitor network state
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Auto-synchronize offline queue
      syncOfflineQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Registry of locally created items to safeguard memory across server/Render resets
  const registerLocalReport = (rep: PetReport) => {
    try {
      const key = "conectados_local_reports_pool";
      const existing: PetReport[] = JSON.parse(localStorage.getItem(key) || "[]");
      if (!existing.some(r => r.id === rep.id)) {
        existing.push(rep);
        localStorage.setItem(key, JSON.stringify(existing));
      }
    } catch (e) {
      console.warn("Failed saving local report", e);
    }
  };

  const registerLocalPet = (pet: RegisteredPet) => {
    try {
      const key = "conectados_local_pets_pool";
      const existing: RegisteredPet[] = JSON.parse(localStorage.getItem(key) || "[]");
      if (!existing.some(p => p.id === pet.id)) {
        existing.push(pet);
        localStorage.setItem(key, JSON.stringify(existing));
      }
    } catch (e) {
      console.warn("Failed saving local pet", e);
    }
  };

  // Sync offline queue
  const syncOfflineQueue = async () => {
    const stored = localStorage.getItem("offlineReports");
    if (!stored) return;
    try {
      const queue = JSON.parse(stored);
      if (queue.length === 0) return;
      
      console.log("Offline reports queue found! Syncing...", queue);
      for (const report of queue) {
        const response = await fetch("/api/reports", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(report)
        });
        if (response.ok) {
          try {
            const resData = await response.json();
            if (resData && resData.report) {
              registerLocalReport(resData.report);
            }
          } catch (e) {
            console.warn("Failed decoding sync response json", e);
          }
          console.log("Successfully synced offline report:", report.name);
        }
      }
      localStorage.removeItem("offlineReports");
      fetchData();
      alert("📡 ¡Conexión de internet recuperada! Se han subido tus reportes creados offline de forma segura y exitosa. ¡Muchas gracias por tu colaboración!");
    } catch (e) {
      console.warn("Failed to sync offline queue:", e);
    }
  };

  // App-centric Progressive Pane state
  const [currentPane, setCurrentPane] = useState<PaneType>("home");
  const [viewMode, setViewMode] = useState<"map" | "list">("map");

  // Selected map state
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [highlightedReportId, setHighlightedReportId] = useState<string | null>(null);

  // Geographic Filter state
  const [geographicZone, setGeographicZone] = useState<{
    country: string;
    province: string;
    city: string;
    municipality: string;
    neighborhood: string;
  } | null>(() => {
    const stored = localStorage.getItem("geographicZone");
    return stored ? JSON.parse(stored) : null;
  });

  const handleSetGeographicZone = async (zone: {
    country: string;
    province: string;
    city: string;
    municipality: string;
    neighborhood: string;
  }) => {
    setGeographicZone(zone);
    localStorage.setItem("geographicZone", JSON.stringify(zone));

    // Try to geocode and set reference location to center map
    const addressQuery = [zone.neighborhood, zone.municipality, zone.city, zone.province, zone.country]
      .filter(Boolean)
      .join(", ");

    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressQuery)}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          const first = data[0];
          const newLoc = {
            lat: parseFloat(first.lat),
            lng: parseFloat(first.lon),
            address: first.display_name || addressQuery
          };
          setReferenceLocation(newLoc);
          setSelectedLocation(newLoc);
        } else {
          // fallback to Concordia, Entre Ríos coords if nothing found
          const fallbackLoc = {
            lat: -31.3929,
            lng: -58.0208,
            address: addressQuery
          };
          setReferenceLocation(fallbackLoc);
          setSelectedLocation(fallbackLoc);
        }
      }
    } catch (err) {
      console.warn("Geocoding failed, falling back to default Concordia coordinates", err);
      const fallbackLoc = {
        lat: -31.3929,
        lng: -58.0208,
        address: addressQuery
      };
      setReferenceLocation(fallbackLoc);
      setSelectedLocation(fallbackLoc);
    }
  };

  // Alert configuration persistence
  const [alertRadius, setAlertRadius] = useState<number | null>(() => {
    const stored = localStorage.getItem("alertRadius");
    return stored ? JSON.parse(stored) : 5; // default 5km
  });

  const [referenceLocation, setReferenceLocation] = useState<Location | null>(() => {
    const stored = localStorage.getItem("referenceLocation");
    return stored ? JSON.parse(stored) : null;
  });

  // Save on change
  useEffect(() => {
    localStorage.setItem("alertRadius", JSON.stringify(alertRadius));
  }, [alertRadius]);

  useEffect(() => {
    localStorage.setItem("referenceLocation", JSON.stringify(referenceLocation));
  }, [referenceLocation]);

  // Helper to trigger real GPS detection once user presses permit button
  const triggerGPSDetection = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`)
            .then(res => res.json())
            .then(data => {
              if (data && data.display_name) {
                const parts = data.display_name.split(",");
                const locObj: Location = {
                  lat: latitude,
                  lng: longitude,
                  address: parts.slice(0, 3).join(",")
                };
                setReferenceLocation(locObj);
              } else {
                setReferenceLocation({
                  lat: -31.4011,
                  lng: -58.0197,
                  address: "Concordia, Entre Ríos (Por defecto)"
                });
              }
            })
            .catch(e => {
              setReferenceLocation({
                lat: -31.4011,
                lng: -58.0197,
                address: "Concordia, Entre Ríos (Por defecto)"
              });
            });
        },
        (err) => {
          setReferenceLocation({
            lat: -31.4011,
            lng: -58.0197,
            address: "Concordia, Entre Ríos (Por defecto)"
          });
        }
      );
    }
  };

  // Pre-Prompt initial location automatically on boot if not set
  useEffect(() => {
    if (!referenceLocation && navigator.geolocation) {
      setShowLocationPrePrompt(true);
    }
  }, []);

  // Listen for native install prompts
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleTriggerInstall = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult: { outcome: string }) => {
        if (choiceResult.outcome === "accepted") {
          console.log("User accepted the install prompt");
        }
        setDeferredPrompt(null);
      });
    }
  };

  const playDynamicLogoBark = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const now = ctx.currentTime;
      
      const barkSingle = (timeOffset: number) => {
        const time = now + timeOffset;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const noise = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        
        osc1.type = "sawtooth";
        osc1.frequency.setValueAtTime(145, time);
        osc1.frequency.quadraticRampToValueAtTime(370, time + 0.04);
        osc1.frequency.exponentialRampToValueAtTime(80, time + 0.16);
        
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(260, time);
        osc2.frequency.quadraticRampToValueAtTime(450, time + 0.04);
        osc2.frequency.exponentialRampToValueAtTime(100, time + 0.18);
        
        noise.type = "sawtooth";
        noise.frequency.setValueAtTime(750, time);
        
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(360, time);
        filter.Q.setValueAtTime(2.2, time);
        
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.3, time + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
        
        osc1.connect(filter);
        osc2.connect(filter);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        
        osc1.start(time);
        osc2.start(time);
        noise.start(time);
        osc1.stop(time + 0.18);
        osc1.stop(time + 0.18);
        noise.stop(time + 0.18);
      };
      
      barkSingle(0);
      barkSingle(0.18);
    } catch (e) {
      console.warn("Dynamic bark audio synthesizer was initiated but blocked by custom preferences:", e);
    }
  };

  // Filters State for browsing with durable client persistence
  const [filterType, setFilterType] = useState<"all" | "lost" | "found">(() => {
    const saved = localStorage.getItem("conectados_filter_type");
    return (saved as any) || "all";
  });
  const [filterSpecies, setFilterSpecies] = useState<"all" | "dog" | "cat">(() => {
    const saved = localStorage.getItem("conectados_filter_species");
    return (saved as any) || "all";
  });
  const [filterSize, setFilterSize] = useState<"all" | "small" | "medium" | "large">(() => {
    const saved = localStorage.getItem("conectados_filter_size");
    return (saved as any) || "all";
  });

  // Track and save filter changes
  useEffect(() => {
    localStorage.setItem("conectados_filter_type", filterType);
  }, [filterType]);

  useEffect(() => {
    localStorage.setItem("conectados_filter_species", filterSpecies);
  }, [filterSpecies]);

  useEffect(() => {
    localStorage.setItem("conectados_filter_size", filterSize);
  }, [filterSize]);

  // AI Match Dialog
  const [showMatchModal, setShowMatchModal] = useState<any | null>(null);

  // Active siren chime and attention-grabbing vibration for owner alerts
  useEffect(() => {
    if (showMatchModal) {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        
        // High-fidelity alarm chime sequence
        const playTone = (freq: number, start: number, duration: number) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, start);
          
          gain.gain.setValueAtTime(0, start);
          gain.gain.linearRampToValueAtTime(0.3, start + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
          
          osc.start(start);
          osc.stop(start + duration);
        };

        // Triple alarm sequence (Ring! Ring! Ring!)
        playTone(587.33, audioCtx.currentTime, 0.25); // D5
        playTone(880.00, audioCtx.currentTime + 0.15, 0.35); // A5
        playTone(1174.66, audioCtx.currentTime + 0.35, 0.5); // D6
      } catch (err) {
        // Safe lock
      }
    }
  }, [showMatchModal]);

  // Keep localStorage backup synchronized automatically in response to state updates!
  useEffect(() => {
    try {
      if (reports && reports.length > 0) {
        localStorage.setItem("conectados_reports", JSON.stringify(reports));
      }
    } catch (e) {
      console.warn("Storage sync report failed", e);
    }
  }, [reports]);

  useEffect(() => {
    try {
      if (registeredPets && registeredPets.length > 0) {
        localStorage.setItem("conectados_pets", JSON.stringify(registeredPets));
      }
    } catch (e) {
      console.warn("Storage sync pets failed", e);
    }
  }, [registeredPets]);

  useEffect(() => {
    try {
      if (notifications && notifications.length > 0) {
        localStorage.setItem("conectados_notifications", JSON.stringify(notifications));
      }
    } catch (e) {
      console.warn("Storage sync notifications failed", e);
    }
  }, [notifications]);

  // Load backend collections on mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [reportsRes, petsRes, notsRes] = await Promise.all([
        fetch("/api/reports"),
        fetch("/api/pets"),
        fetch("/api/notifications")
      ]);

      if (reportsRes.ok && petsRes.ok && notsRes.ok) {
        const reportsData = await reportsRes.json();
        const petsData = await petsRes.json();
        const notsData = await notsRes.json();

        // MERGE SYNC FOR EXTRA RESILIENCE (Render database wiped reset-proof)
        const localReports: PetReport[] = JSON.parse(localStorage.getItem("conectados_local_reports_pool") || "[]");
        const localPets: RegisteredPet[] = JSON.parse(localStorage.getItem("conectados_local_pets_pool") || "[]");
        const localNots: Notification[] = JSON.parse(localStorage.getItem("conectados_local_notifications_pool") || "[]");

        // 1. Combine Reports & Auto-Heal server if a local report is missing (after a server reset)
        const combinedReports = [...reportsData];
        localReports.forEach(localRep => {
          if (!combinedReports.some(r => r.id === localRep.id)) {
            combinedReports.push(localRep);
            
            // Quietly restore report on restarted server database
            if (navigator.onLine) {
              fetch("/api/reports", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(localRep)
              }).then(res => {
                if (res.ok) console.log("Healed database report on server:", localRep.id);
              }).catch(err => console.warn("Failed healing report:", err));
            }
          }
        });

        // 2. Combine Pets & Auto-Heal server if a local pet registration is missing
        const combinedPets = [...petsData];
        localPets.forEach(localPet => {
          if (!combinedPets.some(p => p.id === localPet.id)) {
            combinedPets.push(localPet);
            
            // Quietly restore pet on restarted server database
            if (navigator.onLine) {
              fetch("/api/pets", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(localPet)
              }).then(res => {
                if (res.ok) console.log("Healed database registered pet on server:", localPet.id);
              }).catch(err => console.warn("Failed healing pet:", err));
            }
          }
        });

        // 3. Combine Notifications & keep tracking in local persistent pool
        const combinedNots = [...notsData];
        const updatedLocalNots = [...localNots];
        combinedNots.forEach(srvNot => {
          if (!updatedLocalNots.some(ln => ln.id === srvNot.id)) {
            updatedLocalNots.push(srvNot);
          }
        });
        localStorage.setItem("conectados_local_notifications_pool", JSON.stringify(updatedLocalNots));

        // Display merge-synced states
        setReports(combinedReports);
        setRegisteredPets(combinedPets);
        setNotifications(updatedLocalNots);

        // Keep local backups up to date
        localStorage.setItem("conectados_reports", JSON.stringify(combinedReports));
        localStorage.setItem("conectados_pets", JSON.stringify(combinedPets));
        localStorage.setItem("conectados_notifications", JSON.stringify(updatedLocalNots));
      } else {
        triggerLocalBackupFallback();
      }
    } catch (err) {
      console.warn("Failed to sync backend state. Loading safe localStorage memory cache:", err);
      triggerLocalBackupFallback();
    } finally {
      setLoading(false);
    }
  };

  const triggerLocalBackupFallback = () => {
    try {
      const backupReps = localStorage.getItem("conectados_reports");
      const backupPets = localStorage.getItem("conectados_pets");
      const backupNots = localStorage.getItem("conectados_notifications");

      if (backupReps) setReports(JSON.parse(backupReps));
      if (backupPets) setRegisteredPets(JSON.parse(backupPets));
      if (backupNots) setNotifications(JSON.parse(backupNots));
    } catch (err) {
      console.error("Local storage recovery failed", err);
    }
  };

  const handleSelectLocation = (loc: Location) => {
    setSelectedLocation(loc);
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      // Optmistically mark read on local state
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      
      // Update read status inside local persistent backup pool
      try {
        const localNots: Notification[] = JSON.parse(localStorage.getItem("conectados_local_notifications_pool") || "[]");
        const updated = localNots.map(n => ({ ...n, read: true }));
        localStorage.setItem("conectados_local_notifications_pool", JSON.stringify(updated));
      } catch (err) {
        console.warn("Failed updating local persistent notification states", err);
      }

      await fetch("/api/notifications/read", { method: "POST" });
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolveReport = async (reportId: string) => {
    if (!confirm("¿Confirmas que esta mascota fue devuelta con su familia y deseas cerrar el reporte?")) return;

    try {
      const res = await fetch(`/api/reports/${reportId}/resolve`, { method: "PUT" });
      if (res.ok) {
        fetchData();
        alert("🎉 ¡Qué gran noticia! Gracias por colaborar con la comunidad.");
      } else {
        // Safe offline resolution fallback
        setReports(prev => prev.map(r => r.id === reportId ? { ...r, resolved: true } : r));
        alert("🎉 ¡Marcado como resuelto! Guardado en la memoria de tu celular.");
      }
    } catch (err) {
      console.error(err);
      setReports(prev => prev.map(r => r.id === reportId ? { ...r, resolved: true } : r));
      alert("🎉 ¡Marcado como resuelto! Guardado en la memoria de tu celular.");
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm("⚠️ ¿Estás seguro de que deseas eliminar esta publicación de forma definitiva del radar del barrio?")) return;
    try {
      const res = await fetch(`/api/reports/${reportId}`, { method: "DELETE" });
      if (res.ok) {
        fetchData();
        alert("🗑️ Publicación eliminada con éxito del radar comunitario.");
      } else {
        // Fallback for offline deletion in state
        setReports(prev => prev.filter(r => r.id !== reportId));
        alert("🗑️ Publicación retirada de la memoria de tu celular.");
      }
    } catch (err) {
      console.error(err);
      setReports(prev => prev.filter(r => r.id !== reportId));
      alert("🗑️ Publicación retirada de la memoria de tu celular.");
    }
  };

  const handleAddObservation = async (reportId: string) => {
    if (!commentText.trim()) {
      alert("Por favor, ingresa el texto de tu observación.");
      return;
    }

    const payload = {
      author: commentAuthor.trim() || undefined,
      text: commentText.trim()
    };

    try {
      const res = await fetch(`/api/reports/${reportId}/observation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        fetchData();
        setCommentText("");
        alert("✉️ ¡Observación compartida con éxito! Alertas enviadas a los guardianes.");
      } else {
        // Safe local state fallback when offline/demo
        const obsId = `obs-${Date.now()}`;
        setReports(prev => prev.map(r => {
          if (r.id === reportId) {
            const currentObs = r.observations || [];
            return {
              ...r,
              observations: [
                ...currentObs,
                { id: obsId, author: payload.author || "Vecino Anónimo", text: payload.text, createdAt: Date.now() }
              ]
            };
          }
          return r;
        }));
        setCommentText("");
        alert("✉️ Guardado con éxito en la memoria local de tu celular.");
      }
    } catch (err) {
      console.error(err);
      const obsId = `obs-${Date.now()}`;
      setReports(prev => prev.map(r => {
        if (r.id === reportId) {
          const currentObs = r.observations || [];
          return {
            ...r,
            observations: [
              ...currentObs,
              { id: obsId, author: payload.author || "Vecino Anónimo", text: payload.text, createdAt: Date.now() }
            ]
          };
        }
        return r;
      }));
      setCommentText("");
      alert("✉️ Guardado con éxito en la memoria local de tu celular.");
    }
  };

  const handleSelectNotificationReport = (reportId: string) => {
    setHighlightedReportId(reportId);
    setCurrentPane("flow-map");
  };

  // Filtered reports calculation
  const filteredReports = reports.filter((item) => {
    if (filterType !== "all" && item.type !== filterType) return false;
    if (filterSpecies !== "all" && item.petType !== filterSpecies) return false;
    if (filterSize !== "all" && item.size !== filterSize) return false;

    // Apply geographic zone restriction if configured (so registries and notifications only appear there!)
    if (geographicZone && item.location && item.location.address) {
      const addr = item.location.address.toLowerCase();
      const countryStr = (geographicZone.country || "").trim().toLowerCase();
      const provinceStr = (geographicZone.province || "").trim().toLowerCase();
      const cityStr = (geographicZone.city || "").trim().toLowerCase();
      const muniStr = (geographicZone.municipality || "").trim().toLowerCase();
      const barrioStr = (geographicZone.neighborhood || "").trim().toLowerCase();

      let textMatch = false;
      if (countryStr && addr.includes(countryStr)) textMatch = true;
      if (provinceStr && addr.includes(provinceStr)) textMatch = true;
      if (cityStr && addr.includes(cityStr)) textMatch = true;
      if (muniStr && addr.includes(muniStr)) textMatch = true;
      if (barrioStr && addr.includes(barrioStr)) textMatch = true;

      const isGeoSelectionDefined = countryStr || provinceStr || cityStr || muniStr || barrioStr;
      if (isGeoSelectionDefined && !textMatch) {
         return false; // Does not match the specified geographic filter
      }
    }

    // Apply distance limit filtering if radius and reference locations are set
    if (alertRadius && referenceLocation && item.location) {
      const distance = getDistanceKm(
        referenceLocation.lat,
        referenceLocation.lng,
        item.location.lat,
        item.location.lng
      );
      if (distance > alertRadius) return false;
    }

    return true;
  });

  // Calculate unread notification counter based on filtered notifications matching selected zone
  const filteredNotifications = notifications.filter((notif) => {
    // If notification has a report associated, we check if that report matches geographic filter
    if (notif.reportId) {
      const matchedReport = reports.find(r => r.id === notif.reportId);
      if (matchedReport) {
        return filteredReports.some(fr => fr.id === matchedReport.id);
      }
    }

    // Secondary message text check for geographic keyword context
    if (geographicZone) {
      const text = (notif.message || "" + notif.title || "").toLowerCase();
      const cityStr = (geographicZone.city || "").trim().toLowerCase();
      const muniStr = (geographicZone.municipality || "").trim().toLowerCase();
      const barrioStr = (geographicZone.neighborhood || "").trim().toLowerCase();
      const provinceStr = (geographicZone.province || "").trim().toLowerCase();

      const isGeoSelectionDefined = cityStr || muniStr || barrioStr || provinceStr;
      if (isGeoSelectionDefined) {
        let textMatch = false;
        if (cityStr && text.includes(cityStr)) textMatch = true;
        if (muniStr && text.includes(muniStr)) textMatch = true;
        if (barrioStr && text.includes(barrioStr)) textMatch = true;
        if (provinceStr && text.includes(provinceStr)) textMatch = true;
        if (notif.type === "system") textMatch = true; // Let general system announcements pass
        return textMatch;
      }
    }

    return true;
  });

  const unreadCount = filteredNotifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-[#070213] text-slate-100 flex flex-col font-sans pb-28 relative overflow-x-hidden selection:bg-pink-500 selection:text-white">
      {/* Immersive Cyber Glowing Ambience Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0 select-none">
        {/* Glowing Orb 1: Pink */}
        <div className="absolute top-[-5%] left-[-10%] w-[350px] h-[350px] sm:w-[500px] sm:h-[500px] rounded-full bg-pink-600/10 blur-[110px] animate-pulse-glow" style={{ animationDuration: '8s' }} />
        {/* Glowing Orb 2: Purple */}
        <div className="absolute bottom-[20%] right-[-10%] w-[380px] h-[380px] sm:w-[550px] sm:h-[550px] rounded-full bg-purple-600/10 blur-[130px] animate-pulse-glow" style={{ animationDuration: '11s' }} />
        {/* Glowing Orb 3: Cyan */}
        <div className="absolute top-[40%] left-[15%] w-[300px] h-[300px] sm:w-[450px] sm:h-[450px] rounded-full bg-cyan-600/5 blur-[100px] animate-pulse-glow" style={{ animationDuration: '14s' }} />
        {/* Subtle grid mesh overlay for high-tech digital retro look */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,white,transparent_80%)]" />
      </div>

      {/* Offline Alert Banner */}
      {!isOnline && !loading && (
        <div className="bg-red-600 border-b border-red-700 text-white text-[11px] font-black py-2.5 px-4 text-center z-[2000] flex items-center justify-center gap-1.5 animate-pulse select-none" id="offline-warn-banner">
          <span>📡 Modo Sin Internet</span>
          <span>•</span>
          <span>Puedes tomar fotos y reportar igual. Los datos se guardarán de forma segura en tu celular y se subirán solos al recuperar señal.</span>
        </div>
      )}
      {/* 2-Second pre-onboarding automatic brand transition splash */}
      {showStartup && (
        <StartupSplash onFinish={() => setShowStartup(false)} />
      )}

      {/* Immersive Splash Intro Ceremony */}
      {showIntro && (
        <WelcomeSplash 
          onComplete={(targetPane) => {
            setShowIntro(false);
            if (targetPane) {
              setCurrentPane(targetPane as any);
            } else {
              setCurrentPane("home");
            }
          }} 
          reportsCount={reports.filter(r => !r.resolved).length} 
          registeredCount={registeredPets.length} 
          onSetGeographicZone={handleSetGeographicZone}
        />
      )}

      {/* Interactive contextual Sambayón Tips advisor */}
      {!showIntro && (
        <SambayonAdvisor currentPane={currentPane} />
      )}

      {/* Main Premium Floating Header */}
      <header className="bg-slate-950/80 backdrop-blur-3xl border-b border-white/5 sticky top-0 z-[1200] shadow-2xl">
        <div className="max-w-md mx-auto px-5 py-3.5 flex items-center justify-between">
          <div 
            onClick={() => {
              setCurrentPane("home");
              setLogoWiggling(true);
              playDynamicLogoBark();
              setTimeout(() => setLogoWiggling(false), 800);
            }} 
            className="flex items-center gap-2.5 cursor-pointer selection:bg-transparent group"
          >
            <svg viewBox="0 0 100 100" className={`w-9 h-9 transition-all duration-300 inline-block transform ${
              logoWiggling 
                ? "animate-[bounce_0.4s_infinite] scale-125 rotate-12" 
                : "group-hover:scale-115 group-hover:rotate-6"
            }`}>
              <defs>
                <linearGradient id="tweedGradMini" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#b45309" />
                  <stop offset="100%" stop-color="#7c2d12" />
                </linearGradient>
                <linearGradient id="furWarmMini" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stop-color="#ff2e93" />
                  <stop offset="100%" stop-color="#a200ff" />
                </linearGradient>
              </defs>
              <g transform="translate(0, 5)">
                {/* Floppy Ears */}
                <path d="M 28 35 C 16 35, 10 60, 20 70 C 30 80, 40 65, 33 40 Z" fill="#92400e" stroke="#451a03" strokeWidth="2.5" />
                <path d="M 72 35 C 84 35, 90 60, 80 70 C 70 80, 60 65, 67 40 Z" fill="#92400e" stroke="#451a03" strokeWidth="2.5" />
                {/* Head */}
                <circle cx="50" cy="45" r="24" fill="url(#furWarmMini)" stroke="#451a03" strokeWidth="2.5" />
                {/* Muzzle */}
                <ellipse cx="50" cy="54" rx="15" ry="12" fill="#ffffff" stroke="#451a03" strokeWidth="2" />
                {/* Eyes */}
                <circle cx="38" cy="38" r="5" fill="#1e293b" />
                <circle cx="36" cy="36" r="2" fill="#ffffff" />
                <circle cx="62" cy="38" r="5" fill="#1e293b" />
                <circle cx="60" cy="36" r="2" fill="#ffffff" />
                {/* Nose */}
                <polygon points="45,49 55,49 50,54" fill="#1e293b" />
                {/* Cap */}
                <path d="M 25 25 C 25 -5, 75 -5, 75 25 Z" fill="url(#tweedGradMini)" stroke="#451a03" strokeWidth="2.5" />
                <path d="M 20 25 Q 50 28 80 25 L 75 20 Q 50 23 25 20 Z" fill="#9a3412" stroke="#451a03" strokeWidth="2" />
                {/* Lupa overlay */}
                <g transform="translate(68, 48) scale(0.6)">
                  <rect x="20" y="20" width="4" height="12" rx="2" fill="#78350f" stroke="#451a03" strokeWidth="1" transform="rotate(-30 22 26)" />
                  <circle cx="15" cy="15" r="9" fill="rgba(186, 230, 253, 0.55)" stroke="#fbbf24" strokeWidth="2" />
                </g>
              </g>
            </svg>
            <div>
              <h1 className="text-base font-black font-display tracking-tight text-white leading-tight flex items-center gap-1">
                Conectados
              </h1>
              <p className="text-[9px] text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-cyan-400 font-black tracking-wider uppercase">Búsqueda Asistida con IA</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsShareOpen(true)}
              className="text-[10px] bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 font-extrabold px-3 py-1.5 rounded-xl border border-cyan-500/30 transition flex items-center gap-1 active:scale-95 cursor-pointer shadow-[0_0_15px_rgba(0,240,255,0.15)]"
              title="Descargar o compartir"
            >
              <span>📱</span> Instalar
            </button>

            {currentPane !== "home" && (
              <button
                onClick={() => setCurrentPane("home")}
                className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/5 font-extrabold px-3 py-1.5 rounded-xl transition"
              >
                Menú
              </button>
            )}
          </div>
        </div>
      </header>

      {!isOnline && loading ? (
        <div className="flex-grow flex flex-col items-center justify-center p-6 text-center space-y-6 animate-fade-in my-auto max-w-sm mx-auto" id="offline-recovery-screen">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-fuchsia-500/20 rounded-full flex items-center justify-center animate-pulse">
              <span className="text-3xl animate-bounce">📡</span>
            </div>
            <div className="absolute inset-0 border-4 border-fuchsia-500 border-t-transparent rounded-full animate-spin" />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-black text-white">Sin conexión a Internet</h3>
            <p className="text-xs text-slate-300 leading-relaxed font-semibold">
              Quedó cargando... No logramos conectar con el servidor central de Conectados. Encuentra señal o intenta más tarde.
            </p>
          </div>

          <div className="bg-fuchsia-500/10 border border-fuchsia-500/25 rounded-2xl p-4 text-left space-y-2">
            <h4 className="text-[10px] font-black uppercase text-fuchsia-400 tracking-wider flex items-center gap-1">
              <span>💡</span> ¡Puedes usar la Cámara Offline!
            </h4>
            <p className="text-[10.5px] text-slate-300 leading-relaxed font-semibold">
              Puedes tomar la foto de la mascota perdida igual y completar los datos del reporte ahora mismo. Los guardaremos de forma segura en tu celular y se subirán automáticamente en cuanto tengas señal.
            </p>
          </div>

          <button
            onClick={() => {
              setLoading(false);
              setCurrentPane("flow-found");
            }}
            id="btn-force-offline-report"
            className="btn-3d-sky w-full py-3.5 text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            📸 Tomar Foto y Reportar Offline
          </button>
        </div>
      ) : loading ? (
        <div className="flex-grow flex flex-col items-center justify-center p-12">
          <div className="w-12 h-12 border-4 border-transparent border-t-fuchsia-500 border-r-cyan-400 rounded-full animate-spin shadow-[0_0_15px_rgba(255,46,147,0.4)]"></div>
          <p className="text-xs text-fuchsia-400 mt-4 font-mono uppercase tracking-widest animate-pulse">Sincronizando Bóveda Digital...</p>
        </div>
      ) : (
        <main className="max-w-md mx-auto px-4 pt-4 w-full flex-grow flex flex-col gap-4">
          
          {/* ========================================================
              PANE: HOME (CLEAN NATIVE MENU)
              ======================================================== */}
          {currentPane === "home" && (
            <div className="space-y-5 animate-fade-in flex-grow flex flex-col justify-between py-2">
              
              {/* TWO CORE EMERGENCY INTERACTIVE PATHS - PROMINENT AT THE VERY TOP */}
              <div className="space-y-4">
                
                {/* Pathway 1: Found pet (Encontré) */}
                <button
                  onClick={() => {
                    setSelectedLocation(null);
                    setCurrentPane("flow-found");
                  }}
                  id="btn-shortcut-found-pet"
                  className="btn-3d-emerald w-full text-left p-4 rounded-2xl flex items-start gap-4 shadow-lg group"
                >
                  <div className="bg-white/10 text-white w-11 h-11 rounded-xl flex items-center justify-center text-xl font-bold font-mono shadow-inner group-hover:scale-110 transition-transform flex-shrink-0">
                    🟢
                  </div>
                  <div>
                    <h3 className="text-white font-black text-sm flex items-center gap-1.5 leading-tight">
                      Encontré una mascota
                      <span className="text-[9px] uppercase tracking-wider font-extrabold bg-emerald-400/20 text-emerald-250 px-1.5 py-0.5 rounded leading-none">PASO A PASO</span>
                    </h3>
                    <p className="text-xs text-emerald-50/90 mt-1 font-semibold leading-relaxed">
                      Saca una foto para que la tecnología de inteligencia artificial la identifique y asigne coordenadas en el mapa.
                    </p>
                  </div>
                </button>

                {/* Pathway 2: Lost pet (Perdí) */}
                <button
                  onClick={() => {
                    setSelectedLocation(null);
                    setCurrentPane("flow-lost");
                  }}
                  id="btn-shortcut-lost-pet"
                  className="btn-3d-rose w-full text-left p-4 rounded-2xl flex items-start gap-4 shadow-lg group"
                >
                  <div className="bg-white/10 text-white w-11 h-11 rounded-xl flex items-center justify-center text-xl font-bold font-mono shadow-inner group-hover:scale-110 transition-transform flex-shrink-0">
                    🔴
                  </div>
                  <div>
                    <h3 className="text-white font-black text-sm flex items-center gap-1.5 leading-tight">
                      Perdí una mascota
                      <span className="text-[9px] uppercase tracking-wider font-extrabold bg-rose-400/20 text-rose-250 px-1.5 py-0.5 rounded leading-none">RÁPIDO</span>
                    </h3>
                    <p className="text-xs text-rose-50/90 mt-1 font-semibold leading-relaxed">
                      Sube una foto y llena los datos físicos de tu compañero para alertar al cuadrante.
                    </p>
                  </div>
                </button>

              </div>

              {/* Welcoming App Card with Detective Dog */}
              <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl text-center relative overflow-hidden">
                <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-fuchsia-500/15 rounded-full blur-xl" />
                <span className="text-4xl block mb-2 animate-bounce">🐶🔎</span>
                <h2 className="text-base font-black text-white">¡Hola, detective vecinal!</h2>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed max-w-sm mx-auto">
                  Te damos la bienvenida a <strong>Conectados</strong>. Cada reporte alimenta de inmediato el motor de búsqueda inteligente para buscar coincidencias.
                </p>
                
                {/* Stats Panel integrated beautifully inside */}
                <div className="mt-4 pt-4 border-t border-slate-800">
                  <StatsPanel 
                    reportsCount={reports.filter(r => !r.resolved).length} 
                    registeredCount={registeredPets.length} 
                  />
                </div>
              </div>

              {/* ZONA Y RADIO DE ALERTA DE CONFIGURACIÓN */}
              <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
                <div className="flex items-center gap-2.5 pb-2 border-b border-white/5">
                  <span className="text-2xl">📍</span>
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-white">Mi Zona y Radio de Alerta</h3>
                    <p className="text-[10px] text-slate-400">Filtra reportes según el radio que desees</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Reference Location / Zone config */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Dirección o Sector de Alerta:</label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          placeholder="Ingresa dirección, comuna, país..."
                          id="ref-location-address-home"
                          value={referenceLocation ? referenceLocation.address : ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setReferenceLocation(prev => prev ? { ...prev, address: val } : { lat: -31.4011, lng: -58.0197, address: val });
                          }}
                          className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500 font-sans text-white placeholder:text-slate-500 pr-8"
                        />
                        {referenceLocation?.address && (
                          <button
                            onClick={() => {
                              setReferenceLocation(null);
                            }}
                            className="absolute right-2.5 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-white font-extrabold text-xs"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      
                      <button
                        onClick={async () => {
                          if (!referenceLocation?.address) return;
                          try {
                            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(referenceLocation.address)}`);
                            if (res.ok) {
                              const results = await res.json();
                              if (results && results.length > 0) {
                                const first = results[0];
                                const lat = parseFloat(first.lat);
                                const lng = parseFloat(first.lon);
                                setReferenceLocation({
                                  lat,
                                  lng,
                                  address: first.display_name.split(",").slice(0, 3).join(",")
                                });
                                alert("📍 ¡Zona de Alerta actualizada con éxito!");
                              } else {
                                alert("No se encontró esa dirección. Intenta con un nombre de calle o comuna más genérico.");
                              }
                            }
                          } catch (err) {
                            console.error(err);
                          }
                        }}
                        className="btn-3d-sky px-3.5 py-2 text-xs font-black whitespace-nowrap"
                      >
                        Fijar Zona
                      </button>
                    </div>
                  </div>

                  {/* Radius buttons in km */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Radio de Búsqueda de Alertas:</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[1, 2, 5, 10, null].map((rad) => (
                        <button
                          key={rad === null ? "unlimited" : rad}
                          onClick={() => setAlertRadius(rad)}
                          className={`py-2 text-[10px] font-black rounded-xl text-center transition-all border ${
                            alertRadius === rad
                              ? "bg-gradient-to-r from-fuchsia-600 to-pink-500 border-fuchsia-400 text-white shadow-lg shadow-fuchsia-950/50 scale-105"
                              : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                          }`}
                        >
                          {rad === null ? "Sin Límite" : `${rad} km`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Active filter summary helper */}
                  {alertRadius && referenceLocation ? (
                    <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-3 text-[11px] text-cyan-300 flex items-center gap-2">
                      <span className="text-lg">🛡️📡</span>
                      <span>
                        Se muestran reportes localizados en un radio de <strong>{alertRadius} km</strong> de tu sector.
                      </span>
                    </div>
                  ) : (
                    <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 text-[11px] text-indigo-300 flex items-center gap-2">
                      <span className="text-lg">📢🔮</span>
                      <span>
                        Se muestran reportes sin restricciones de distancia comunitaria global.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Pathway 3: Private preventative Register */}
              <div className="space-y-3.5">
                <button
                  onClick={() => {
                    setCurrentPane("flow-register");
                  }}
                  id="btn-shortcut-vault-register"
                  className="w-full text-left bg-gradient-to-r from-blue-950 to-indigo-900/90 border border-blue-500/30 hover:border-blue-400 p-4 rounded-2xl shadow-lg transition-all duration-300 transform active:scale-98 group flex items-start gap-4"
                >
                  <div className="bg-blue-500 text-slate-950 w-11 h-11 rounded-xl flex items-center justify-center text-xl font-bold font-mono shadow-md group-hover:scale-105 transition-transform flex-shrink-0">
                    🛡️
                  </div>
                  <div>
                    <h3 className="text-white font-extrabold text-sm flex items-center gap-1.5">
                      Registro de Bóveda Privada
                      <span className="text-[8px] bg-blue-500/20 text-blue-400 font-extrabold px-1.5 py-0.5 rounded">AI SECURE ACCESO</span>
                    </h3>
                    <p className="text-xs text-blue-250/90 mt-1 font-medium leading-normal">
                      Resguardo predictivo estricto. No es público. Solo el sistema inteligente coteja de forma anónima para evitar fraudes.
                    </p>
                  </div>
                </button>
              </div>

              {/* Pathway 4: Download App & Permanent QR Badge (PWA Campaign block) */}
              <div className="space-y-3.5">
                <button
                  onClick={() => {
                    setIsShareOpen(true);
                  }}
                  id="btn-shortcut-download-pwa"
                  className="w-full text-left bg-gradient-to-r from-purple-950/50 to-indigo-950/40 border border-fuchsia-500/30 hover:border-fuchsia-400 p-4 rounded-2xl shadow-lg transition-all duration-300 transform active:scale-98 group flex items-start gap-4 shadow-[0_5px_15px_rgba(255,46,147,0.15)]"
                >
                  <div className="bg-gradient-to-tr from-pink-500 to-fuchsia-500 text-white w-11 h-11 rounded-xl flex items-center justify-center text-xl font-bold font-mono shadow-md group-hover:scale-105 transition-transform flex-shrink-0 animate-pulse">
                    📱
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-extrabold text-sm flex items-center gap-1.5">
                      Descargar App y QR Gratis
                      <span className="text-[8px] bg-fuchsia-500/20 text-fuchsia-400 font-extrabold px-1.5 py-0.5 rounded animate-cyber-pulse">ACCESO DIRECTO</span>
                    </h3>
                    <p className="text-xs text-fuchsia-200/80 mt-1 font-medium leading-normal">
                      Instala Conectados en tu celular y genera un código QR sin vencimiento para el collar de tu mascota o folletos comunitarios.
                    </p>
                  </div>
                </button>
              </div>

              {/* MINI QUICK SHORTCUT DIRECT KEYS */}
              <div className="pt-4 border-t border-slate-800 space-y-2.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block text-center">
                  🔍 Accesos directos de la comunidad
                </span>
                
                <div className="grid grid-cols-3 gap-2">
                  
                  {/* Shortcut 1: Map Explorer */}
                  <button
                    onClick={() => {
                      setViewMode("map");
                      setCurrentPane("flow-map");
                    }}
                    className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition active:scale-95 text-center"
                  >
                    <span className="text-xl">🗺️</span>
                    <span className="text-[10px] font-bold text-slate-300 mt-1.5">Ver Mapa</span>
                  </button>

                  {/* Shortcut 2: Scroll Feed Alerts list */}
                  <button
                    onClick={() => {
                      setViewMode("list");
                      setCurrentPane("flow-list");
                    }}
                    className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition active:scale-95 text-center"
                  >
                    <span className="text-xl">📋</span>
                    <span className="text-[10px] font-bold text-slate-300 mt-1.5">Alimentador</span>
                  </button>

                  {/* Shortcut 3: Notification center (with unread counter) */}
                  <button
                    onClick={() => {
                      setCurrentPane("flow-notifications");
                    }}
                    className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition active:scale-95 text-center relative"
                  >
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 bg-emerald-500 text-slate-950 text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center animate-bounce shadow">
                        {unreadCount}
                      </span>
                    )}
                    <span className="text-xl">🔔</span>
                    <span className="text-[10px] font-bold text-slate-300 mt-1.5">Matches AI</span>
                  </button>

                </div>
              </div>

              {/* Private Security explanation widget */}
              <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-850 text-slate-400 text-[11px] leading-relaxed flex items-center gap-2.5">
                <span className="text-xl select-none">👮‍♂️</span>
                <p>
                  <strong>¿Cómo funciona el emparejamiento preventivo?</strong> Las fotos guardadas en la bóveda privada son encriptadas. La inteligencia de la app actúa de puente neutral, avisándote de inmediato si alguien de tu cuadrante halla tu mascota.
                </p>
              </div>

            </div>
          )}

          {/* ========================================================
              PANE: FLOW - FOUND (🟢 PHOTO FIRST STEP-BY-STEP REC)
              ======================================================== */}
          {currentPane === "flow-found" && (
            <div className="animate-fade-in space-y-4">
              <PetReportForm
                initialType="found"
                selectedLocation={selectedLocation}
                onSelectMapLocation={handleSelectLocation}
                onSuccess={(res) => {
                  try {
                    if (res && res.report) {
                      registerLocalReport(res.report);
                    }
                  } catch (err) {
                    console.warn("Failed saving report local backup", err);
                  }
                  fetchData();
                  setCurrentPane("home");
                  setSelectedLocation(null);
                  if (res.matchFound && res.matchDetail) {
                    setShowMatchModal(res.matchDetail);
                  } else {
                    alert("📢 ¡Alerta de mascota encontrada publicada exitosamente! El motor inteligente continuará buscando coincidencias en privado.");
                  }
                }}
                onCancel={() => {
                  setCurrentPane("home");
                  setSelectedLocation(null);
                }}
              />
            </div>
          )}

          {/* ========================================================
              PANE: FLOW - LOST (🔴 DETAILS & MAP)
              ======================================================== */}
          {currentPane === "flow-lost" && (
            <div className="animate-fade-in space-y-4">
              <PetReportForm
                initialType="lost"
                selectedLocation={selectedLocation}
                onSelectMapLocation={handleSelectLocation}
                onSuccess={(res) => {
                  try {
                    if (res && res.report) {
                      registerLocalReport(res.report);
                    }
                  } catch (err) {
                    console.warn("Failed saving report local backup", err);
                  }
                  fetchData();
                  setCurrentPane("home");
                  setSelectedLocation(null);
                  if (res.matchFound && res.matchDetail) {
                    setShowMatchModal(res.matchDetail);
                  } else {
                    alert("📢 ¡Alerta de Mascota Perdida publicada! Los vecinos pertenecientes a tu cuadrante han sido notificados.");
                  }
                }}
                onCancel={() => {
                  setCurrentPane("home");
                  setSelectedLocation(null);
                }}
              />
            </div>
          )}

          {/* ========================================================
              PANE: FLOW - REGISTER PREVENTIVE (🛡️ PRIVATE VAULT)
              ======================================================== */}
          {currentPane === "flow-register" && (
            <div className="animate-fade-in">
              <RegisterPetForm
                onSuccess={(pet) => {
                  try {
                    if (pet) {
                      registerLocalPet(pet);
                    }
                  } catch (err) {
                    console.warn("Failed saving pet local backup", err);
                  }
                  fetchData();
                  setCurrentPane("home");
                  alert(`🛡️ ¡${pet.name} ha sido guardado de forma privada en la bóveda! El sistema de búsqueda inteligente está listo para emparejar si alguien lo halla.`);
                }}
                onCancel={() => {
                  setCurrentPane("home");
                }}
              />
            </div>
          )}

          {/* ========================================================
              PANE: FLOW - MAP EXPLORER  (🗺️ VIEW MAP PLACES)
              ======================================================== */}
          {currentPane === "flow-map" && (
            <div className="animate-fade-in space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1">
                  <span>🗺️</span> Mapa de Alertas Comunitarias
                </h3>
                <button
                  onClick={() => setCurrentPane("home")}
                  className="text-xs text-fuchsia-400 hover:underline font-bold"
                >
                  ← Volver al Panel
                </button>
              </div>

              {/* MAP CRITERIA FILTERS BAR */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-wrap items-center gap-2">
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="text-[11px] bg-slate-900 text-slate-200 border border-slate-700 px-2.5 py-1.5 rounded-lg focus:outline-none"
                >
                  <option value="all">Situación: Todo</option>
                  <option value="lost">🔴 Perdidos</option>
                  <option value="found">🟢 Encontrados</option>
                </select>

                <select
                  value={filterSpecies}
                  onChange={(e) => setFilterSpecies(e.target.value as any)}
                  className="text-[11px] bg-slate-900 text-slate-200 border border-slate-700 px-2.5 py-1.5 rounded-lg focus:outline-none"
                >
                  <option value="all">Especie: Todas</option>
                  <option value="dog">🐶 Perros</option>
                  <option value="cat">🐱 Gatos</option>
                </select>

                <select
                  value={filterSize}
                  onChange={(e) => setFilterSize(e.target.value as any)}
                  className="text-[11px] bg-slate-900 text-slate-200 border border-slate-700 px-2.5 py-1.5 rounded-lg focus:outline-none"
                >
                  <option value="all">Tamaño: Todos</option>
                  <option value="small">Pequeño</option>
                  <option value="medium">Mediano</option>
                  <option value="large">Grande</option>
                </select>

                <select
                  value={alertRadius === null ? "unlimited" : alertRadius.toString()}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAlertRadius(val === "unlimited" ? null : parseInt(val));
                  }}
                  className="text-[11px] bg-slate-900 text-slate-200 border border-slate-700 px-2.5 py-1.5 rounded-lg focus:outline-none font-bold text-fuchsia-400"
                >
                  <option value="unlimited">🌐 Radio: Sin Límite</option>
                  <option value="1">📡 Radio: 1 km</option>
                  <option value="2">📡 Radio: 2 km</option>
                  <option value="5">📡 Radio: 5 km</option>
                  <option value="10">📡 Radio: 10 km</option>
                </select>
              </div>

              <div className="h-[430px] rounded-2xl overflow-hidden border border-slate-800 shadow-xl">
                <MapView
                  reports={filteredReports}
                  onSelectLocation={handleSelectLocation}
                  selectedLocation={selectedLocation}
                  highlightedReportId={highlightedReportId}
                  referenceLocation={referenceLocation}
                  alertRadius={alertRadius}
                />
              </div>

              {selectedLocation && (
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-1">
                  <span className="text-slate-400">Coordenada seleccionada:</span>
                  <div className="text-fuchsia-400 font-bold">{selectedLocation.address}</div>
                  <div className="flex gap-2 pt-1.5">
                    <button
                      onClick={() => setCurrentPane("flow-found")}
                      className="text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold p-2 rounded-lg flex-1 text-center"
                    >
                      Reportar Encontrado Aquí
                    </button>
                    <button
                      onClick={() => setCurrentPane("flow-lost")}
                      className="text-[10px] bg-rose-600 hover:bg-rose-700 text-white font-bold p-2 rounded-lg flex-1 text-center"
                    >
                      Reportar Perdido Aquí
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              PANE: FLOW - LIST EXPLORER  (📋 FEED DETAILED ALERTS)
              ======================================================== */}
          {currentPane === "flow-list" && (
            <div className="animate-fade-in space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  📋 Alimentador de Alertas Vecinales
                </h3>
                <button
                  onClick={() => setCurrentPane("home")}
                  className="text-xs text-fuchsia-400 hover:underline font-bold"
                >
                  ← Volver
                </button>
              </div>

              {/* Feed Filters */}
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between gap-1.5">
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="text-[11px] bg-slate-900 text-slate-200 border border-slate-850 px-2 py-1 rounded focus:outline-none"
                >
                  <option value="all">Situación: Todo</option>
                  <option value="lost">🔴 Perdidos</option>
                  <option value="found">🟢 Encontrados</option>
                </select>

                <select
                  value={filterSpecies}
                  onChange={(e) => setFilterSpecies(e.target.value as any)}
                  className="text-[11px] bg-slate-900 text-slate-200 border border-slate-850 px-2 py-1 rounded focus:outline-none"
                >
                  <option value="all">Especie: Todas</option>
                  <option value="dog">🐶 Perro</option>
                  <option value="cat">🐱 Gato</option>
                </select>
              </div>

              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                {filteredReports.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs bg-slate-950 rounded-2xl border border-slate-800/80">
                    Ninguna alerta corresponde a los filtros ingresados.
                  </div>
                ) : (
                  filteredReports.map((pet) => (
                    <div
                      key={pet.id}
                      className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden flex flex-col shadow-lg"
                    >
                      <div className="h-44 relative bg-slate-900 flex items-center justify-center overflow-hidden">
                        {pet.image.startsWith("data:image/svg+xml") ? (
                          <div
                            className="w-full h-full flex items-center justify-center p-4 bg-slate-950"
                            dangerouslySetInnerHTML={{ __html: pet.image }}
                          />
                        ) : (
                          <img src={pet.image} alt={pet.petType} className="w-full h-full object-cover" />
                        )}
                        <span className={`absolute top-2 left-2 text-[10px] px-2.5 py-1 rounded-full font-bold text-white shadow-md
                          ${pet.type === 'lost' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
                          {pet.type === 'lost' ? '🔴 Perdido' : '🟢 Encontrado'}
                        </span>
                        <span className="absolute bottom-2 right-2 text-[10px] bg-slate-950/90 text-slate-300 font-mono px-2 py-1 rounded border border-slate-800">
                          {pet.date} {pet.hour}
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-lg">{pet.petType === 'dog' ? '🐶' : '🐱'}</span>
                            <h3 className="font-extrabold text-white text-sm capitalize">
                              {pet.petType === 'dog' ? 'Perro' : 'Gato'} • {pet.color}
                            </h3>
                          </div>
                          <p className="text-xs text-slate-300 italic mt-1.5 leading-relaxed bg-slate-900/50 p-2.5 rounded-lg border border-slate-900">
                            "{pet.description}"
                          </p>
                          <div className="text-[11px] text-slate-400 mt-2 flex items-start gap-1">
                            <span>📍</span>
                            <span className="font-medium text-slate-300">{pet.location.address}</span>
                          </div>
                          
                          <div className="mt-4 p-3 bg-slate-900 border border-slate-800 rounded-2xl space-y-2.5">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Contacto:</span>
                              <span className="text-xs font-black text-fuchsia-400">{pet.contactInfo}</span>
                            </div>
                            <div className="flex gap-2 w-full">
                              <a 
                                href={`tel:${pet.contactInfo}`} 
                                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-2 rounded-xl font-extrabold text-[11px] uppercase text-center transition-all tracking-wide active:scale-95 shadow-md shadow-indigo-900/10 flex items-center justify-center gap-1.5"
                              >
                                📞 Llamar
                              </a>
                              <a 
                                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                                  `🚨 *CONECTADOS: ALERTA DE MASCOTA* 🐾\n\n` +
                                  `• *Estado:* ${pet.type === 'lost' ? '🔴 EXTRAVIADO' : '🟢 AVISTADO/ENCONTRADO'}\n` +
                                  `• *Mascota:* ${pet.petType === 'dog' ? '🐶 Perro' : '🐱 Gato'} color ${pet.color}\n` +
                                  `• *Ubicación:* ${pet.location.address}\n` +
                                  `• *Contacto:* ${pet.contactInfo}\n\n` +
                                  `📢 *¡Por favor, ayuda a difundir en los grupos de vecinos!* Revisa el mapa interactivo aquí: ${window.location.origin}`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-xl font-extrabold text-[11px] uppercase text-center flex items-center justify-center gap-1.5 transition-all tracking-wide active:scale-95 shadow-md shadow-emerald-900/10"
                                title="Difundir en grupos de WhatsApp"
                              >
                                <span>🟢 Difundir WA</span>
                              </a>
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-850 flex items-center justify-between gap-2 flex-wrap">
                          <button
                            onClick={() => {
                              setHighlightedReportId(pet.id);
                              setCurrentPane("flow-map");
                            }}
                            className="text-xs text-slate-450 hover:text-white font-semibold transition"
                          >
                            Ver en mapa 🗺️
                          </button>
                          
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              onClick={() => handleDeleteReport(pet.id)}
                              className="text-[10px] bg-rose-500/10 text-rose-450 border border-rose-500/20 px-2 py-1 rounded hover:bg-rose-500/20 font-black transition-all flex items-center gap-0.5"
                              title="Retirar esta publicación de forma permanente"
                            >
                              ❌ Eliminar
                            </button>

                            <button
                              onClick={() => handleResolveReport(pet.id)}
                              className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded hover:bg-emerald-500/20 font-black transition-all"
                            >
                              Marcar Encontrado 🎉
                            </button>
                          </div>
                        </div>

                        {/* Collapsible observations panel */}
                        <div className="mt-2.5 pt-2 border-t border-slate-850">
                          <button
                            onClick={() => setExpandedCommentsId(expandedCommentsId === pet.id ? null : pet.id)}
                            className="w-full bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-350 hover:text-slate-200 py-1.5 px-3 rounded-lg text-[10px] font-black tracking-wider uppercase flex items-center justify-between transition-all"
                          >
                            <span>💬 Observaciones ({pet.observations?.length || 0})</span>
                            <span>{expandedCommentsId === pet.id ? "▲ Cerrar" : "▼ Contribuir / Ver"}</span>
                          </button>

                          {expandedCommentsId === pet.id && (
                            <div className="mt-2 p-3 bg-slate-950/90 rounded-xl border border-slate-800/60 space-y-3 animate-fade-in text-left">
                              <span className="text-[9px] uppercase font-bold tracking-widest text-slate-500 block">
                                Reportes y Mensajes del Barrio:
                              </span>

                              {(!pet.observations || pet.observations.length === 0) ? (
                                <p className="text-[10px] text-slate-500 italic">No hay aportes para este reporte. Si tienes información o viste al pichicho, ¡escribe un mensaje!</p>
                              ) : (
                                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                                  {pet.observations.map((obs: any) => (
                                    <div key={obs.id} className="p-2 bg-slate-900 rounded-lg border border-slate-800/40 text-[10.5px] space-y-1">
                                      <div className="flex justify-between text-[8px] text-fuchsia-500/85 font-black">
                                        <span>👤 {obs.author || "Vecino Anónimo"}</span>
                                        <span>{new Date(obs.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                      </div>
                                      <p className="text-slate-300 leading-snug font-medium font-sans">"{obs.text}"</p>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Form to submit comment or message */}
                              <div className="border-t border-slate-800/80 pt-2 space-y-1.5">
                                <span className="text-[9px] font-extrabold text-fuchsia-400 uppercase tracking-widest block">Aportar observación:</span>
                                <div className="grid grid-cols-12 gap-1.5">
                                  <input
                                    type="text"
                                    placeholder="Tu Alias (ej: Juan)"
                                    value={commentAuthor}
                                    onChange={(e) => setCommentAuthor(e.target.value)}
                                    className="col-span-4 text-[10px] py-1 px-1.5 bg-slate-900 border border-slate-800 rounded-lg text-white focus:outline-none placeholder-slate-600 font-bold"
                                  />
                                  <input
                                    type="text"
                                    placeholder="¿Sabes de quién es o por dónde anda?"
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    className="col-span-8 text-[10px] py-1 px-1.5 bg-slate-900 border border-slate-800 rounded-lg text-white focus:outline-none placeholder-slate-600 font-bold"
                                  />
                                </div>
                                <button
                                  onClick={() => handleAddObservation(pet.id)}
                                  className="w-full py-1 bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white font-black text-[9px] uppercase tracking-wider rounded-md transition duration-150"
                                >
                                  Compartir Aporte 🐾✉️
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ========================================================
              PANE: FLOW - NOTIFICATIONS (🔔 LIVE MATCHES LIST)
              ======================================================== */}
          {currentPane === "flow-notifications" && (
            <div className="animate-fade-in space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <span>🔔</span> Centro de Coincidencias con Inteligencia Artificial
                </h3>
                <button
                  onClick={() => setCurrentPane("home")}
                  className="text-xs text-fuchsia-400 hover:underline font-bold"
                >
                  ← Volver
                </button>
              </div>

              {/* Notification feed wrapper */}
              <NotificationFeed
                notifications={filteredNotifications}
                onMarkAllRead={handleMarkAllNotificationsRead}
                onSelectReport={handleSelectNotificationReport}
              />

              {/* Preventative Pet Register Vault visual overview */}
              <div className="bg-slate-950 border border-slate-800 rounded-3xl p-4 shadow-xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div>
                    <h3 className="text-xs font-black font-display uppercase text-white tracking-wider flex items-center gap-1.5">
                      <span>🕵️‍♂️🔒</span> Tu Bóveda de Resguardo
                    </h3>
                    <p className="text-[10px] text-slate-400">Totalmente ocultas en la comunidad para tu tranquilidad</p>
                  </div>
                  <button
                    onClick={() => {
                      setCurrentPane("flow-register");
                    }}
                    className="text-[10px] font-bold text-blue-400 hover:underline"
                  >
                    + Agregar
                  </button>
                </div>

                <div className="space-y-2 max-h-[220px] overflow-y-auto">
                  {registeredPets.length === 0 ? (
                    <div className="p-4 text-center text-slate-500 text-xs italic">
                      No has agregado huellas preventivas aún.
                    </div>
                  ) : (
                    registeredPets.map((pet) => (
                      <div key={pet.id} className="flex items-center gap-3 p-2 bg-slate-900/50 rounded-xl border border-slate-900/60">
                        {pet.image.startsWith("data:image/svg+xml") ? (
                          <div 
                            className="w-10 h-10 rounded-lg overflow-hidden border border-slate-800 bg-slate-950 flex-shrink-0 flex items-center justify-center p-0.5"
                            dangerouslySetInnerHTML={{ __html: pet.image }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-800 bg-slate-950 flex-shrink-0 flex items-center justify-center p-0.5">
                            <img src={pet.image} alt={pet.name} className="w-full h-full object-cover rounded" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                            {pet.name}
                            <span className="text-[9px] px-1.5 py-0.2 bg-blue-500/10 text-blue-400 rounded">
                              🔒 Privado
                            </span>
                          </h4>
                          <p className="text-[9px] text-slate-400">
                            Color: {pet.color} • Dueño: {pet.ownerName}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

        </main>
      )}

      {/* Matching Modal Alert for automatic coincidences */}
      {showMatchModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[5000] flex items-center justify-center p-4">
          {/* Animated radar-pulse parent casing */}
          <div className="bg-slate-900 rounded-3xl max-w-sm w-full shadow-[0_0_50px_rgba(16,185,129,0.3)] p-6 border-2 border-emerald-500 animate-scale-up relative text-slate-100 ring-8 ring-emerald-500/10 overflow-hidden">
            {/* Ambient scanning light lines */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-500/5 to-transparent h-1/2 w-full animate-bounce pointer-events-none" />
            
            <div className="relative z-10">
              <span className="text-5xl block text-center mb-2 animate-bounce">🕵️‍♂️✨🔍</span>
              
              <div className="bg-gradient-to-r from-pink-500 to-fuchsia-600 text-white rounded-xl p-2.5 text-center text-[10px] font-black uppercase tracking-wider mb-4 animate-pulse shadow-md">
                🔍 POSIBLE COINCIDENCIA DETECTADA POR IA
              </div>
              
              <h3 className="text-lg font-black text-white text-center leading-snug">
                “Apareció un perrito o gatito con <span className="text-fuchsia-400 underline underline-offset-4 decoration-2">{showMatchModal.confidence}%</span> de similitud”
              </h3>
              
              <div className="my-4 text-center">
                <div className="inline-flex items-center gap-1.5 bg-slate-950 border border-slate-800 px-3.5 py-1 rounded-full text-[11px] font-black text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-ping" />
                  Analizado por el Detective Diago
                </div>
                <p className="text-xs text-slate-300 mt-3 italic leading-relaxed bg-slate-950 p-3.5 rounded-2xl border border-slate-850">
                  "{showMatchModal.reasoning}"
                </p>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-2 text-xs text-slate-300">
                <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                  <span className="text-slate-500 text-[10px] uppercase font-mono">Guardián Registrado:</span>
                  <span className="font-extrabold text-white text-sm">{showMatchModal.detectedOwner}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 text-[10px] uppercase font-mono">Teléfono Urgente:</span>
                  <a 
                    href={`tel:${showMatchModal.detectedPhone}`} 
                    className="font-black text-fuchsia-400 hover:text-fuchsia-300 bg-fuchsia-500/10 border border-fuchsia-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1"
                  >
                    <span>📞</span> {showMatchModal.detectedPhone}
                  </a>
                </div>
              </div>

              {/* Feedback buttons */}
              <div className="mt-4 p-3 bg-slate-950/60 rounded-xl border border-slate-850/85 text-center space-y-2">
                <span className="text-[10px] font-black uppercase text-fuchsia-400 tracking-wider">¿Se trata de tu mascota?</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      alert("💖 ¡Qué maravillosa noticia! El reporte ha sido registrado como resuelto con éxito. ¡Tu pichicho regresa al hogar!");
                      if (showMatchModal.reportId) {
                        handleResolveReport(showMatchModal.reportId);
                      }
                      setShowMatchModal(null);
                    }}
                    className="py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-extrabold rounded-lg transition"
                  >
                    Sí, ¡es mi mascota! 💕
                  </button>
                  <button
                    onClick={() => {
                      alert("⚠️ Entendido. Seguiremos vigilando el sector con lupa para encontrar a tu compañerito.");
                      setShowMatchModal(null);
                    }}
                    className="py-2 bg-slate-805 hover:bg-slate-750 text-slate-350 border border-slate-700 text-[10px] font-extrabold rounded-lg transition"
                  >
                    No es mi mascota 😔
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `🎯 COINCIDENCIA DETECTADA POR IA CONECTADOS - RADAR DIAGO 🐾✨\n\n` +
                    `Se detectó un perrito/gatito con un *${showMatchModal.confidence}%* de similitud física.\n\n` +
                    `👤 *Dueño:* ${showMatchModal.detectedOwner}\n` +
                    `📞 *Teléfono de Contacto:* ${showMatchModal.detectedPhone}\n\n` +
                    `🔍 *Rasgos sugeridos:* ${showMatchModal.reasoning}\n\n` +
                    `📢 ¡Ayuda a difundir para verificar con su familia! Revisa el mapa aquí: ${window.location.origin}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-500 text-slate-950 font-black text-[11px] uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-1.5 transition-all text-center"
                >
                  <span>📢 Difundir Coincidencia</span>
                </a>
                <button
                  onClick={() => setShowMatchModal(null)}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-750 text-slate-350 font-bold text-[10px] uppercase rounded-lg transition"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Beautiful App Floating Bottom Bar */}
      <div className="fixed bottom-4 left-4 right-4 z-[1100] max-w-md mx-auto animate-fade-in">
        <footer className="h-16 bg-slate-950/90 backdrop-blur-3xl border border-white/10 rounded-2xl flex items-center justify-around shadow-[0_20px_50px_rgba(0,0,0,0.8)] px-3">
          <button 
            onClick={() => setCurrentPane("home")}
            className={`flex flex-col items-center justify-center w-14 h-14 transition-all duration-300 active:scale-90 ${currentPane === "home" ? "text-fuchsia-400 scale-110 font-black drop-shadow-[0_0_10px_rgba(255,46,147,0.7)]" : "text-slate-400 hover:text-slate-200 hover:scale-105"}`}
          >
            <span className="text-xl">🏠</span>
            <span className="text-[10px] mt-0.5 tracking-wider font-extrabold uppercase">Inicio</span>
          </button>

          <button 
            onClick={() => {
              setViewMode("map");
              setCurrentPane("flow-map");
            }}
            className={`flex flex-col items-center justify-center w-14 h-14 transition-all duration-300 active:scale-90 ${currentPane === "flow-map" ? "text-fuchsia-400 scale-110 font-black drop-shadow-[0_0_10px_rgba(255,46,147,0.7)]" : "text-slate-400 hover:text-slate-200 hover:scale-105"}`}
          >
            <span className="text-xl">🗺️</span>
            <span className="text-[10px] mt-0.5 tracking-wider font-extrabold uppercase">Mapa</span>
          </button>

          <button 
            onClick={() => {
              setViewMode("list");
              setCurrentPane("flow-list");
            }}
            className={`flex flex-col items-center justify-center w-14 h-14 transition-all duration-300 active:scale-90 ${currentPane === "flow-list" ? "text-fuchsia-400 scale-110 font-black drop-shadow-[0_0_10px_rgba(255,46,147,0.7)]" : "text-slate-400 hover:text-slate-200 hover:scale-105"}`}
          >
            <span className="text-xl">📋</span>
            <span className="text-[10px] mt-0.5 tracking-wider font-extrabold uppercase">Gente</span>
          </button>

          <button 
            onClick={() => setCurrentPane("flow-notifications")}
            className={`flex flex-col items-center justify-center w-14 h-14 transition-all duration-300 active:scale-90 relative ${currentPane === "flow-notifications" ? "text-fuchsia-400 scale-110 font-black drop-shadow-[0_0_10px_rgba(255,46,147,0.7)]" : "text-slate-400 hover:text-slate-200 hover:scale-105"}`}
          >
            {unreadCount > 0 && (
              <span className="absolute top-1 right-2.5 bg-emerald-500 rounded-full w-2.5 h-2.5 animate-bounce shadow-md shadow-emerald-950" />
            )}
            <span className="text-xl">🔔</span>
            <span className="text-[10px] mt-0.5 tracking-wider font-extrabold uppercase">Avisos</span>
          </button>
        </footer>
      </div>

      {/* Share / Install Modal with dynamic QR Code */}
      <ShareAppModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        deferredPrompt={deferredPrompt}
        onTriggerInstall={handleTriggerInstall}
      />

      {/* Pre-Location Custom Spanish Prompt Modal */}
      {showLocationPrePrompt && (
        <div className="fixed inset-0 z-[6000] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in" id="location-preprompt-root">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full text-center relative shadow-2xl space-y-5">
            <span className="text-4xl block animate-bounce">📍</span>
            <h3 className="text-lg font-black text-white">Activar Ubicación</h3>
            <p className="text-xs text-slate-350 leading-relaxed font-semibold">
              Conectados necesita acceder a tu ubicación actual para mostrarte las alertas, mapas y mascotas perdidas de tu propio barrio de forma segura y en tiempo real.
            </p>
            
            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => {
                  setShowLocationPrePrompt(false);
                  triggerGPSDetection();
                }}
                className="w-full py-3 bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition hover:opacity-100 cursor-pointer"
              >
                🟢 Permitir por GPS
              </button>
              
              <button
                onClick={() => {
                  setShowLocationPrePrompt(false);
                  setReferenceLocation({
                    lat: -31.4011,
                    lng: -58.0197,
                    address: "Concordia, Entre Ríos (Por defecto)"
                  });
                  alert("💡 Se configuró la ubicación por defecto (Concordia, Entre Ríos). Puedes modificar tu dirección o barrio de búsqueda manualmente en el menú principal.");
                }}
                className="w-full py-3 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 font-extrabold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer"
              >
                ❌ Ingresar manualmente
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
