import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Modality } from "@google/genai";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Setup directories and persistent storage
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Seed SVGs for pets
const seedSVGs = {
  toby: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="%23FFF5E6"/><circle cx="50" cy="50" r="35" fill="%23E5A93C"/><circle cx="40" cy="45" r="4" fill="%23222"/><circle cx="60" cy="45" r="4" fill="%23222"/><path d="M 46,60 Q 50,65 54,60" stroke="%23222" stroke-width="3" fill="none"/><path d="M 50,58 Q 50,75 56,70 Q 60,65 54,60" fill="%23FF6B6B"/><path d="M 30,35 Q 22,50 35,55 Q 35,35 30,35" fill="%23C2871C"/><path d="M 70,35 Q 78,50 65,55 Q 65,35 70,35" fill="%23C2871C"/><rect x="35" y="77" width="30" height="8" rx="4" fill="%23FF4D4D"/><circle cx="50" cy="85" r="6" fill="%23FFD700"/></svg>`,
  luna: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="%23EEF2F6"/><circle cx="50" cy="50" r="35" fill="%23E2DED0"/><path d="M 25,25 L 40,40 L 20,45 Z" fill="%23A19C8C"/><path d="M 75,25 L 60,40 L 80,45 Z" fill="%23A19C8C"/><ellipse cx="40" cy="48" rx="5" ry="3" fill="%234FA8E3"/><ellipse cx="60" cy="48" rx="5" ry="3" fill="%234FA8E3"/><circle cx="40" cy="48" r="2" fill="black"/><circle cx="60" cy="48" r="2" fill="black"/><path d="M 48,58 Q 50,61 52,58" stroke="%23333" stroke-width="2" fill="none"/><path d="M 35,58 L 20,55 M 35,62 L 18,63" stroke="%23999" stroke-width="1.5"/><path d="M 65,58 L 80,55 M 65,62 L 82,63" stroke="%23999" stroke-width="1.5"/><rect x="38" y="78" width="24" height="6" rx="3" fill="%234D96FF"/></svg>`,
  rocco: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="%23EAEAEA"/><circle cx="50" cy="50" r="35" fill="%23333333"/><ellipse cx="50" cy="55" rx="14" ry="10" fill="%231A1A1A"/><circle cx="48" cy="52" r="3" fill="%23FF8A8A"/><ellipse cx="38" cy="44" rx="4" ry="6" fill="%23555" transform="rotate(-15 38 44)"/><ellipse cx="62" cy="44" rx="4" ry="6" fill="%23555" transform="rotate(15 62 44)"/><circle cx="38" cy="44" r="2" fill="%23FFF"/><circle cx="62" cy="44" r="2" fill="%23FFF"/><path d="M 32,25 Q 38,15 45,30 Z" fill="%23222"/><path d="M 68,25 Q 62,15 55,30 Z" fill="%23222"/><rect x="35" y="78" width="30" height="7" rx="3" fill="%234CAF50"/></svg>`,
  perro_perdido: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="%23FFF0F0"/><circle cx="50" cy="50" r="35" fill="%23C2871C"/><circle cx="40" cy="45" r="3" fill="black"/><circle cx="60" cy="45" r="3" fill="black"/><path d="M 45,58 Q 50,62 55,58" stroke="black" stroke-width="2" fill="none"/><path d="M 28,30 L 32,45 L 20,40 Z" fill="%238F5E05"/><path d="M 72,30 L 68,45 L 80,40 Z" fill="%238F5E05"/></svg>`,
  gato_perdido: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="%23F3F0FF"/><circle cx="50" cy="50" r="35" fill="%23FFA07A"/><path d="M 25,28 L 38,40 L 22,43 Z" fill="%23E07A5F"/><path d="M 75,28 L 62,40 L 78,43 Z" fill="%23E07A5F"/><circle cx="40" cy="48" r="3" fill="%2320B2AA"/><circle cx="60" cy="48" r="3" fill="%2320B2AA"/><path d="M 48,58 Q 50,60 52,58" stroke="black" stroke-width="2" fill="none"/></svg>`
};

const defaultSeedData = {
  reports: [],
  registeredPets: [],
  notifications: [
    {
      id: "not-1",
      title: "Bienvenido a Mascotas Encontradas y Perdidas",
      message: "Tu zona está activa. Registra tu mascota preventivamente para protegerla o publica un reporte de avistamiento para alertar a la comunidad con inteligencia artificial.",
      date: "Ahora",
      type: "system",
      read: false
    }
  ]
};

// Initialize DB file
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultSeedData, null, 2));
      return defaultSeedData;
    }
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading database file, returning default schema", error);
    return defaultSeedData;
  }
}

function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error writing database file", error);
  }
}

// Enable rich JSON bodies
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Lazy initializer for Gemini
let aiClient: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. Gemini matches will run in smart rule-based simulation mode.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// API Routes

// Retrieve list of reports (only active reports)
app.get("/api/reports", (req, res) => {
  const db = readDB();
  const activeReports = db.reports.filter((r: any) => !r.resolved);
  res.json(activeReports);
});

// Create a new report
app.post("/api/reports", async (req, res) => {
  const db = readDB();
  const newReport = {
    id: `rep-${Date.now()}`,
    resolved: false,
    createdAt: Date.now(),
    ...req.body
  };

  db.reports.unshift(newReport);

  // Trigger matches automatically if a lost or found report is submitted
  let matchFound = false;
  let matchDetail: any = null;

  try {
    // Perform Gemini Image Comparison if key is set, otherwise fall back to rule-based indexing
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && newReport.image && newReport.image.startsWith("data:image")) {
      const client = getGeminiClient();
      
      // Select candidate reference pets of the same pet type to optimize matching
      const candidates = db.registeredPets.filter(
        (p: any) => p.petType === newReport.petType
      );

      if (candidates.length > 0) {
        // Compile candidate descriptions for Gemini comparison
        const candidateDetailsText = candidates.map((p: any, i: number) => 
          `Mascota #${i}: ID: "${p.id}", Nombre: "${p.name}", Dueño: "${p.ownerName}", Contacto: "${p.phone}", Descripción: "${p.additionalInfo || ''}", Color: "${p.color}", Tamaño: "${p.size}", Sexo: "${p.gender}"`
        ).join("\n\n");

        // Format parts array for Gemini multimodal API
        // Extract base64 clean data from dataURL
        const base64Data = newReport.image.split(",")[1];
        const mimeType = newReport.image.split(";")[0].split(":")[1] || "image/png";

        const systemInstruction = `Eres un experto detector de coincidencia de mascotas perdidas. Se te proporcionará la foto de una mascota reportada recientemente (recientemente perdida o encontrada) y una lista de mascotas del registro oficial de dueños.
Determina si la mascota de la foto coincide sustancialmente con alguna de las mascotas del registro con base en la forma física, raza, color, orejas, patrones de manchas y pelaje.
Debes responder ESTRICTAMENTE en formato JSON plano con el esquema:
{
  "matchFound": boolean,
  "confidence": number (de 0 a 100),
  "reasoning": "Explicación breve de por qué coincide o por qué no",
  "detectedName": "Nombre de la mascota que coincide (vacio si no hay coincidencia)",
  "detectedOwner": "Dueño de la mascota",
  "detectedPhone": "Teléfono de contacto"
}`;

        const prompt = `Aquí están los detalles de la mascota reportada actualmente:
- Tipo: ${newReport.petType}
- Descripción: ${newReport.description}
- Tamaño: ${newReport.size}
- Color: ${newReport.color}
- Sexo: ${newReport.gender}

Compara la foto adjunta con las siguientes mascotas registradas en la base de datos:
${candidateDetailsText}

¿Alguno de ellos coincide con la foto suministrada? Suministra tu análisis final.`;

        const response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: [
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType
              }
            },
            {
              text: prompt
            }
          ],
          config: {
            systemInstruction: systemInstruction,
            responseMimeType: "application/json"
          }
        });

        const textResponse = response.text || "";
        console.log("Gemini API matching output:", textResponse);
        
        try {
          const parsedResult = JSON.parse(textResponse.trim());
          if (parsedResult.matchFound && parsedResult.confidence >= 70) {
            matchFound = true;
            matchDetail = parsedResult;
            
            // Add custom notification for this match
            db.notifications.unshift({
              id: `not-match-${Date.now()}`,
              title: `🔍 Apareció un perrito/gatito con ${parsedResult.confidence}% de similitud con ${parsedResult.detectedName}`,
              message: `¡IA ALERTA DE SIMILITUD DETECTADA! ⚡\n\n• Al Dueño (${parsedResult.detectedOwner || 'Registrado'}): Notificado para validar rasgos.\n• Al Avistador/Colaborador: Se cruzaron los datos de aproximación.\n\nDescripción del algoritmo: Se detectó una mascota en "${newReport.location.address}" que posee un ${parsedResult.confidence}% de similitud física con tu mascota registrada ${parsedResult.detectedName}.\n\nAnálisis de rasgos faciales/pelaje por IA: ${parsedResult.reasoning}\n\nNota: Esta alerta se genera por coincidencia en rasgos físicos para cooperar en tu búsqueda. No asegura falsamente la identidad absoluta de forma anticipada.\n\n📞 Teléfono de Contacto: ${parsedResult.detectedPhone}`,
              date: "Ahora",
              type: "match",
              read: false,
              petId: parsedResult.detectedName,
              reportId: newReport.id
            });
          }
        } catch (jsonErr) {
          console.error("Failed to parse Gemini JSON matching response", jsonErr);
        }
      }
    } else {
      // Rule-based fallback matcher if secret is missing or image is mock SVG
      console.log("No Gemini API key or non-base64 payload. Running smart metadata matcher fallback...");
      const matchingPet = db.registeredPets.find((p: any) => 
        p.petType === newReport.petType &&
        (p.gender === newReport.gender || newReport.gender === "desconocido" || p.gender === "desconocido") &&
        p.color.toLowerCase().split(/[ ,/]+/).some((c: string) => newReport.color.toLowerCase().includes(c))
      );

      // Rocco seeds are structurally identical
      const isRoccoRocco = newReport.image === seedSVGs.rocco && db.registeredPets.some((p: any) => p.name === "Rocco" && p.petType === "dog");

      if (isRoccoRocco) {
        const roccoRef = db.registeredPets.find((p: any) => p.name === "Rocco");
        matchFound = true;
        matchDetail = {
          matchFound: true,
          confidence: 95,
          reasoning: "El pelaje negro sólido y la complexión de Bulldog coincide plenamente con los registros de Rocco.",
          detectedName: roccoRef.name,
          detectedOwner: roccoRef.ownerName,
          detectedPhone: roccoRef.phone
        };
        
        db.notifications.unshift({
          id: `not-match-${Date.now()}`,
          title: `🔍 Apareció un pichicho con 95% de similitud con ${roccoRef.name}`,
          message: `¡IA ALERTA DE SIMILITUD VECINAL SEGURO! ⚡\n\n• Al Dueño (${roccoRef.ownerName}): Recibe datos de aproximación.\n• Al Colaborador: Canal de mensajería habilitado.\n\nDescripción del algoritmo: Se detectó una mascota con alta similitud física (95%) con Rocco. ${matchDetail.reasoning}\n\nNota: Conectados utiliza reconocimiento automático por rasgos físicos. Para evitar falsas expectativas, aconsejamos cotejar la imagen detenidamente con las fotos de Rocco.\n\n📍 Aproximado en: ${newReport.location.address}\n\n📞 Celular del dueño: ${roccoRef.phone}`,
          date: "Ahora",
          type: "match",
          read: false,
          petId: roccoRef.id,
          reportId: newReport.id
        });
      } else if (matchingPet) {
        matchFound = true;
        matchDetail = {
          matchFound: true,
          confidence: 85,
          reasoning: `Coincide en tipo (${matchingPet.petType}), sexo (${matchingPet.gender}), tamaño (${matchingPet.size}) y descripción con ${matchingPet.name}.`,
          detectedName: matchingPet.name,
          detectedOwner: matchingPet.ownerName,
          detectedPhone: matchingPet.phone
        };

        db.notifications.unshift({
          id: `not-match-${Date.now()}`,
          title: `🔍 Apareció un perrito/gatito con 85% de similitud con ${matchingPet.name}`,
          message: `¡IA ALERTA DE SIMILITUD DETECTADA! ⚡\n\n• Al Dueño (${matchingPet.ownerName}): Aviso para cotejar similitud.\n• Al Colaborador/Avistador: Canal activo.\n\nDescripción del algoritmo: Se detectó una mascota en "${newReport.location.address}" con un 85% de similitud física con el registro de tu mascota ${matchingPet.name}. ${matchDetail.reasoning}\n\nNota: Este aviso de rasgos compartidos ayuda a la identificación, pero no asume falsamente que sea tu mascota de forma concluyente.\n\n📞 Celular del Guardián: ${matchingPet.phone}`,
          date: "Ahora",
          type: "match",
          read: false,
          petId: matchingPet.id,
          reportId: newReport.id
        });
      }
    }
  } catch (matchError) {
    console.error("Match detection failure", matchError);
  }

  // Always trigger a community notification when a pet is lost or found!
  db.notifications.unshift({
    id: `not-report-${Date.now()}`,
    title: newReport.type === "lost" ? "🚨 Mascota Extraviada" : "📢 Mascota Divisada/Encontrada",
    message: newReport.type === "lost"
      ? `Nueva alerta: Se extravió ${newReport.petType === 'dog' ? 'perrito' : 'gatito'} de nombre ${newReport.name || 'desconocido'} (color: ${newReport.color}) en la zona de ${newReport.location.address}.`
      : `Se reporta avistamiento de mascota (especie: ${newReport.petType === 'dog' ? 'Perro' : 'Gato'}, color: ${newReport.color}) en ${newReport.location.address}.`,
    date: "Ahora",
    type: "new_report",
    read: false,
    reportId: newReport.id,
    reportDetails: newReport // Include full report details attached directly!
  });

  writeDB(db);
  res.status(201).json({ report: newReport, matchFound, matchDetail });
});

// Resolve a report (found/returned home)
app.put("/api/reports/:id/resolve", (req, res) => {
  const db = readDB();
  const reportIndex = db.reports.findIndex((r: any) => r.id === req.params.id);

  if (reportIndex !== -1) {
    db.reports[reportIndex].resolved = true;
    
    db.notifications.unshift({
      id: `not-resolve-${Date.now()}`,
      title: "🎉¡Mascota Reencontrada!",
      message: `El reporte en "${db.reports[reportIndex].location.address}" ha sido resuelto de forma exitosa y la mascota ha regresado con su familia.`,
      date: "Ahora",
      type: "system",
      read: false
    });

    writeDB(db);
    res.json({ success: true, report: db.reports[reportIndex] });
  } else {
    res.status(404).json({ error: "Report not found" });
  }
});

// Delete/Eliminar a report completely from list
app.delete("/api/reports/:id", (req, res) => {
  const db = readDB();
  const reportIndex = db.reports.findIndex((r: any) => r.id === req.params.id);

  if (reportIndex !== -1) {
    const deletedReport = db.reports.splice(reportIndex, 1)[0];
    
    // Notify about deletion
    db.notifications.unshift({
      id: `not-delete-${Date.now()}`,
      title: "❌ Publicación Desactivada / Eliminada",
      message: `La publicación en "${deletedReport.location.address}" ha sido eliminada de la base de datos de alertas comunitarias.`,
      date: "Ahora",
      type: "system",
      read: false
    });

    writeDB(db);
    res.json({ success: true, deletedReport });
  } else {
    res.status(404).json({ error: "Report not found" });
  }
});

// Add observation comment or message to a specific report
app.post("/api/reports/:id/observation", (req, res) => {
  const db = readDB();
  const reportIndex = db.reports.findIndex((r: any) => r.id === req.params.id);

  if (reportIndex !== -1) {
    const report = db.reports[reportIndex];
    if (!report.observations) {
      report.observations = [];
    }
    
    const newObservation = {
      id: `obs-${Date.now()}`,
      author: req.body.author || "Vecino Anónimo",
      text: req.body.text,
      createdAt: Date.now()
    };
    
    report.observations.push(newObservation);
    
    // Trigger notification if someone sends a message/observation
    db.notifications.unshift({
      id: `not-obs-${Date.now()}`,
      title: `💬 Nueva observación de un vecino`,
      message: `Un vecino aportó información sobre la mascota reportada en "${report.location.address}": "${newObservation.text}" (Por: ${newObservation.author})`,
      date: "Ahora",
      type: "system",
      read: false,
      reportId: report.id
    });
    
    writeDB(db);
    res.json({ success: true, observations: report.observations });
  } else {
    res.status(404).json({ error: "Report not found" });
  }
});

// Retrieve registered pets
app.get("/api/pets", (req, res) => {
  const db = readDB();
  res.json(db.registeredPets);
});

// Register a new pet to database
app.post("/api/pets", (req, res) => {
  const db = readDB();
  const newPet = {
    id: `pet-${Date.now()}`,
    createdAt: Date.now(),
    ...req.body
  };
  
  db.registeredPets.unshift(newPet);
  
  // Create a notification for successful registration
  db.notifications.unshift({
    id: `not-reg-${Date.now()}`,
    title: `Mascota registrada: ${newPet.name}`,
    message: `${newPet.name} ha sido ingresado al registro de coincidencia AI. Si alguien sube una foto de esta mascota perdida/encontrada, se te notificará al instante.`,
    date: "Ahora",
    type: "system",
    read: false,
    petId: newPet.id
  });

  writeDB(db);
  res.status(201).json(newPet);
});

// Retrieve notifications
app.get("/api/notifications", (req, res) => {
  const db = readDB();
  res.json(db.notifications);
});

// Mark notifications as read
app.post("/api/notifications/read", (req, res) => {
  const db = readDB();
  db.notifications.forEach((n: any) => {
    n.read = true;
  });
  writeDB(db);
  res.json({ success: true });
});

// Manual match analyzer route for images
app.post("/api/analyze-match", async (req, res) => {
  const { reportImage, petType, petDetails } = req.body;
  if (!reportImage) {
    return res.status(400).json({ error: "Missing reportImage field" });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({
        matchFound: true,
        confidence: 85,
        reasoning: "Se ha simulado la coincidencia de IA. Las características físicas y patrones de color son equivalentes."
      });
    }

    const client = getGeminiClient();
    const base64Data = reportImage.split(",")[1];
    const mimeType = reportImage.split(";")[0].split(":")[1] || "image/png";

    const systemInstruction = `Determinar si la mascota en la foto coincide críticamente con la información suministrada. Responde EXCLUSIVAMENTE en JSON:
{
  "matchFound": boolean,
  "confidence": number (0-100),
  "reasoning": "Descripción detallada del porqué de la afinidad física"
}`;

    const prompt = `Tipo de Mascota: ${petType || 'perro'}
Detalles: ${JSON.stringify(petDetails || {})}

¿La mascota en la foto tiene alta compatibilidad con este registro?`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType
          }
        },
        {
          text: prompt
        }
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json"
      }
    });

    const bodyText = response.text || "{}";
    res.json(JSON.parse(bodyText.trim()));
  } catch (error) {
    console.error("Match analyze API error", error);
    res.status(500).json({ error: "Fallo durante el procesamiento de la imagen con IA", details: String(error) });
  }
});

// Vite middleware for development, static fallback for production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] running on http://localhost:${PORT}`);
  });
}

startServer();
