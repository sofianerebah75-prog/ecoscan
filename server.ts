/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Middleware for parsing JSON
  app.use(express.json());

  // API router
  app.post('/api/gemini/analyze', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 20) {
        return res.status(400).json({
          error: 'Le Secret GEMINI_API_KEY n\'est pas configuré ou est invalide. Veuillez renseigner une clé API valide (d\'au moins 20 caractères) dans Settings > Secrets pour activer le diagnostic IA.',
        });
      }

      const { project } = req.body;
      if (!project) {
        return res.status(400).json({ error: 'Données du projet manquantes.' });
      }

      // Lazy-initialization of GoogleGenAI
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const clientPrompt = `En tant qu'ingénieur en écoconception du bâtiment et expert RE2020, analyse la fiche environnementale suivante du projet "${project.name}" situé à ${project.location}.

Voici les caractéristiques du projet :
- Typologie : ${project.type} (surface habitable ou plancher de ${project.surfaceArea} m²)
- Zone Climatique : ${project.zone}
- Objectif Réglementaire de performance : ${project.target}
- Consommations d'énergie d'opération estimées :
  - Mode de chauffage : ${project.energy.heatingMode}
  - Consommation chauffage : ${project.energy.annualHeatingConsumption} kWh/m²/an
  - Autres postes raccordés : ${project.energy.otherConsumptions} kWh/m²/an

Liste des matériaux saisis :
${project.materials.length === 0 ? "Aucun matériau saisi." : project.materials.map((m: any) => `- [ID: ${m.id}] ${m.name} (${m.category}) : ${m.quantity} ${m.unit}, Épaisseur: ${m.thickness || "N/A"} cm, Lambda: ${m.thermalConductivity || "N/A"} W/m.K, Recyclabilité: ${m.recyclability}%, FDES Carbon factor: ${m.carbonFactor} kg CO2 eq /unité`).join('\n')}

Calcule la cohérence écologique de ces choix (en tenant compte d'indicateurs RE2020 comme le carbone des matériaux Ic_construction ou l'énergie Ic_énergie). Propose des scores sur 100, une évaluation de conformité, liste des points forts, et suggère pour chaque matériau à fort potentiel carbone des alternatives spécifiques concrètes (par ex: bois de structure ou d'ossature, béton bas ou très bas carbone pour les fondations/dalles, ouate de cellulose ou fibre de bois pour l'isolation, fenêtres bois, etc.). Réponds en français de manière hyper-professionnelle et constructive.`;

      let response;
      let primaryModel = 'gemini-3.5-flash';
      let fallbackModel = 'gemini-flash-latest';

      try {
        response = await ai.models.generateContent({
          model: primaryModel,
          contents: clientPrompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                globalScore: { type: Type.INTEGER, description: "Note globale d'éco-conception de 0 à 100" },
                carbonEmbodiesScore: { type: Type.INTEGER, description: "Note d'empreinte carbone des matériaux de 0 à 100" },
                carbonOperationalScore: { type: Type.INTEGER, description: "Note d'énergie opérationnelle de 0 à 100" },
                thermalPerformanceScore: { type: Type.INTEGER, description: "Note de performance thermique globale de 0 à 100" },
                analysisSummary: { type: Type.STRING, description: "Synthèse textuelle du projet et de sa qualité environnementale" },
                pointsForts: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Liste des points forts écologiques majeurs du projet"
                },
                pistesAmelioration: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Liste de pistes concrètes d'amélioration d'éco-conception"
                },
                re2020Status: {
                  type: Type.STRING,
                  description: 'Estimation de conformité RE2020 : "conforme", "limite", "non_conforme"'
                },
                re2020Explanation: { type: Type.STRING, description: "Justification du statut réglementaire estimé" },
                alternatives: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      originalMaterialId: { type: Type.STRING },
                      originalMaterialName: { type: Type.STRING },
                      suggestedMaterial: { type: Type.STRING, description: "Matériau alternatif éco-conçu recommandé" },
                      carbonSaving: { type: Type.NUMBER, description: "Pourcentage d'économie de gaz à effet de serre (0-100)" },
                      reason: { type: Type.STRING, description: "Bénéfice technique et environnemental" }
                    },
                    required: ["originalMaterialId", "originalMaterialName", "suggestedMaterial", "carbonSaving", "reason"]
                  }
                }
              },
              required: [
                "globalScore",
                "carbonEmbodiesScore",
                "carbonOperationalScore",
                "thermalPerformanceScore",
                "analysisSummary",
                "pointsForts",
                "pistesAmelioration",
                "re2020Status",
                "re2020Explanation",
                "alternatives"
              ]
            }
          }
        });
      } catch (primaryModelError: any) {
        console.warn(`Primary model (${primaryModel}) failed or is not available. Falling back to ${fallbackModel}. Error:`, primaryModelError.message || primaryModelError);
        
        // Attempt fallback model
        response = await ai.models.generateContent({
          model: fallbackModel,
          contents: clientPrompt,
          config: {
            responseMimeType: 'application/json',
            // Keep same schema config for the fallback
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                globalScore: { type: Type.INTEGER, description: "Note globale d'éco-conception de 0 à 100" },
                carbonEmbodiesScore: { type: Type.INTEGER, description: "Note d'empreinte carbone des matériaux de 0 à 100" },
                carbonOperationalScore: { type: Type.INTEGER, description: "Note d'énergie opérationnelle de 0 à 100" },
                thermalPerformanceScore: { type: Type.INTEGER, description: "Note de performance thermique globale de 0 à 100" },
                analysisSummary: { type: Type.STRING, description: "Synthèse textuelle du projet et de sa qualité environnementale" },
                pointsForts: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Liste des points forts écologiques majeurs du projet"
                },
                pistesAmelioration: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Liste de pistes concrètes d'amélioration d'éco-conception"
                },
                re2020Status: {
                  type: Type.STRING,
                  description: 'Estimation de conformité RE2020 : "conforme", "limite", "non_conforme"'
                },
                re2020Explanation: { type: Type.STRING, description: "Justification du statut réglementaire estimé" },
                alternatives: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      originalMaterialId: { type: Type.STRING },
                      originalMaterialName: { type: Type.STRING },
                      suggestedMaterial: { type: Type.STRING, description: "Matériau alternatif éco-conçu recommandé" },
                      carbonSaving: { type: Type.NUMBER, description: "Pourcentage d'économie de gaz à effet de serre (0-100)" },
                      reason: { type: Type.STRING, description: "Bénéfice technique et environnemental" }
                    },
                    required: ["originalMaterialId", "originalMaterialName", "suggestedMaterial", "carbonSaving", "reason"]
                  }
                }
              },
              required: [
                "globalScore",
                "carbonEmbodiesScore",
                "carbonOperationalScore",
                "thermalPerformanceScore",
                "analysisSummary",
                "pointsForts",
                "pistesAmelioration",
                "re2020Status",
                "re2020Explanation",
                "alternatives"
              ]
            }
          }
        });
      }

      if (!response || !response.text) {
        throw new Error("L'API Gemini n'a pas renvoyé de réponse textuelle.");
      }

      const rawText = response.text;
      let diagnosticData: any = null;

      try {
        // Strip out enclosing markdown block backticks if present
        let cleanText = rawText.trim();
        if (cleanText.startsWith('```')) {
          cleanText = cleanText.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/, '');
        }
        cleanText = cleanText.trim();
        diagnosticData = JSON.parse(cleanText);
      } catch (parseError) {
        console.warn('First parse attempt failed, trying raw string extraction patterns:', parseError);
        // Attempt aggressive cleanup with regex to extract content inside the outermost curly braces
        try {
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            diagnosticData = JSON.parse(jsonMatch[0]);
          } else {
            throw parseError;
          }
        } catch (secondaryError: any) {
          console.error('All JSON parsing attempts failed. Raw response text was:', rawText);
          return res.status(500).json({
            error: 'La réponse structurée renvoyée par le modèle d\'IA n\'a pas pu être convertie en format exploitable. Veuillez réessayer le diagnostic.',
            details: secondaryError.message || secondaryError,
            rawText: rawText.substring(0, 1000)
          });
        }
      }

      // Final validation of crucial parsed properties just in case
      if (typeof diagnosticData.globalScore !== 'number') {
        diagnosticData.globalScore = 70;
      }
      if (!Array.isArray(diagnosticData.pointsForts)) {
        diagnosticData.pointsForts = ["Analyse globale effectuée pour le projet."];
      }
      if (!Array.isArray(diagnosticData.pistesAmelioration)) {
        diagnosticData.pistesAmelioration = ["Envisager l'augmentation de la part de bio-sourcés."];
      }

      res.json({ diagnostic: diagnosticData });

    } catch (error: any) {
      console.error('Gemini Diagnostic General Endpoint Error:', error);
      res.status(500).json({ error: error.message || 'Une erreur système est survenue lors du diagnostic IA.' });
    }
  });

  // Determine production mode robustly (even if NODE_ENV is not explicitly set in the container)
  const isProduction = process.env.NODE_ENV === 'production' || 
    (typeof __filename !== 'undefined' && __filename.endsWith('.cjs')) || 
    (typeof __dirname !== 'undefined' && __dirname.includes('dist'));
  
  console.log(`[EcoScan Server] Starting up with characteristics:`, {
    NODE_ENV: process.env.NODE_ENV,
    filename: typeof __filename !== 'undefined' ? __filename : 'ESM_MODE_NO_FILENAME',
    dirname: typeof __dirname !== 'undefined' ? __dirname : 'ESM_MODE_NO_DIRNAME',
    cwd: process.cwd(),
    isProduction
  });

  // Serve static files & frontend router in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, server.cjs is located inside the 'dist' directory, so __dirname is the target static path
    const distPath = typeof __dirname !== 'undefined' ? __dirname : path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server started on http://localhost:${PORT}`);
  });
}

startServer();
