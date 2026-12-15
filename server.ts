import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { vocabStore } from './server/vocabStore.ts';
import type { DifficultyLevel, WordType } from './src/types/vocabulary.ts';

const PORT = 3000;

async function startServer() {
  await vocabStore.init();

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // --- API Routes ---

  app.get('/api/vocab', (req, res) => {
    try {
      const rankMin = req.query.rankMin ? Number(req.query.rankMin) : null;
      const rankMax = req.query.rankMax ? Number(req.query.rankMax) : null;
      const page = req.query.page ? Number(req.query.page) : 1;
      const pageSize = req.query.pageSize ? Number(req.query.pageSize) : 40;

      const result = vocabStore.queryVocabulary({
        search: typeof req.query.search === 'string' ? req.query.search : '',
        topic: typeof req.query.topic === 'string' ? req.query.topic : 'all',
        difficulty: typeof req.query.difficulty === 'string' ? req.query.difficulty : 'all',
        suitability: typeof req.query.suitability === 'string' ? req.query.suitability : 'all',
        status: typeof req.query.status === 'string' ? req.query.status : 'all',
        approved: typeof req.query.approved === 'string' ? req.query.approved : 'all',
        alreadyTaught:
          typeof req.query.alreadyTaught === 'string' ? req.query.alreadyTaught : 'all',
        rankMin: Number.isFinite(rankMin) ? rankMin : null,
        rankMax: Number.isFinite(rankMax) ? rankMax : null,
        sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : 'rank_asc',
        page: Number.isFinite(page) ? page : 1,
        pageSize: Number.isFinite(pageSize) ? pageSize : 40,
      });

      res.json({
        ...result,
        lastImportError: vocabStore.lastImportError,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to query vocabulary database.',
      });
    }
  });

  app.get('/api/game/pool', (_req, res) => {
    try {
      const words = vocabStore.computeGamePool();
      res.json({
        words,
        settings: vocabStore.getSettings(),
        stats: vocabStore.getStats(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to build game vocabulary pool.',
      });
    }
  });

  app.get('/api/game/lexicon', (_req, res) => {
    try {
      res.json({
        words: vocabStore.getCorpusLexicon(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load Irish corpus lexicon.',
      });
    }
  });

  app.post('/api/vocab/import-github', async (_req, res) => {
    try {
      const summary = await vocabStore.importFromGithub();
      res.json({
        ok: true,
        ...summary,
        stats: vocabStore.getStats(),
        settings: vocabStore.getSettings(),
      });
    } catch (err) {
      res.status(502).json({
        error:
          err instanceof Error
            ? `GitHub sync failed: ${err.message}. You can upload frequency.txt manually below.`
            : 'GitHub sync failed. You can upload frequency.txt manually.',
      });
    }
  });

  app.post('/api/vocab/upload-frequency', (req, res) => {
    try {
      const content = req.body?.content;
      if (typeof content !== 'string' || !content.trim()) {
        res.status(400).json({ error: 'Uploaded file content is empty.' });
        return;
      }
      const summary = vocabStore.importFrequencyText(content, 'manual_upload');
      vocabStore.lastImportError = null;
      res.json({
        ok: true,
        ...summary,
        stats: vocabStore.getStats(),
        settings: vocabStore.getSettings(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid frequency.txt format.',
      });
    }
  });

  app.post('/api/vocab/import-custom', (req, res) => {
    try {
      const content = req.body?.content;
      if (typeof content !== 'string' || !content.trim()) {
        res.status(400).json({ error: 'Vocabulary import content is empty.' });
        return;
      }
      const summary = vocabStore.importCustomList(content);
      res.json({
        ok: true,
        ...summary,
        stats: vocabStore.getStats(),
        settings: vocabStore.getSettings(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid custom vocabulary list.',
      });
    }
  });

  app.post('/api/vocab', (req, res) => {
    try {
      const body = req.body || {};
      if (typeof body.irishWord !== 'string' || !body.irishWord.trim()) {
        res.status(400).json({ error: 'Irish word is required.' });
        return;
      }
      const record = vocabStore.addCustomWord({
        irishWord: body.irishWord,
        englishTranslation: typeof body.englishTranslation === 'string' ? body.englishTranslation : '',
        topic: typeof body.topic === 'string' ? body.topic : '',
        difficultyLevel: body.difficultyLevel,
        firstYearSuitable:
          body.firstYearSuitable === null || typeof body.firstYearSuitable === 'boolean'
            ? body.firstYearSuitable
            : true,
        wordType: body.wordType,
        acceptedAlternatives: Array.isArray(body.acceptedAlternatives)
          ? body.acceptedAlternatives
          : [],
        exampleSentence: typeof body.exampleSentence === 'string' ? body.exampleSentence : '',
        exampleTranslation:
          typeof body.exampleTranslation === 'string' ? body.exampleTranslation : '',
        alreadyTaught: Boolean(body.alreadyTaught),
        verificationStatus: body.verificationStatus,
        teacherApproved: typeof body.teacherApproved === 'boolean' ? body.teacherApproved : true,
        source: typeof body.source === 'string' ? body.source : 'Teacher Manual Entry',
      });
      res.status(201).json({
        record,
        stats: vocabStore.getStats(),
        settings: vocabStore.getSettings(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to create vocabulary entry.',
      });
    }
  });

  app.patch('/api/vocab/:id', (req, res) => {
    try {
      const updated = vocabStore.updateRecord(req.params.id, req.body || {});
      if (!updated) {
        res.status(404).json({ error: 'Vocabulary record not found.' });
        return;
      }
      res.json({
        record: updated,
        stats: vocabStore.getStats(),
        settings: vocabStore.getSettings(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to update vocabulary record.',
      });
    }
  });

  app.post('/api/vocab/bulk', (req, res) => {
    try {
      const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
      const action = req.body?.action;
      if (
        !ids.length ||
        !['approve', 'exclude', 'mark_taught', 'unmark_taught', 'require_verification'].includes(
          action,
        )
      ) {
        res.status(400).json({ error: 'Valid word IDs and bulk action are required.' });
        return;
      }
      const changed = vocabStore.bulkUpdate(ids, action);
      res.json({
        changed,
        stats: vocabStore.getStats(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Bulk update failed.',
      });
    }
  });

  app.post('/api/topics', (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name : '';
      const settings = vocabStore.addTopic(name);
      res.status(201).json({ settings, stats: vocabStore.getStats() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not create topic.',
      });
    }
  });

  app.patch('/api/settings', (req, res) => {
    try {
      const settings = vocabStore.updateSettings(req.body || {});
      res.json({ settings, stats: vocabStore.getStats() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not update settings.',
      });
    }
  });

  app.get('/api/vocab/export', (_req, res) => {
    const exported = vocabStore.exportAll();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="turas-focal-vocabulary-odbl.json"',
    );
    res.send(JSON.stringify(exported, null, 2));
  });

  // --- Server-Side AI-Assisted Enrichment (Interactions API) ---
  app.post('/api/ai/enrich', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI-assisted enrichment.',
        });
        return;
      }

      const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
      if (!topic) {
        res.status(400).json({ error: 'Please select or enter a topic for AI enrichment.' });
        return;
      }

      const count = Math.min(Math.max(Number(req.body?.count) || 8, 1), 15);
      const rankMin = req.body?.rankMin ? Number(req.body.rankMin) : 1;
      const rankMax = req.body?.rankMax ? Number(req.body.rankMax) : 2000;
      const wordIds = Array.isArray(req.body?.wordIds) ? req.body.wordIds.map(String) : undefined;

      const candidates = vocabStore.getUnverifiedCandidates({
        wordIds,
        rankMin,
        rankMax,
        limit: wordIds?.length ? wordIds.length : 60,
      });

      if (candidates.length === 0) {
        res.status(400).json({
          error:
            'No unverified imported lemmas were found in that selection/rank range. Verified teacher records are never overwritten.',
        });
        return;
      }

      const candidateListText = candidates
        .map((c) => `${c.irishWord} (rank ${c.frequencyRank})`)
        .join(', ');

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const prompt = wordIds?.length
        ? `Enrich EVERY ONE of the following Irish corpus lemmas for the Irish curriculum topic "${topic}".
Lemmas: ${candidateListText}
Return accurate dictionary translations, grammatical word type, difficulty level, first-year suitability for Irish secondary school (ages 12-13), accepted English alternative answers, and a simple natural Irish example sentence (containing the target word) with its English translation.`
        : `From the following list of unenriched Irish corpus lemmas, select up to ${count} words that genuinely relate to the curriculum topic "${topic}" (if fewer clearly fit, return only those that fit, and NEVER invent words outside the list):
Candidate corpus lemmas: ${candidateListText}

For each selected lemma, provide:
- exact irishWord matching the list verbatim
- accurate English translation
- difficultyLevel: "beginner", "intermediate", or "advanced"
- firstYearSuitable: boolean (true only if genuinely suitable for first-year beginner students)
- wordType: "noun", "verb", "adjective", "adverb", "preposition", "pronoun", "conjunction", or "other"
- acceptedAlternatives: 0 to 3 valid alternative English answers
- exampleSentence: a short natural Irish sentence using the word
- exampleTranslation: accurate English translation of the example sentence`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction:
          'You are a careful Irish-language (Gaeilge) lexicographer and secondary-school curriculum assistant. Only enrich words from the provided candidate list. Never invent words. Keep all output accurate and concise.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              suggestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    irishWord: { type: 'string' },
                    englishTranslation: { type: 'string' },
                    difficultyLevel: {
                      type: 'string',
                      enum: ['beginner', 'intermediate', 'advanced'],
                    },
                    firstYearSuitable: { type: 'boolean' },
                    wordType: {
                      type: 'string',
                      enum: [
                        'noun',
                        'verb',
                        'adjective',
                        'adverb',
                        'preposition',
                        'pronoun',
                        'conjunction',
                        'other',
                      ],
                    },
                    acceptedAlternatives: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    exampleSentence: { type: 'string' },
                    exampleTranslation: { type: 'string' },
                  },
                  required: [
                    'irishWord',
                    'englishTranslation',
                    'difficultyLevel',
                    'firstYearSuitable',
                    'wordType',
                    'acceptedAlternatives',
                    'exampleSentence',
                    'exampleTranslation',
                  ],
                },
              },
            },
            required: ['suggestions'],
          },
        },
      });

      const rawOutput = interaction.output_text?.trim() || '{"suggestions":[]}';
      const parsed = JSON.parse(rawOutput) as {
        suggestions?: Array<{
          irishWord: string;
          englishTranslation: string;
          difficultyLevel: DifficultyLevel;
          firstYearSuitable: boolean;
          wordType: WordType;
          acceptedAlternatives: string[];
          exampleSentence: string;
          exampleTranslation: string;
        }>;
      };

      const validCandidateSet = new Set(candidates.map((c) => c.irishWord.toLowerCase()));
      const filteredSuggestions = (parsed.suggestions || []).filter(
        (s) =>
          typeof s.irishWord === 'string' &&
          validCandidateSet.has(s.irishWord.trim().toLowerCase()) &&
          typeof s.englishTranslation === 'string' &&
          s.englishTranslation.trim().length > 0,
      );

      const applied = vocabStore.applyAiSuggestions(topic, filteredSuggestions);

      res.json({
        ok: true,
        suggestedCount: applied.length,
        records: applied,
        stats: vocabStore.getStats(),
        settings: vocabStore.getSettings(),
      });
    } catch (err) {
      console.error('AI enrichment error:', err);
      res.status(500).json({
        error:
          err instanceof Error
            ? `AI enrichment error: ${err.message}`
            : 'AI enrichment request failed.',
      });
    }
  });

  // --- Vite / Static Frontend Serving ---
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Turas Focal server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
