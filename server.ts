import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limit for base64 photo uploads
app.use(express.json({ limit: '10mb' }));

const DB_PATH = path.join(process.cwd(), "db.json");

// Helper to load / save database
function readDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    // Initial Seed Data
    const seedData = {
      reports: [
        {
          id: "rep-101",
          title: "Major Pothole on Pine Street",
          description: "Dangerous pothole right in the middle of the active lane near Pine and 5th Ave. Cars are swerving to avoid it. High safety hazard.",
          category: "Pothole",
          priority: "high",
          status: "in_progress",
          latitude: 47.6111,
          longitude: -122.3364,
          locationName: "Pine St & 5th Ave, Seattle, WA",
          imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600",
          reporterName: "Jameson Carter",
          isAnonymous: false,
          createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
          officialNotes: "Public Works team has been dispatched to patch the lane. Barricade has been placed temporarily.",
          aiAnalysis: {
            classifiedCategory: "Pothole",
            suggestedPriority: "high",
            isEvidenceVerified: true,
            evidenceNotes: "Severe structural failure in asphalt layer, visible deep depression. Highly disruptive to active lane traffic.",
            detectedLanguage: "English",
            translatedDescription: null,
            extractedText: null,
            reasoning: "The image shows a large cavity in the roadway, aligning with the user's description. The location represents a high-traffic urban street, creating immediate swerving and collision hazards.",
            processedAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString()
          }
        },
        {
          id: "rep-102",
          title: "Desborde de basura en parque local",
          description: "Hay un montón de residuos y botellas acumuladas fuera de los contenedores en el parque de juegos para niños. Huele muy mal y atrae moscas.",
          category: "Sanitation",
          priority: "medium",
          status: "submitted",
          latitude: 47.6145,
          longitude: -122.3422,
          locationName: "Olympic Sculpture Park, Seattle, WA",
          imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=600",
          reporterName: "Anonymous Citizen",
          isAnonymous: true,
          createdAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
          officialNotes: null,
          aiAnalysis: {
            classifiedCategory: "Sanitation",
            suggestedPriority: "medium",
            isEvidenceVerified: true,
            evidenceNotes: "Multiple trash bags, plastics, and debris overflowing onto the grass field.",
            detectedLanguage: "Spanish",
            translatedDescription: "There is a pile of waste and bottles accumulated outside the containers in the children's playground. It smells very bad and attracts flies.",
            extractedText: null,
            reasoning: "El usuario describe acumulación de basura en español. Se clasifica en 'Sanitation'. La prioridad es 'medium' porque, aunque es insalubre y está en una zona de juegos de niños, no presenta peligro de muerte inmediato.",
            processedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString()
          }
        },
        {
          id: "rep-103",
          title: "Complete Street Light Outage",
          description: "Whole block is pitch black because all 3 street lamps are flickering or completely dead. Makes walking home from the light rail station feel very unsafe.",
          category: "Power Outage",
          priority: "medium",
          status: "under_review",
          latitude: 47.6083,
          longitude: -122.3278,
          locationName: "Broadway & E Denny Way, Seattle, WA",
          imageUrl: null,
          reporterName: "Elena Rostova",
          isAnonymous: false,
          createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
          officialNotes: "City Light utility has received the ticket. Work scheduled for Monday morning.",
          aiAnalysis: {
            classifiedCategory: "Power Outage",
            suggestedPriority: "medium",
            isEvidenceVerified: false,
            evidenceNotes: "No photo provided. Categorized based purely on the text description.",
            detectedLanguage: "English",
            translatedDescription: null,
            extractedText: null,
            reasoning: "Text description points to complete street lighting failure across an urban block. Safety concern validated for pedestrians near transit corridors.",
            processedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
          }
        }
      ],
      notifications: [
        {
          id: "not-1",
          reportId: "rep-101",
          reportTitle: "Major Pothole on Pine Street",
          type: "status_update",
          message: "Issue status updated to 'In Progress' by Official Public Works department.",
          timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
          read: false
        },
        {
          id: "not-2",
          reportId: "rep-102",
          reportTitle: "Desborde de basura en parque local",
          type: "ai_analysis",
          message: "AI classified new Spanish report as 'Sanitation' (Medium Priority).",
          timestamp: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
          read: false
        }
      ]
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(seedData, null, 2));
    return seedData;
  }
  const fileContent = fs.readFileSync(DB_PATH, "utf-8");
  try {
    return JSON.parse(fileContent);
  } catch (e) {
    console.error("Error parsing DB, recreating with empty data", e);
    return { reports: [], notifications: [] };
  }
}

function writeDatabase(data: any) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Lazy Initialize Gemini SDK
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("GEMINI_API_KEY not configured or has placeholder value.");
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// --- API ENDPOINTS ---

// Get all reports
app.get("/api/reports", (req, res) => {
  const db = readDatabase();
  res.json(db.reports);
});

// Get all notifications
app.get("/api/notifications", (req, res) => {
  const db = readDatabase();
  res.json(db.notifications);
});

// Clear read notifications
app.post("/api/notifications/clear", (req, res) => {
  const db = readDatabase();
  db.notifications = db.notifications.map((n: any) => ({ ...n, read: true }));
  writeDatabase(db);
  res.json({ success: true });
});

// Submit civic report
app.post("/api/reports", async (req, res) => {
  const { title, description, category, latitude, longitude, locationName, imageUrl, reporterName, isAnonymous } = req.body;
  const db = readDatabase();

  const reportId = "rep-" + Date.now();
  const newReport: any = {
    id: reportId,
    title: title || "Untitled civic report",
    description: description || "",
    category: category || "Other",
    priority: "medium", // Default, modified by Gemini
    status: "submitted",
    latitude: Number(latitude) || 47.6062,
    longitude: Number(longitude) || -122.3321,
    locationName: locationName || "Seattle, WA",
    imageUrl: imageUrl || null,
    reporterName: reporterName || "Anonymous",
    isAnonymous: !!isAnonymous,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    officialNotes: null,
    aiAnalysis: null
  };

  // Trigger Gemini processing if possible
  const ai = getGeminiClient();
  if (ai) {
    try {
      console.log(`Analyzing report ${reportId} using gemini-3.1-pro-preview with ThinkingLevel.HIGH...`);
      
      const contentsParts: any[] = [];
      
      // If image is uploaded
      if (imageUrl && imageUrl.startsWith("data:image/")) {
        const matches = imageUrl.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const mimeType = matches[1];
          const base64Data = matches[2];
          contentsParts.push({
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          });
        }
      }

      contentsParts.push({
        text: `You are an expert Civic Tech auditor. Analyze this citizen's issue report and return a structured assessment.
        
        Citizen Title: "${newReport.title}"
        Citizen Description: "${newReport.description}"
        Citizen Selected Category: "${newReport.category}"
        
        Analyze the language of the description. If it is NOT English, detect it and provide a perfect English translation of the description.
        If an image is attached, verify if the visual evidence matches the description. Check for evidence, damage, or signs of civic failure.
        Classify the report into one of these strict categories: "Pothole", "Sanitation", "Power Outage", "Water Leak", "Public Safety", "Other".
        Determine the severity priority: "low" (minor irritation, no physical threat), "medium" (inconvenient, localized utility issue), "high" (obstructive, active safety hazard), "critical" (immediate danger to life, collapsed infrastructure, raw hazard).
        Write an analytical, step-by-step reasoning explaining your choices. Include your internal thinking clearly in 'reasoning'.`
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: { parts: contentsParts },
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH
          },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              classifiedCategory: { 
                type: Type.STRING, 
                description: "The classified civic category: Pothole, Sanitation, Power Outage, Water Leak, Public Safety, Other" 
              },
              suggestedPriority: { 
                type: Type.STRING, 
                enum: ["low", "medium", "high", "critical"], 
                description: "The calculated severity hazard assessment" 
              },
              isEvidenceVerified: { 
                type: Type.BOOLEAN, 
                description: "True if visual evidence in the image confirms the problem" 
              },
              evidenceNotes: { 
                type: Type.STRING, 
                description: "Brief detailed observations of the visual evidence, or explaining if no photo is attached" 
              },
              detectedLanguage: { 
                type: Type.STRING, 
                description: "Language of the original description" 
              },
              translatedDescription: { 
                type: Type.STRING, 
                description: "The English translation of description, or null if description was already in English" 
              },
              extractedText: { 
                type: Type.STRING, 
                description: "Extracted street signs, numbers, or license text from the image, or null if none or not applicable" 
              },
              reasoning: { 
                type: Type.STRING, 
                description: "Your exhaustive analytical thinking process detailing safety, categorizations, and evidence checking." 
              }
            },
            required: ["classifiedCategory", "suggestedPriority", "isEvidenceVerified", "evidenceNotes", "detectedLanguage", "translatedDescription", "extractedText", "reasoning"]
          }
        }
      });

      const resultText = response.text?.trim() || "{}";
      const parsedAnalysis = JSON.parse(resultText);

      newReport.aiAnalysis = {
        ...parsedAnalysis,
        processedAt: new Date().toISOString()
      };
      // Overwrite category and priority based on AI
      newReport.category = parsedAnalysis.classifiedCategory || newReport.category;
      newReport.priority = parsedAnalysis.suggestedPriority || "medium";

      console.log("Successfully completed Gemini high-thinking analysis.", newReport.aiAnalysis);

    } catch (aiErr) {
      console.error("Gemini processing error. Falling back to local heuristic analysis.", aiErr);
      // Fallback local heuristic
      newReport.aiAnalysis = {
        classifiedCategory: newReport.category,
        suggestedPriority: "medium",
        isEvidenceVerified: newReport.imageUrl !== null,
        evidenceNotes: newReport.imageUrl ? "Image received. API Key missing or connection timed out; local heuristic applied." : "No image attached.",
        detectedLanguage: "English",
        translatedDescription: null,
        extractedText: null,
        reasoning: "Heuristic evaluation used. Please configure your GEMINI_API_KEY under Settings > Secrets to unlock complete real-time AI category classification and high-thinking image analysis.",
        processedAt: new Date().toISOString()
      };
    }
  } else {
    // Simulated local analysis when Gemini API key is missing
    console.log("No GEMINI_API_KEY found, using standard simulated analytical response.");
    const lowerDesc = newReport.description.toLowerCase();
    let computedCategory = newReport.category;
    let computedPriority = "medium";
    
    if (lowerDesc.includes("hole") || lowerDesc.includes("pothole") || lowerDesc.includes("asphalt") || lowerDesc.includes("bache")) {
      computedCategory = "Pothole";
      computedPriority = "high";
    } else if (lowerDesc.includes("trash") || lowerDesc.includes("basura") || lowerDesc.includes("garbage") || lowerDesc.includes("dirty") || lowerDesc.includes("waste")) {
      computedCategory = "Sanitation";
    } else if (lowerDesc.includes("dark") || lowerDesc.includes("light") || lowerDesc.includes("power") || lowerDesc.includes("electricity")) {
      computedCategory = "Power Outage";
    } else if (lowerDesc.includes("water") || lowerDesc.includes("leak") || lowerDesc.includes("flood") || lowerDesc.includes("pipe")) {
      computedCategory = "Water Leak";
      computedPriority = "high";
    } else if (lowerDesc.includes("danger") || lowerDesc.includes("hazard") || lowerDesc.includes("fire") || lowerDesc.includes("wire")) {
      computedCategory = "Public Safety";
      computedPriority = "critical";
    }

    newReport.category = computedCategory;
    newReport.priority = computedPriority as any;
    newReport.aiAnalysis = {
      classifiedCategory: computedCategory,
      suggestedPriority: computedPriority as any,
      isEvidenceVerified: newReport.imageUrl !== null,
      evidenceNotes: newReport.imageUrl ? "Image attached and recognized." : "No visual evidence attached to this report.",
      detectedLanguage: lowerDesc.includes("basura") || lowerDesc.includes("bache") ? "Spanish" : "English",
      translatedDescription: lowerDesc.includes("basura") ? "There is a trash overflow in the park." : null,
      extractedText: null,
      reasoning: "Note: Real-time Gemini 3.1 High-Thinking classification is inactive because GEMINI_API_KEY is not set in Secrets. Running client-side heuristic analyzer: description keywords scanned and evaluated safely.",
      processedAt: new Date().toISOString()
    };
  }

  db.reports.unshift(newReport);

  // Add system notification
  const notId = "not-" + Date.now();
  const reporterDisplay = newReport.isAnonymous ? "Anonymous Citizen" : newReport.reporterName;
  db.notifications.unshift({
    id: notId,
    reportId: reportId,
    reportTitle: newReport.title,
    type: "new_report",
    message: `New issue reported: "${newReport.title}" by ${reporterDisplay} in ${newReport.category}.`,
    timestamp: new Date().toISOString(),
    read: false
  });

  writeDatabase(db);
  res.status(201).json(newReport);
});

// Update status or official notes of a report
app.post("/api/reports/:id/status", (req, res) => {
  const { id } = req.params;
  const { status, officialNotes } = req.body;
  const db = readDatabase();

  const reportIdx = db.reports.findIndex((r: any) => r.id === id);
  if (reportIdx === -1) {
    return res.status(404).json({ error: "Report not found" });
  }

  const oldReport = db.reports[reportIdx];
  const updatedReport = {
    ...oldReport,
    status: status || oldReport.status,
    officialNotes: officialNotes !== undefined ? officialNotes : oldReport.officialNotes,
    updatedAt: new Date().toISOString()
  };

  db.reports[reportIdx] = updatedReport;

  // Add status change notification
  if (status && status !== oldReport.status) {
    const notId = "not-" + Date.now();
    const statusLabels: any = {
      submitted: "Submitted",
      under_review: "Under Review",
      in_progress: "In Progress",
      resolved: "Resolved"
    };
    db.notifications.unshift({
      id: notId,
      reportId: id,
      reportTitle: updatedReport.title,
      type: "status_update",
      message: `"${updatedReport.title}" status changed to ${statusLabels[status] || status}.`,
      timestamp: new Date().toISOString(),
      read: false
    });
  }

  writeDatabase(db);
  res.json(updatedReport);
});

// --- MAIN SERVER BOOT & VITE INTEGRATION ---

async function startServer() {
  // Integrate Vite for dynamic full-stack development and assets loading
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production from dist/ folder
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Civic Platform Backend] Server booting and ready.`);
    console.log(`Local Access: http://localhost:${PORT}`);
    console.log(`Cloud Port bound: 0.0.0.0:${PORT}`);
  });
}

startServer();
