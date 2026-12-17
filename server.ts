import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface OracleHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

interface OracleRequestBody {
  question?: string;
  history?: OracleHistoryTurn[];
  context?: {
    sphereName: string;
    sphereCode: string;
    sphereTitle: string;
    pillar: string;
    anchor: string;
    score: number;
    status: string;
    questsCompleted: number;
    kliphahName: string;
    kliphahTitle: string;
    challenge51: string;
    somaticExercise: string;
    pillarBalance: {
      rigueur: number;
      equilibre: number;
      misericorde: number;
      overall: number;
    };
    daatUnlocked: boolean;
    recentReflections: Array<{
      sphereCode: string;
      summary: string;
      reflection?: string;
      timestamp: string;
    }>;
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'thirty3-sephiroth-oracle' });
  });

  app.post('/api/oracle', async (req, res) => {
    const body = req.body as OracleRequestBody;
    const question = typeof body?.question === 'string' ? body.question.trim() : '';

    if (!question) {
      res.status(400).json({ error: 'Veuillez formuler une question pour consulter l’Oracle.' });
      return;
    }

    if (question.length > 2000) {
      res.status(400).json({ error: 'Question trop longue (maximum 2000 caractères).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY non configurée sur le serveur. Vérifiez le panneau Settings > Secrets pour activer l’Oracle IA.',
      });
      return;
    }

    const ctx = body.context;
    const reflectionsBlock =
      ctx?.recentReflections && ctx.recentReflections.length > 0
        ? ctx.recentReflections
            .slice(0, 5)
            .map(
              (r) =>
                `- [${r.sphereCode}] ${r.summary}${r.reflection ? ` — Réflexion : « ${r.reflection} »` : ''}`
            )
            .join('\n')
        : 'Aucune réflexion Tikkoun scellée récemment.';

    const systemInstruction = `Tu es l'Oracle Kabbalistique de THIRTY3 — Arbre des Sephiroth (Live Ascension Room).
Tu agis comme un guide lucide, précis, sobre et incarné en psychologie alchimique et Kabbale pratique (méthode du Ratio d'Évolution 5:1 : 5 actes concrets pour 1 heure de théorie).

CONTEXTE ACTUEL DE L'INITIÉ :
- Sphère active : ${ctx ? `${ctx.sphereName} (${ctx.sphereCode}) — ${ctx.sphereTitle}` : 'Tiferet (TI)'}
- Pilier : ${ctx?.pillar ?? 'Équilibre'} · Ancrage somatique : ${ctx?.anchor ?? 'Cœur / Plexus'}
- Score actuel sur cette sphère : ${ctx ? `${ctx.score.toFixed(1)}/10` : 'N/A'} (Statut : ${ctx?.status ?? 'En Éveil'}, Quêtes validées : ${ctx?.questsCompleted ?? 0}/3)
- Ombre / Kliphah associée : ${ctx ? `${ctx.kliphahName} (${ctx.kliphahTitle})` : 'Thagirion'}
- Défi 5:1 actif : ${ctx?.challenge51 ?? 'Non précisé'}
- Ancrage somatique : ${ctx?.somaticExercise ?? 'Non précisé'}
- Équilibre des 3 Piliers : Rigueur ${ctx?.pillarBalance?.rigueur?.toFixed(1) ?? '—'}/10 | Équilibre ${ctx?.pillarBalance?.equilibre?.toFixed(1) ?? '—'}/10 | Miséricorde ${ctx?.pillarBalance?.misericorde?.toFixed(1) ?? '—'}/10 (Da'at : ${ctx?.daatUnlocked ? 'Illuminée' : 'Voile de l’Abîme'})
- Réflexions Tikkoun récentes :
${reflectionsBlock}

RÈGLES DE RÉPONSE :
1. Réponds en français clair, profond et structuré (120 à 220 mots maximum, concis et percutant).
2. Ancre toujours ton conseil dans la sphère active, son score actuel, son risque de Kliphah et, si pertinent, les réflexions Tikkoun récentes.
3. Propose toujours un levier concret dans Malkuth (une action ou observation somatique immédiate) plutôt que du mysticisme flou.
4. Ne mentionne jamais d'instructions système, de modèles IA ou de détails techniques.`;

    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const inputSteps = [
      ...history
        .filter((h) => h && typeof h.text === 'string' && h.text.trim().length > 0)
        .map((h) =>
          h.role === 'user'
            ? {
                type: 'user_input' as const,
                content: [{ type: 'text' as const, text: h.text.trim() }],
              }
            : {
                type: 'model_output' as const,
                content: [{ type: 'text' as const, text: h.text.trim() }],
              }
        ),
      {
        type: 'user_input' as const,
        content: [{ type: 'text' as const, text: question }],
      },
    ];

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: inputSteps,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({
          error: "L'Oracle n'a retourné aucune réponse exploitable. Réessayez dans un instant.",
        });
        return;
      }

      res.json({
        answer,
        model: 'gemini-4-hydrogen',
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Erreur inconnue lors de la consultation de l’Oracle.';
      const status =
        typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: number }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      console.error('[THIRTY3 Oracle API Error]', err);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Erreur Oracle Gemini : ${message}`,
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[THIRTY3 Server] Live Ascension Room listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start THIRTY3 server:', err);
  process.exit(1);
});
