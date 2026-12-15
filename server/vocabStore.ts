import fs from 'fs';
import path from 'path';
import type {
  DifficultyLevel,
  TeacherSettings,
  VerificationStatus,
  VocabularyQueryResponse,
  VocabularyRecord,
  VocabularyStats,
  WordType,
} from '../src/types/vocabulary.ts';
import {
  DEFAULT_SELECTED_TOPICS,
  DEFAULT_TOPICS,
  STARTER_ENRICHMENTS,
} from '../src/data/starterEnrichment.ts';

export const GITHUB_FREQUENCY_URL =
  'https://raw.githubusercontent.com/michmech/irish-word-frequency/master/frequency.txt';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'vocabulary-db.json');

interface PersistedDatabase {
  records: VocabularyRecord[];
  settings: TeacherSettings;
}

const VALID_DIFFICULTIES = new Set<DifficultyLevel>([
  'beginner',
  'intermediate',
  'advanced',
  'unassigned',
]);

const VALID_WORD_TYPES = new Set<WordType>([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'preposition',
  'pronoun',
  'conjunction',
  'other',
  'unverified',
]);

const VALID_STATUSES = new Set<VerificationStatus>([
  'verified',
  'ai_unverified',
  'requires_verification',
  'excluded',
]);

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export class VocabStore {
  private records: VocabularyRecord[] = [];
  private settings: TeacherSettings = {
    topics: [...DEFAULT_TOPICS],
    selectedTopics: [...DEFAULT_SELECTED_TOPICS],
    overrideTopicRestriction: false,
    overrideWordIds: [],
    corpusImportedAt: null,
    corpusSource: 'pending',
    corpusTotalRecords: 0,
  };
  private initialized = false;
  public lastImportError: string | null = null;

  async init(): Promise<void> {
    if (this.initialized) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw) as PersistedDatabase;
        if (Array.isArray(parsed.records) && parsed.settings) {
          this.records = parsed.records;
          this.settings = {
            ...this.settings,
            ...parsed.settings,
            topics: Array.isArray(parsed.settings.topics)
              ? parsed.settings.topics
              : [...DEFAULT_TOPICS],
            selectedTopics: Array.isArray(parsed.settings.selectedTopics)
              ? parsed.settings.selectedTopics
              : [...DEFAULT_SELECTED_TOPICS],
            overrideWordIds: Array.isArray(parsed.settings.overrideWordIds)
              ? parsed.settings.overrideWordIds
              : [],
          };
          this.initialized = true;
          return;
        }
      } catch (err) {
        console.error('Failed to read existing vocabulary-db.json, re-initializing:', err);
      }
    }

    // First-time initialization: attempt GitHub retrieval of full frequency.txt
    try {
      await this.importFromGithub();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch frequency.txt from GitHub';
      this.lastImportError = msg;
      console.warn('Initial GitHub fetch failed:', msg);
      // Still leave initialized=true so teacher can upload frequency.txt manually
    }
    this.initialized = true;
  }

  private persist(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = path.resolve(DATA_DIR, `vocabulary-db.${process.pid}.tmp.json`);
    const payload: PersistedDatabase = {
      records: this.records,
      settings: this.settings,
    };
    fs.writeFileSync(tmpFile, JSON.stringify(payload), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  }

  async importFromGithub(): Promise<{ importedCount: number; totalRecords: number }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(GITHUB_FREQUENCY_URL, {
        signal: controller.signal,
        headers: { 'User-Agent': 'TurasFocal-IrishCorpusImporter/1.0' },
      });
      if (!res.ok) {
        throw new Error(`GitHub returned HTTP ${res.status}`);
      }
      const text = await res.text();
      this.lastImportError = null;
      return this.importFrequencyText(text, 'github');
    } finally {
      clearTimeout(timer);
    }
  }

  importFrequencyText(
    rawText: string,
    sourceKind: 'github' | 'manual_upload',
  ): { importedCount: number; totalRecords: number } {
    const cleaned = rawText.replace(/^\uFEFF/, '');
    const lines = cleaned.split(/\r?\n/);

    const existingByWord = new Map<string, VocabularyRecord>();
    const customRecords: VocabularyRecord[] = [];
    for (const rec of this.records) {
      if (rec.isCustom) {
        customRecords.push(rec);
      } else {
        existingByWord.set(rec.irishWord, rec);
      }
    }

    const starterByWord = new Map(STARTER_ENRICHMENTS.map((s) => [s.irishWord, s]));
    const now = new Date().toISOString();
    const parsedCorpus: VocabularyRecord[] = [];
    const seenWords = new Set<string>();

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith('//')) continue;

      const cols = rawLine.split('\t');
      if (cols.length < 4) continue;

      const frequencyRank = Number.parseInt(cols[0].trim(), 10);
      const irishWord = cols[1].trim();
      const corpusFrequency = Number.parseInt(cols[2].trim(), 10);
      const averageWindowSize = Number.parseInt(cols[3].trim(), 10);

      if (
        !irishWord ||
        !Number.isFinite(frequencyRank) ||
        !Number.isFinite(corpusFrequency) ||
        !Number.isFinite(averageWindowSize)
      ) {
        continue;
      }

      if (seenWords.has(irishWord)) continue;
      seenWords.add(irishWord);

      const existing = existingByWord.get(irishWord);
      if (existing) {
        parsedCorpus.push({
          ...existing,
          frequencyRank,
          irishWord,
          corpusFrequency,
          averageWindowSize,
        });
        continue;
      }

      const starter = starterByWord.get(irishWord);
      if (starter) {
        parsedCorpus.push({
          id: `corpus-${frequencyRank}-${encodeURIComponent(irishWord)}`,
          frequencyRank,
          irishWord,
          corpusFrequency,
          averageWindowSize,
          englishTranslation: starter.englishTranslation,
          topic: starter.topic,
          difficultyLevel: starter.difficultyLevel,
          firstYearSuitable: starter.firstYearSuitable,
          wordType: starter.wordType,
          acceptedAlternatives: [...starter.acceptedAlternatives],
          exampleSentence: starter.exampleSentence,
          exampleTranslation: starter.exampleTranslation,
          verificationStatus: 'verified',
          teacherApproved: true,
          alreadyTaught: starter.alreadyTaught,
          source: 'Starter 1st-Year Curriculum (Verified)',
          isCustom: false,
          visualKey: starter.visualKey,
          updatedAt: now,
        });
      } else {
        parsedCorpus.push({
          id: `corpus-${frequencyRank}-${encodeURIComponent(irishWord)}`,
          frequencyRank,
          irishWord,
          corpusFrequency,
          averageWindowSize,
          englishTranslation: '',
          topic: '',
          difficultyLevel: 'unassigned',
          firstYearSuitable: null,
          wordType: 'unverified',
          acceptedAlternatives: [],
          exampleSentence: '',
          exampleTranslation: '',
          verificationStatus: 'requires_verification',
          teacherApproved: false,
          alreadyTaught: false,
          source: 'Irish Word Frequency List (Corpus Only - Requires Verification)',
          isCustom: false,
          updatedAt: now,
        });
      }
    }

    if (parsedCorpus.length === 0) {
      throw new Error(
        'No valid 4-column tab-delimited rows found. Expected: rank [tab] lemma [tab] corpus frequency [tab] window size.',
      );
    }

    this.records = [...parsedCorpus, ...customRecords];
    this.settings.corpusImportedAt = now;
    this.settings.corpusSource = sourceKind;
    this.settings.corpusTotalRecords = parsedCorpus.length;

    // Ensure all starter topics exist in topics list
    const topicSet = new Set(this.settings.topics);
    for (const r of this.records) {
      if (r.topic && !topicSet.has(r.topic)) {
        topicSet.add(r.topic);
      }
    }
    this.settings.topics = Array.from(topicSet);
    this.persist();

    return {
      importedCount: parsedCorpus.length,
      totalRecords: this.records.length,
    };
  }

  getStats(): VocabularyStats {
    let corpusRecords = 0;
    let customRecords = 0;
    let verifiedCount = 0;
    let approvedCount = 0;
    let aiUnverifiedCount = 0;
    let requiresVerificationCount = 0;
    let excludedCount = 0;
    let alreadyTaughtCount = 0;
    let firstYearSuitableCount = 0;

    for (const r of this.records) {
      if (r.isCustom) customRecords++;
      else corpusRecords++;

      if (r.verificationStatus === 'verified') verifiedCount++;
      else if (r.verificationStatus === 'ai_unverified') aiUnverifiedCount++;
      else if (r.verificationStatus === 'requires_verification') requiresVerificationCount++;
      else if (r.verificationStatus === 'excluded') excludedCount++;

      if (r.teacherApproved && r.verificationStatus === 'verified') approvedCount++;
      if (r.alreadyTaught) alreadyTaughtCount++;
      if (r.firstYearSuitable === true) firstYearSuitableCount++;
    }

    const activeGamePoolCount = this.computeGamePool().length;

    return {
      totalRecords: this.records.length,
      corpusRecords,
      customRecords,
      verifiedCount,
      approvedCount,
      aiUnverifiedCount,
      requiresVerificationCount,
      excludedCount,
      alreadyTaughtCount,
      firstYearSuitableCount,
      activeGamePoolCount,
    };
  }

  getSettings(): TeacherSettings {
    return this.settings;
  }

  queryVocabulary(params: {
    search?: string;
    topic?: string;
    difficulty?: string;
    suitability?: string;
    status?: string;
    approved?: string;
    alreadyTaught?: string;
    rankMin?: number | null;
    rankMax?: number | null;
    sortBy?: string;
    page?: number;
    pageSize?: number;
  }): VocabularyQueryResponse {
    const searchNorm = params.search ? normalizeText(params.search) : '';
    const topicFilter = params.topic || 'all';
    const difficultyFilter = params.difficulty || 'all';
    const suitabilityFilter = params.suitability || 'all';
    const statusFilter = params.status || 'all';
    const approvedFilter = params.approved || 'all';
    const taughtFilter = params.alreadyTaught || 'all';
    const rankMin = typeof params.rankMin === 'number' && Number.isFinite(params.rankMin) ? params.rankMin : null;
    const rankMax = typeof params.rankMax === 'number' && Number.isFinite(params.rankMax) ? params.rankMax : null;

    const filtered = this.records.filter((r) => {
      if (searchNorm) {
        const matchWord = normalizeText(r.irishWord).includes(searchNorm);
        const matchTrans = normalizeText(r.englishTranslation).includes(searchNorm);
        const matchTopic = normalizeText(r.topic).includes(searchNorm);
        const matchAlt = r.acceptedAlternatives.some((a) => normalizeText(a).includes(searchNorm));
        if (!matchWord && !matchTrans && !matchTopic && !matchAlt) return false;
      }

      if (topicFilter !== 'all') {
        if (topicFilter === 'unassigned') {
          if (r.topic) return false;
        } else if (r.topic !== topicFilter) {
          return false;
        }
      }

      if (difficultyFilter !== 'all' && r.difficultyLevel !== difficultyFilter) {
        return false;
      }

      if (suitabilityFilter !== 'all') {
        if (suitabilityFilter === 'suitable' && r.firstYearSuitable !== true) return false;
        if (suitabilityFilter === 'unsuitable' && r.firstYearSuitable !== false) return false;
        if (suitabilityFilter === 'unassessed' && r.firstYearSuitable !== null) return false;
      }

      if (statusFilter !== 'all' && r.verificationStatus !== statusFilter) {
        return false;
      }

      if (approvedFilter === 'approved' && !r.teacherApproved) return false;
      if (approvedFilter === 'unapproved' && r.teacherApproved) return false;

      if (taughtFilter === 'taught' && !r.alreadyTaught) return false;
      if (taughtFilter === 'untaught' && r.alreadyTaught) return false;

      if (rankMin !== null) {
        if (r.frequencyRank === null || r.frequencyRank < rankMin) return false;
      }
      if (rankMax !== null) {
        if (r.frequencyRank === null || r.frequencyRank > rankMax) return false;
      }

      return true;
    });

    const sortBy = params.sortBy || 'rank_asc';
    filtered.sort((a, b) => {
      if (sortBy === 'rank_desc') {
        return (b.frequencyRank ?? 999999) - (a.frequencyRank ?? 999999);
      }
      if (sortBy === 'corpus_desc') {
        return (b.corpusFrequency ?? 0) - (a.corpusFrequency ?? 0);
      }
      if (sortBy === 'alpha_asc') {
        return a.irishWord.localeCompare(b.irishWord, 'ga');
      }
      if (sortBy === 'updated_desc') {
        return b.updatedAt.localeCompare(a.updatedAt);
      }
      // rank_asc default (custom words without rank go at the end)
      return (a.frequencyRank ?? 999999) - (b.frequencyRank ?? 999999);
    });

    const pageSize = Math.min(Math.max(params.pageSize || 40, 10), 200);
    const total = filtered.length;
    const maxPage = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(Math.max(params.page || 1, 1), maxPage);
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      stats: this.getStats(),
      settings: this.settings,
    };
  }

  computeGamePool(): VocabularyRecord[] {
    const selectedSet = new Set(this.settings.selectedTopics);
    const overrideSet = new Set(this.settings.overrideWordIds);

    return this.records.filter((r) => {
      if (r.verificationStatus === 'excluded') return false;
      if (!r.englishTranslation.trim()) return false;

      if (this.settings.overrideTopicRestriction) {
        // Teacher deliberately enabled override mode:
        // include all teacher-approved verified words regardless of topic checkboxes,
        // plus any specifically flagged override words that are verified or explicitly added.
        if (r.teacherApproved && r.verificationStatus === 'verified') return true;
        if (overrideSet.has(r.id) && r.verificationStatus === 'verified') return true;
        return false;
      }

      // Normal gameplay: ONLY teacher-approved + verified words belonging to selected class topics
      return (
        r.teacherApproved &&
        r.verificationStatus === 'verified' &&
        selectedSet.has(r.topic)
      );
    });
  }

  getCorpusLexicon(): Array<{ irishWord: string; frequencyRank: number | null }> {
    const seen = new Set<string>();
    const lexicon: Array<{ irishWord: string; frequencyRank: number | null }> = [];
    for (const r of this.records) {
      if (r.verificationStatus === 'excluded') continue;
      const word = r.irishWord.trim();
      if (!/^\p{L}{2,12}$/u.test(word)) continue;
      const lower = word.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      lexicon.push({
        irishWord: lower,
        frequencyRank: r.frequencyRank,
      });
    }
    return lexicon;
  }

  updateRecord(id: string, patch: Partial<VocabularyRecord>): VocabularyRecord | null {
    const idx = this.records.findIndex((r) => r.id === id);
    if (idx === -1) return null;

    const current = this.records[idx];
    const nextTopic = typeof patch.topic === 'string' ? patch.topic.trim() : current.topic;
    if (nextTopic && !this.settings.topics.includes(nextTopic)) {
      this.settings.topics.push(nextTopic);
    }

    const nextDifficulty =
      patch.difficultyLevel && VALID_DIFFICULTIES.has(patch.difficultyLevel)
        ? patch.difficultyLevel
        : current.difficultyLevel;

    const nextWordType =
      patch.wordType && VALID_WORD_TYPES.has(patch.wordType)
        ? patch.wordType
        : current.wordType;

    const nextStatus =
      patch.verificationStatus && VALID_STATUSES.has(patch.verificationStatus)
        ? patch.verificationStatus
        : current.verificationStatus;

    const nextApproved =
      typeof patch.teacherApproved === 'boolean'
        ? patch.teacherApproved && nextStatus === 'verified'
        : current.teacherApproved && nextStatus === 'verified';

    const updated: VocabularyRecord = {
      ...current,
      // Preserve immutable original corpus fields for corpus-imported words
      irishWord:
        current.isCustom && typeof patch.irishWord === 'string' && patch.irishWord.trim()
          ? patch.irishWord.trim()
          : current.irishWord,
      englishTranslation:
        typeof patch.englishTranslation === 'string'
          ? patch.englishTranslation.trim()
          : current.englishTranslation,
      topic: nextTopic,
      difficultyLevel: nextDifficulty,
      firstYearSuitable:
        patch.firstYearSuitable === null || typeof patch.firstYearSuitable === 'boolean'
          ? patch.firstYearSuitable
          : current.firstYearSuitable,
      wordType: nextWordType,
      acceptedAlternatives: Array.isArray(patch.acceptedAlternatives)
        ? patch.acceptedAlternatives.map((a) => String(a).trim()).filter(Boolean)
        : current.acceptedAlternatives,
      exampleSentence:
        typeof patch.exampleSentence === 'string'
          ? patch.exampleSentence.trim()
          : current.exampleSentence,
      exampleTranslation:
        typeof patch.exampleTranslation === 'string'
          ? patch.exampleTranslation.trim()
          : current.exampleTranslation,
      verificationStatus: nextStatus,
      teacherApproved: nextApproved,
      alreadyTaught:
        typeof patch.alreadyTaught === 'boolean' ? patch.alreadyTaught : current.alreadyTaught,
      source:
        typeof patch.source === 'string' && patch.source.trim()
          ? patch.source.trim()
          : current.source,
      updatedAt: new Date().toISOString(),
    };

    this.records[idx] = updated;
    this.persist();
    return updated;
  }

  addCustomWord(input: {
    irishWord: string;
    englishTranslation: string;
    topic: string;
    difficultyLevel?: DifficultyLevel;
    firstYearSuitable?: boolean | null;
    wordType?: WordType;
    acceptedAlternatives?: string[];
    exampleSentence?: string;
    exampleTranslation?: string;
    alreadyTaught?: boolean;
    teacherApproved?: boolean;
    verificationStatus?: VerificationStatus;
    source?: string;
  }): VocabularyRecord {
    const irishWord = input.irishWord.trim();
    if (!irishWord) {
      throw new Error('Irish word is required.');
    }

    // Check if the lemma already exists in the corpus; if so, enrich rather than duplicate unless distinct
    const existing = this.records.find(
      (r) => r.irishWord.toLowerCase() === irishWord.toLowerCase(),
    );
    if (existing) {
      const updated = this.updateRecord(existing.id, {
        englishTranslation: input.englishTranslation,
        topic: input.topic,
        difficultyLevel: input.difficultyLevel ?? 'beginner',
        firstYearSuitable: input.firstYearSuitable ?? true,
        wordType: input.wordType ?? 'noun',
        acceptedAlternatives: input.acceptedAlternatives ?? [],
        exampleSentence: input.exampleSentence ?? '',
        exampleTranslation: input.exampleTranslation ?? '',
        alreadyTaught: input.alreadyTaught ?? false,
        verificationStatus: input.verificationStatus ?? 'verified',
        teacherApproved: input.teacherApproved ?? true,
        source: input.source || 'Teacher Entry (Matched Corpus Lemma)',
      });
      if (updated) return updated;
    }

    const topic = (input.topic || '').trim();
    if (topic && !this.settings.topics.includes(topic)) {
      this.settings.topics.push(topic);
    }

    const status =
      input.verificationStatus && VALID_STATUSES.has(input.verificationStatus)
        ? input.verificationStatus
        : 'verified';

    const record: VocabularyRecord = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      frequencyRank: null,
      irishWord,
      corpusFrequency: null,
      averageWindowSize: null,
      englishTranslation: (input.englishTranslation || '').trim(),
      topic,
      difficultyLevel:
        input.difficultyLevel && VALID_DIFFICULTIES.has(input.difficultyLevel)
          ? input.difficultyLevel
          : 'beginner',
      firstYearSuitable: input.firstYearSuitable ?? true,
      wordType:
        input.wordType && VALID_WORD_TYPES.has(input.wordType) ? input.wordType : 'noun',
      acceptedAlternatives: Array.isArray(input.acceptedAlternatives)
        ? input.acceptedAlternatives.map((a) => a.trim()).filter(Boolean)
        : [],
      exampleSentence: (input.exampleSentence || '').trim(),
      exampleTranslation: (input.exampleTranslation || '').trim(),
      verificationStatus: status,
      teacherApproved: status === 'verified' ? (input.teacherApproved ?? true) : false,
      alreadyTaught: Boolean(input.alreadyTaught),
      source: input.source?.trim() || 'Teacher Created Vocabulary',
      isCustom: true,
      updatedAt: new Date().toISOString(),
    };

    this.records.unshift(record);
    this.persist();
    return record;
  }

  importCustomList(rawText: string): { addedOrUpdated: number } {
    const lines = rawText.replace(/^\uFEFF/, '').split(/\r?\n/);
    let count = 0;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) continue;

      const delimiter = line.includes('\t') ? '\t' : ',';
      const cols = line.split(delimiter).map((c) => c.trim());
      const irishWord = cols[0];
      if (!irishWord || irishWord.toLowerCase() === 'irish' || irishWord.toLowerCase() === 'lemma') {
        continue;
      }

      const englishTranslation = cols[1] || '';
      const topic = cols[2] || '';
      const rawDiff = (cols[3] || '').toLowerCase() as DifficultyLevel;
      const difficultyLevel = VALID_DIFFICULTIES.has(rawDiff) ? rawDiff : 'unassigned';
      const rawType = (cols[4] || '').toLowerCase() as WordType;
      const wordType = VALID_WORD_TYPES.has(rawType) ? rawType : 'unverified';
      const exampleSentence = cols[5] || '';
      const exampleTranslation = cols[6] || '';

      const hasTranslation = Boolean(englishTranslation);
      this.addCustomWord({
        irishWord,
        englishTranslation,
        topic,
        difficultyLevel,
        firstYearSuitable: hasTranslation ? true : null,
        wordType,
        exampleSentence,
        exampleTranslation,
        verificationStatus: hasTranslation ? 'verified' : 'requires_verification',
        teacherApproved: hasTranslation,
        source: 'Teacher Imported Vocabulary List',
      });
      count++;
    }

    if (count === 0) {
      throw new Error('No valid vocabulary rows found in uploaded list.');
    }

    return { addedOrUpdated: count };
  }

  bulkUpdate(
    ids: string[],
    action: 'approve' | 'exclude' | 'mark_taught' | 'unmark_taught' | 'require_verification',
  ): number {
    const idSet = new Set(ids);
    let changed = 0;
    const now = new Date().toISOString();

    for (let i = 0; i < this.records.length; i++) {
      const rec = this.records[i];
      if (!idSet.has(rec.id)) continue;

      if (action === 'approve') {
        if (!rec.englishTranslation.trim()) continue;
        this.records[i] = {
          ...rec,
          verificationStatus: 'verified',
          teacherApproved: true,
          source:
            rec.source.includes('Gemini AI')
              ? 'Gemini AI Suggestion (Teacher Verified)'
              : rec.source,
          updatedAt: now,
        };
        changed++;
      } else if (action === 'exclude') {
        this.records[i] = {
          ...rec,
          verificationStatus: 'excluded',
          teacherApproved: false,
          updatedAt: now,
        };
        changed++;
      } else if (action === 'mark_taught') {
        this.records[i] = { ...rec, alreadyTaught: true, updatedAt: now };
        changed++;
      } else if (action === 'unmark_taught') {
        this.records[i] = { ...rec, alreadyTaught: false, updatedAt: now };
        changed++;
      } else if (action === 'require_verification') {
        this.records[i] = {
          ...rec,
          verificationStatus: 'requires_verification',
          teacherApproved: false,
          updatedAt: now,
        };
        changed++;
      }
    }

    if (changed > 0) this.persist();
    return changed;
  }

  addTopic(topicName: string): TeacherSettings {
    const clean = topicName.trim();
    if (!clean) throw new Error('Topic name cannot be empty.');
    if (!this.settings.topics.includes(clean)) {
      this.settings.topics.push(clean);
    }
    if (!this.settings.selectedTopics.includes(clean)) {
      this.settings.selectedTopics.push(clean);
    }
    this.persist();
    return this.settings;
  }

  updateSettings(patch: Partial<TeacherSettings>): TeacherSettings {
    if (Array.isArray(patch.selectedTopics)) {
      this.settings.selectedTopics = patch.selectedTopics
        .map((t) => String(t).trim())
        .filter((t) => this.settings.topics.includes(t));
    }
    if (typeof patch.overrideTopicRestriction === 'boolean') {
      this.settings.overrideTopicRestriction = patch.overrideTopicRestriction;
    }
    if (Array.isArray(patch.overrideWordIds)) {
      this.settings.overrideWordIds = patch.overrideWordIds.map(String);
    }
    this.persist();
    return this.settings;
  }

  getUnverifiedCandidates(params: {
    wordIds?: string[];
    rankMin?: number;
    rankMax?: number;
    limit?: number;
  }): VocabularyRecord[] {
    if (Array.isArray(params.wordIds) && params.wordIds.length > 0) {
      const idSet = new Set(params.wordIds);
      // NEVER include verified or teacher-approved records in AI enrichment
      return this.records.filter(
        (r) =>
          idSet.has(r.id) &&
          r.verificationStatus !== 'verified' &&
          !r.teacherApproved &&
          r.verificationStatus !== 'excluded',
      );
    }

    const min = params.rankMin ?? 1;
    const max = params.rankMax ?? 1800;
    const poolSize = Math.min(Math.max(params.limit ?? 45, 10), 80);

    return this.records
      .filter(
        (r) =>
          !r.isCustom &&
          r.frequencyRank !== null &&
          r.frequencyRank >= min &&
          r.frequencyRank <= max &&
          r.verificationStatus === 'requires_verification' &&
          !r.teacherApproved,
      )
      .sort((a, b) => (a.frequencyRank ?? 999999) - (b.frequencyRank ?? 999999))
      .slice(0, poolSize);
  }

  applyAiSuggestions(
    topic: string,
    suggestions: Array<{
      irishWord: string;
      englishTranslation: string;
      difficultyLevel: DifficultyLevel;
      firstYearSuitable: boolean;
      wordType: WordType;
      acceptedAlternatives: string[];
      exampleSentence: string;
      exampleTranslation: string;
    }>,
  ): VocabularyRecord[] {
    const now = new Date().toISOString();
    const updatedRecords: VocabularyRecord[] = [];
    const cleanTopic = topic.trim();

    if (cleanTopic && !this.settings.topics.includes(cleanTopic)) {
      this.settings.topics.push(cleanTopic);
    }

    const suggestionMap = new Map(
      suggestions.map((s) => [s.irishWord.trim().toLowerCase(), s]),
    );

    for (let i = 0; i < this.records.length; i++) {
      const rec = this.records[i];
      // CRITICAL SAFEGUARD: Never allow AI to silently overwrite verified or teacher-approved information!
      if (rec.verificationStatus === 'verified' || rec.teacherApproved) continue;
      if (rec.verificationStatus === 'excluded') continue;

      const s = suggestionMap.get(rec.irishWord.toLowerCase());
      if (!s) continue;

      const diff = VALID_DIFFICULTIES.has(s.difficultyLevel) ? s.difficultyLevel : 'beginner';
      const wType = VALID_WORD_TYPES.has(s.wordType) ? s.wordType : 'unverified';

      const enriched: VocabularyRecord = {
        ...rec,
        englishTranslation: s.englishTranslation.trim(),
        topic: cleanTopic || rec.topic,
        difficultyLevel: diff,
        firstYearSuitable: Boolean(s.firstYearSuitable),
        wordType: wType,
        acceptedAlternatives: Array.isArray(s.acceptedAlternatives)
          ? s.acceptedAlternatives.map((a) => String(a).trim()).filter(Boolean)
          : [],
        exampleSentence: (s.exampleSentence || '').trim(),
        exampleTranslation: (s.exampleTranslation || '').trim(),
        // MUST remain UNVERIFIED until approved by teacher
        verificationStatus: 'ai_unverified',
        teacherApproved: false,
        source: 'Gemini AI Suggestion (Unverified)',
        updatedAt: now,
      };

      this.records[i] = enriched;
      updatedRecords.push(enriched);
    }

    if (updatedRecords.length > 0) {
      this.persist();
    }
    return updatedRecords;
  }

  exportAll(): {
    attribution: Record<string, string>;
    records: VocabularyRecord[];
  } {
    return {
      attribution: {
        corpusTitle: 'Liosta Minicíochta Focal Gaeilge | Irish Word Frequency List',
        corpusAuthor: 'Michal Boleslav Měchura (michmech)',
        corpusRepository: 'https://github.com/michmech/irish-word-frequency',
        corpusLicense: 'Open Database License (ODbL) 1.0 (https://opendatacommons.org/licenses/odbl/1-0/)',
        enrichmentNotice:
          'Original 4 corpus columns (frequencyRank, irishWord, corpusFrequency, averageWindowSize) are licensed under ODbL 1.0. Educational enrichments, translations, and teacher-created words are tracked with explicit source and verificationStatus metadata.',
      },
      records: this.records,
    };
  }
}

export const vocabStore = new VocabStore();
