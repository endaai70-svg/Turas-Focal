import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Check,
  ChevronRight,
  Clock,
  Compass,
  Flag,
  HelpCircle,
  Lock,
  MapPin,
  RotateCcw,
  Target,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  ChallengeFormat,
  CorpusLexiconEntry,
  TeacherSettings,
  VocabularyRecord,
  VocabularyStats,
} from '../types/vocabulary.ts';
import { hasDistinctPicture, WordIllustration } from './WordIllustration.tsx';
import { WordForgeChallenge } from './WordForgeChallenge.tsx';
import { playFeedbackTone, speakIrishText } from '../utils/audio.ts';
import {
  analyzeSentenceGrammar,
  type SentenceGrammarAnalysis,
} from '../utils/irishGrammar.ts';
import type { BuiltWordResult } from '../utils/wordBuilder.ts';

type GamePhase =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'STAGE_SUMMARY'
  | 'ADVENTURE_COMPLETE'
  | 'WORD_FORGE_PLAY'
  | 'WORD_FORGE_SUMMARY';

interface EncounterEntry {
  id: string;
  irishWord: string;
  englishTranslation: string;
  topic: string;
  frequencyRank: number | null;
  seenCount: number;
  correctCount: number;
  formatsUsed: ChallengeFormat[];
}

interface ChallengeQuestion {
  id: string;
  stageIndex: number;
  word: VocabularyRecord;
  format: ChallengeFormat;
  isRevisit: boolean;
  options: string[];
  missingIndices?: number[];
  tileLetters?: string[];
  blankedSentence?: string;
  grammar?: SentenceGrammarAnalysis;
  forgeTargetPoints?: number;
}

interface StageConfig {
  index: number;
  title: string;
  subtitle: string;
  region: string;
  questionCount: number;
  targetScore: number;
  timerSeconds: number;
  accentBg: string;
  description: string;
  image: string;
  fallbackBg: string;
}

interface AdventureGameProps {
  onOpenTeacherStudio: () => void;
}

const STORAGE_KEY = 'turas_focal_adventure_journal_v1';
const COMPLETED_STAGES_KEY = 'turas_focal_completed_stages_v2';
const BEST_STAGE_SCORES_KEY = 'turas_focal_best_scores_v1';
const WORD_FORGE_PASSED_KEY = 'turas_focal_word_forge_passed_v1';

const STAGES: StageConfig[] = [
  {
    index: 0,
    title: 'Conair 1 · Na Bunfhocail',
    subtitle: 'Level 1 · Core Frequency',
    region: 'Coastal Trail',
    questionCount: 7,
    targetScore: 70,
    timerSeconds: 95,
    accentBg: 'bg-emerald-600',
    description:
      'High-frequency core Irish words, picture matching, and an opening letter rack.',
    image: '/src/assets/images/hero_irish_adventure_1797335581539.jpg',
    fallbackBg: 'from-slate-900 to-emerald-950',
  },
  {
    index: 1,
    title: 'Conair 2 · An Baile',
    subtitle: 'Level 2 · Town & School',
    region: 'Town & School',
    questionCount: 8,
    targetScore: 85,
    timerSeconds: 105,
    accentBg: 'bg-amber-600',
    description:
      'Classroom terms, initial mutation notes, word scrambles, and letter-rack points.',
    image: '/src/assets/images/stage_village_school_1797335582350.jpg',
    fallbackBg: 'from-slate-900 to-amber-950',
  },
  {
    index: 2,
    title: 'Conair 3 · An Cistin',
    subtitle: 'Level 3 · Food & Daily Life',
    region: 'Kitchen Table',
    questionCount: 8,
    targetScore: 95,
    timerSeconds: 110,
    accentBg: 'bg-orange-600',
    description:
      'Food, family, missing-letter spelling challenges, and spaced word revisits.',
    image: '/src/assets/images/stage_irish_cafe_1797337902509.jpg',
    fallbackBg: 'from-slate-900 to-orange-950',
  },
  {
    index: 3,
    title: 'Conair 4 · An Sráidbhaile',
    subtitle: 'Level 4 · Village Square',
    region: 'Market Town',
    questionCount: 9,
    targetScore: 110,
    timerSeconds: 120,
    accentBg: 'bg-teal-600',
    description:
      'Stepped-up mix with two Word Forge letter racks, sentences, and English-to-Irish.',
    image: '/src/assets/images/stage_irish_village_1797337903545.jpg',
    fallbackBg: 'from-slate-900 to-teal-950',
  },
  {
    index: 4,
    title: 'Conair 5 · Cnoc na Gaeilge',
    subtitle: 'Level 5 · Connemara Pass',
    region: 'Mountain Pass',
    questionCount: 9,
    targetScore: 120,
    timerSeconds: 125,
    accentBg: 'bg-indigo-600',
    description:
      'Combine corpus vocabulary recall, grammar mutations, and high-score word building.',
    image: '/src/assets/images/stage_connemara_pass_1797337902179.jpg',
    fallbackBg: 'from-slate-900 to-indigo-950',
  },
  {
    index: 5,
    title: 'Conair 6 · An Cósta Thiar',
    subtitle: 'Level 6 · Atlantic Harbour',
    region: 'Atlantic Coast',
    questionCount: 10,
    targetScore: 135,
    timerSeconds: 135,
    accentBg: 'bg-sky-600',
    description:
      'Full 10-challenge finale with active Irish recall, double letter racks, and mastery review.',
    image: '/src/assets/images/stage_atlantic_coast_1797335582278.jpg',
    fallbackBg: 'from-slate-900 to-sky-950',
  },
];

const WORD_FORGE_TIERS = [
  { index: 0, title: 'Tier 1 · Rack Warm-Up', targetPoints: 50, timerSeconds: 75 },
  { index: 1, title: 'Tier 2 · Village Lexicon', targetPoints: 70, timerSeconds: 85 },
  { index: 2, title: 'Tier 3 · Fada & Length', targetPoints: 90, timerSeconds: 95 },
  { index: 3, title: 'Tier 4 · Corpus Master', targetPoints: 115, timerSeconds: 105 },
];

const FORMAT_LABELS: Record<ChallengeFormat, string> = {
  picture_id: 'Aithint Pictiúir',
  irish_to_english: 'Irish to English',
  english_to_irish: 'English to Irish',
  missing_letters: 'Missing Letters',
  word_scramble: 'Word Scramble',
  sentence_completion: 'Sentence Completion',
  word_builder: 'Word Forge (Letter Rack)',
};

const FADA_VOWELS = ['á', 'é', 'í', 'ó', 'ú', 'Á', 'É', 'Í', 'Ó', 'Ú'];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function stripFadas(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function buildMissingLetterData(word: string): {
  maskedChars: Array<{ char: string; isBlank: boolean }>;
  missingIndices: number[];
  tilePool: string[];
} {
  const chars = Array.from(word);
  const letterIndices = chars
    .map((c, idx) => ({ c, idx }))
    .filter((item) => /\p{L}/u.test(item.c));

  const targetCount =
    letterIndices.length <= 3 ? 1 : letterIndices.length <= 6 ? 2 : 3;

  const candidateIndices =
    letterIndices.length > 2
      ? letterIndices.slice(1).map((x) => x.idx)
      : letterIndices.map((x) => x.idx);

  const chosen = shuffleArray(candidateIndices).slice(0, targetCount).sort((a, b) => a - b);
  const chosenSet = new Set(chosen);
  const missingLetters = chosen.map((idx) => chars[idx]);

  const distractorPool = ['a', 'e', 'i', 'o', 'u', 'á', 'é', 'í', 'r', 'n', 's', 'l', 't', 'c', 'm'];
  const distractors = shuffleArray(
    distractorPool.filter((d) => !missingLetters.includes(d)),
  ).slice(0, 4);

  return {
    maskedChars: chars.map((char, idx) => ({
      char,
      isBlank: chosenSet.has(idx),
    })),
    missingIndices: chosen,
    tilePool: shuffleArray([...missingLetters, ...distractors]),
  };
}

function pickFormatForWord(
  word: VocabularyRecord,
  stageIndex: number,
  poolSize: number,
  usedFormatsForWord: ChallengeFormat[],
): ChallengeFormat {
  const eligible: ChallengeFormat[] = ['irish_to_english', 'english_to_irish'];

  if (poolSize >= 4 && hasDistinctPicture(word)) {
    eligible.push('picture_id');
  }
  if (word.irishWord.length >= 2 && !word.irishWord.includes(' ')) {
    eligible.push('missing_letters');
  }
  if (word.irishWord.length >= 3 && !word.irishWord.includes(' ')) {
    eligible.push('word_scramble');
  }
  if (poolSize >= 4 && analyzeSentenceGrammar(word.exampleSentence, word.irishWord)) {
    eligible.push('sentence_completion');
  }

  const stagePreference: Record<number, ChallengeFormat[]> = {
    0: ['picture_id', 'irish_to_english', 'missing_letters', 'word_scramble', 'sentence_completion', 'english_to_irish'],
    1: ['word_scramble', 'sentence_completion', 'picture_id', 'irish_to_english', 'missing_letters', 'english_to_irish'],
    2: ['missing_letters', 'sentence_completion', 'picture_id', 'english_to_irish', 'word_scramble', 'irish_to_english'],
    3: ['sentence_completion', 'english_to_irish', 'word_scramble', 'missing_letters', 'picture_id', 'irish_to_english'],
    4: ['english_to_irish', 'sentence_completion', 'missing_letters', 'word_scramble', 'irish_to_english', 'picture_id'],
    5: ['english_to_irish', 'sentence_completion', 'word_scramble', 'missing_letters', 'irish_to_english', 'picture_id'],
  };

  const preferred = stagePreference[stageIndex] || stagePreference[0];
  const unusedPreferred = preferred.filter(
    (fmt) => eligible.includes(fmt) && !usedFormatsForWord.includes(fmt),
  );
  if (unusedPreferred.length > 0) {
    const slice = unusedPreferred.slice(0, 2);
    return slice[Math.floor(Math.random() * slice.length)];
  }
  const anyPreferred = preferred.filter((fmt) => eligible.includes(fmt));
  return anyPreferred[Math.floor(Math.random() * anyPreferred.length)] || 'irish_to_english';
}

function buildQuestion(
  word: VocabularyRecord,
  allWords: VocabularyRecord[],
  stageIndex: number,
  isRevisit: boolean,
  format: ChallengeFormat,
  qIdx: number,
): ChallengeQuestion {
  const distractorsPool = shuffleArray(allWords.filter((w) => w.id !== word.id));

  let options: string[] = [];
  if (format === 'irish_to_english') {
    const englishDistractors = distractorsPool
      .map((w) => w.englishTranslation)
      .filter((t) => t.toLowerCase() !== word.englishTranslation.toLowerCase())
      .slice(0, 3);
    options = shuffleArray([word.englishTranslation, ...englishDistractors]);
  } else if (format === 'picture_id' || format === 'sentence_completion') {
    const irishDistractors = distractorsPool
      .map((w) => w.irishWord)
      .filter((t) => t.toLowerCase() !== word.irishWord.toLowerCase())
      .slice(0, 3);
    options = shuffleArray([word.irishWord, ...irishDistractors]);
  }

  const missingData =
    format === 'missing_letters' ? buildMissingLetterData(word.irishWord) : null;

  const grammarAnalysis =
    format === 'sentence_completion'
      ? analyzeSentenceGrammar(word.exampleSentence, word.irishWord) ?? undefined
      : undefined;

  const tileLetters =
    format === 'word_scramble'
      ? shuffleArray(Array.from(word.irishWord))
      : missingData?.tilePool;

  return {
    id: `q-${stageIndex}-${qIdx}-${word.id}-${format}`,
    stageIndex,
    word,
    format,
    isRevisit,
    options,
    missingIndices: missingData?.missingIndices,
    tileLetters,
    blankedSentence: grammarAnalysis?.blankedSentence,
    grammar: grammarAnalysis,
    forgeTargetPoints: format === 'word_builder' ? 25 + stageIndex * 5 : undefined,
  };
}

function buildStageQuestions(
  stageIndex: number,
  pool: VocabularyRecord[],
  encounterLog: Record<string, EncounterEntry>,
): ChallengeQuestion[] {
  if (pool.length === 0) return [];

  const stage = STAGES[stageIndex] || STAGES[0];
  const difficultyWeight = (w: VocabularyRecord) => {
    if (w.difficultyLevel === 'beginner') return 0;
    if (w.difficultyLevel === 'intermediate') return 1;
    if (w.difficultyLevel === 'advanced') return 2;
    return 1;
  };

  const ordered = [...pool].sort((a, b) => {
    if (stageIndex <= 1) {
      const taughtScore = (b.alreadyTaught ? 1 : 0) - (a.alreadyTaught ? 1 : 0);
      if (taughtScore !== 0) return taughtScore;
      const diffScore = difficultyWeight(a) - difficultyWeight(b);
      if (diffScore !== 0) return diffScore;
      return (a.frequencyRank ?? 99999) - (b.frequencyRank ?? 99999);
    }
    if (stageIndex >= 4) {
      const diffScore = difficultyWeight(b) - difficultyWeight(a);
      if (diffScore !== 0) return diffScore;
      return (b.frequencyRank ?? 0) - (a.frequencyRank ?? 0);
    }
    return (a.frequencyRank ?? 99999) - (b.frequencyRank ?? 99999);
  });

  const stageTargetCount = stage.questionCount;
  const previouslySeenIds = new Set(
    Object.values(encounterLog)
      .filter((e) => e.seenCount > 0)
      .map((e) => e.id),
  );

  const revisitCandidates = pool
    .filter((w) => previouslySeenIds.has(w.id))
    .sort((a, b) => {
      const ea = encounterLog[a.id];
      const eb = encounterLog[b.id];
      const accA = ea ? ea.correctCount / Math.max(1, ea.seenCount) : 1;
      const accB = eb ? eb.correctCount / Math.max(1, eb.seenCount) : 1;
      return accA - accB;
    });

  const freshCandidates = ordered.filter((w) => !previouslySeenIds.has(w.id));
  const selected: Array<{ word: VocabularyRecord; isRevisit: boolean }> = [];
  const usedIds = new Set<string>();

  if (stageIndex > 0 && revisitCandidates.length > 0) {
    const revisitCount = Math.min(2, revisitCandidates.length, Math.floor(stageTargetCount / 3));
    for (let i = 0; i < revisitCount; i++) {
      selected.push({ word: revisitCandidates[i], isRevisit: true });
      usedIds.add(revisitCandidates[i].id);
    }
  }

  // Fill remaining slots (allowing wraparound if small custom pool)
  const loopSources = [...freshCandidates, ...ordered];
  let safetyCounter = 0;
  while (selected.length < stageTargetCount && safetyCounter < 4) {
    for (const w of loopSources) {
      if (selected.length >= stageTargetCount) break;
      if (safetyCounter === 0 && usedIds.has(w.id)) continue;
      selected.push({ word: w, isRevisit: previouslySeenIds.has(w.id) });
      usedIds.add(w.id);
    }
    safetyCounter++;
  }

  // Place 1 Word Forge challenge in stages 0-2, and 2 Word Forge challenges in stages 3-5
  const shuffled = shuffleArray(selected);
  const forgeSlots = new Set<number>();
  forgeSlots.add(Math.max(1, Math.floor(shuffled.length / 2)));
  if (stageIndex >= 3 && shuffled.length >= 6) {
    forgeSlots.add(shuffled.length - 1);
  }

  return shuffled.map((entry, idx) => {
    if (forgeSlots.has(idx)) {
      return buildQuestion(entry.word, pool, stageIndex, entry.isRevisit, 'word_builder', idx);
    }
    const prevFormats = encounterLog[entry.word.id]?.formatsUsed || [];
    const format = pickFormatForWord(entry.word, stageIndex, pool.length, prevFormats);
    return buildQuestion(entry.word, pool, stageIndex, entry.isRevisit, format, idx);
  });
}

export const AdventureGame: React.FC<AdventureGameProps> = ({ onOpenTeacherStudio }) => {
  const [pool, setPool] = useState<VocabularyRecord[]>([]);
  const [corpusLexicon, setCorpusLexicon] = useState<CorpusLexiconEntry[]>([]);
  const [settings, setSettings] = useState<TeacherSettings | null>(null);
  const [stats, setStats] = useState<VocabularyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [stageIndex, setStageIndex] = useState(0);
  const [questions, setQuestions] = useState<ChallengeQuestion[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);

  // Cumulative & per-level score tracking
  const [score, setScore] = useState(0);
  const [stageScore, setStageScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [stageCorrectCount, setStageCorrectCount] = useState(0);
  const [muted, setMuted] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);

  // Optional Timer state
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [timedBonusEarned, setTimedBonusEarned] = useState(0);

  // Standalone Word Forge mode state
  const [forgeTierIndex, setForgeTierIndex] = useState(0);
  const [forgeRoundScore, setForgeRoundScore] = useState(0);
  const [forgeWordsBuilt, setForgeWordsBuilt] = useState<BuiltWordResult[]>([]);
  const [forgePassedTiers, setForgePassedTiers] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(WORD_FORGE_PASSED_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  // Per-question interaction states
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [scrambleSlots, setScrambleSlots] = useState<Array<{ letter: string; tileIdx: number }>>([]);
  const [missingFilled, setMissingFilled] = useState<Array<{ letter: string; tileIdx: number }>>([]);
  const [showHint, setShowHint] = useState(false);
  const [showGrammarNote, setShowGrammarNote] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    detail?: string;
    grammarNote?: SentenceGrammarAnalysis;
  } | null>(null);

  const [completedStages, setCompletedStages] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(COMPLETED_STAGES_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [bestStageScores, setBestStageScores] = useState<Record<number, number>>(() => {
    try {
      const saved = localStorage.getItem(BEST_STAGE_SCORES_KEY);
      return saved ? (JSON.parse(saved) as Record<number, number>) : {};
    } catch {
      return {};
    }
  });

  const [encounterLog, setEncounterLog] = useState<Record<string, EncounterEntry>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, EncounterEntry>) : {};
    } catch {
      return {};
    }
  });

  const loadPool = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [poolRes, lexiconRes] = await Promise.all([
        fetch('/api/game/pool'),
        fetch('/api/game/lexicon'),
      ]);
      const data = await poolRes.json();
      if (!poolRes.ok) throw new Error(data.error || 'Failed to load approved vocabulary');
      setPool(data.words || []);
      setSettings(data.settings || null);
      setStats(data.stats || null);

      if (lexiconRes.ok) {
        const lexData = await lexiconRes.json();
        setCorpusLexicon(lexData.words || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load vocabulary pool.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPool();
  }, [loadPool]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(encounterLog));
    } catch {
      // Ignore storage quota errors
    }
  }, [encounterLog]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPLETED_STAGES_KEY, JSON.stringify(completedStages));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedStages]);

  useEffect(() => {
    try {
      localStorage.setItem(BEST_STAGE_SCORES_KEY, JSON.stringify(bestStageScores));
    } catch {
      // Ignore storage quota errors
    }
  }, [bestStageScores]);

  useEffect(() => {
    try {
      localStorage.setItem(WORD_FORGE_PASSED_KEY, JSON.stringify(forgePassedTiers));
    } catch {
      // Ignore storage quota errors
    }
  }, [forgePassedTiers]);

  // Countdown Timer Effect (when timerEnabled is on during PLAYING or WORD_FORGE_PLAY)
  useEffect(() => {
    if (!timerEnabled) return;
    if (phase !== 'PLAYING' && phase !== 'WORD_FORGE_PLAY') return;

    const intervalId = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [phase, timerEnabled]);

  const finishAdventureStage = useCallback(
    (finalStageScore: number, expiredByTimer = false) => {
      const stage = STAGES[stageIndex];
      const passed = finalStageScore >= stage.targetScore;
      const bonus = passed && timerEnabled && !expiredByTimer ? 20 : 0;
      const totalStageWithBonus = finalStageScore + bonus;

      setTimedOut(expiredByTimer);
      setTimedBonusEarned(bonus);
      if (bonus > 0) {
        setStageScore(totalStageWithBonus);
        setScore((s) => s + bonus);
      }

      setBestStageScores((prev) => ({
        ...prev,
        [stageIndex]: Math.max(prev[stageIndex] ?? 0, totalStageWithBonus),
      }));

      if (passed) {
        playFeedbackTone('level_complete', muted);
        setCompletedStages((prev) =>
          prev.includes(stageIndex) ? prev : [...prev, stageIndex],
        );
        if (stageIndex + 1 < STAGES.length) {
          setPhase('STAGE_SUMMARY');
        } else {
          setPhase('ADVENTURE_COMPLETE');
        }
      } else {
        playFeedbackTone('incorrect', muted);
        setPhase('STAGE_SUMMARY');
      }
    },
    [muted, stageIndex, timerEnabled],
  );

  const finishWordForgeTier = useCallback(
    (finalRoundScore: number, words: BuiltWordResult[], expiredByTimer = false) => {
      const tier = WORD_FORGE_TIERS[forgeTierIndex];
      const passed = finalRoundScore >= tier.targetPoints;
      setTimedOut(expiredByTimer);
      setForgeRoundScore(finalRoundScore);
      setForgeWordsBuilt(words);

      if (passed) {
        playFeedbackTone('level_complete', muted);
        setForgePassedTiers((prev) =>
          prev.includes(forgeTierIndex) ? prev : [...prev, forgeTierIndex],
        );
      } else {
        playFeedbackTone('incorrect', muted);
      }
      setPhase('WORD_FORGE_SUMMARY');
    },
    [forgeTierIndex, muted],
  );

  // Trigger round end when optional timer reaches 0
  useEffect(() => {
    if (!timerEnabled || timeLeft > 0) return;
    if (phase === 'PLAYING') {
      finishAdventureStage(stageScore, true);
    } else if (phase === 'WORD_FORGE_PLAY') {
      finishWordForgeTier(forgeRoundScore, forgeWordsBuilt, true);
    }
  }, [
    finishAdventureStage,
    finishWordForgeTier,
    forgeRoundScore,
    forgeWordsBuilt,
    phase,
    stageScore,
    timeLeft,
    timerEnabled,
  ]);

  const resetQuestionInputs = () => {
    setSelectedOption(null);
    setTypedAnswer('');
    setScrambleSlots([]);
    setMissingFilled([]);
    setShowHint(false);
    setShowGrammarNote(false);
    setFeedback(null);
  };

  const startStage = (targetStageIdx: number, freshLog?: Record<string, EncounterEntry>) => {
    const activeLog = freshLog ?? encounterLog;
    const targetStage = STAGES[targetStageIdx] || STAGES[0];
    const generated = buildStageQuestions(targetStageIdx, pool, activeLog);
    setStageIndex(targetStageIdx);
    setQuestions(generated);
    setQuestionIndex(0);
    setStageScore(0);
    setStageCorrectCount(0);
    setTimedOut(false);
    setTimedBonusEarned(0);
    setTimeLeft(targetStage.timerSeconds);
    resetQuestionInputs();
    setPhase('PLAYING');
  };

  const startNewAdventure = () => {
    const emptyLog: Record<string, EncounterEntry> = {};
    setEncounterLog(emptyLog);
    setCompletedStages([]);
    setBestStageScores({});
    setScore(0);
    setStreak(0);
    startStage(0, emptyLog);
  };

  const startWordForgeTier = (tierIdx: number) => {
    const tier = WORD_FORGE_TIERS[tierIdx] || WORD_FORGE_TIERS[0];
    setForgeTierIndex(tierIdx);
    setForgeRoundScore(0);
    setForgeWordsBuilt([]);
    setTimedOut(false);
    setTimeLeft(tier.timerSeconds);
    setPhase('WORD_FORGE_PLAY');
  };

  const currentQuestion = questions[questionIndex] || null;

  const recordAttempt = (q: ChallengeQuestion, isCorrect: boolean) => {
    setEncounterLog((prev) => {
      const existing = prev[q.word.id];
      const nextFormats = existing
        ? Array.from(new Set([...existing.formatsUsed, q.format]))
        : [q.format];
      return {
        ...prev,
        [q.word.id]: {
          id: q.word.id,
          irishWord: q.word.irishWord,
          englishTranslation: q.word.englishTranslation,
          topic: q.word.topic,
          frequencyRank: q.word.frequencyRank,
          seenCount: (existing?.seenCount ?? 0) + 1,
          correctCount: (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0),
          formatsUsed: nextFormats,
        },
      };
    });

    if (isCorrect) {
      const earned = (q.isRevisit ? 15 : 10) + Math.min(streak * 2, 10);
      setScore((s) => s + earned);
      setStageScore((ss) => ss + earned);
      setStreak((st) => st + 1);
      setStageCorrectCount((c) => c + 1);
      playFeedbackTone('correct', muted);
    } else {
      setStreak(0);
      playFeedbackTone('incorrect', muted);
    }
  };

  const handleForgeWordInStage = (result: BuiltWordResult) => {
    setScore((s) => s + result.points);
    setStageScore((ss) => ss + result.points);

    const matchedPool = pool.find(
      (w) => w.irishWord.trim().toLowerCase() === result.word.toLowerCase(),
    );
    if (matchedPool) {
      setEncounterLog((prev) => {
        const existing = prev[matchedPool.id];
        const nextFormats = existing
          ? Array.from(new Set([...existing.formatsUsed, 'word_builder' as ChallengeFormat]))
          : (['word_builder'] as ChallengeFormat[]);
        return {
          ...prev,
          [matchedPool.id]: {
            id: matchedPool.id,
            irishWord: matchedPool.irishWord,
            englishTranslation: matchedPool.englishTranslation,
            topic: matchedPool.topic,
            frequencyRank: matchedPool.frequencyRank,
            seenCount: (existing?.seenCount ?? 0) + 1,
            correctCount: (existing?.correctCount ?? 0) + 1,
            formatsUsed: nextFormats,
          },
        };
      });
    }
  };

  const handleOptionSubmit = (option: string) => {
    if (!currentQuestion || feedback) return;
    setSelectedOption(option);

    const expected =
      currentQuestion.format === 'irish_to_english'
        ? currentQuestion.word.englishTranslation
        : currentQuestion.word.irishWord;

    const isCorrect = option.trim().toLowerCase() === expected.trim().toLowerCase();
    recordAttempt(currentQuestion, isCorrect);
    setFeedback({
      isCorrect,
      message: isCorrect ? 'Ceart! Spot on.' : `Not quite — expected "${expected}".`,
      detail: currentQuestion.word.exampleSentence
        ? `${currentQuestion.word.exampleSentence} — ${currentQuestion.word.exampleTranslation}`
        : undefined,
      grammarNote: currentQuestion.grammar,
    });
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || feedback || !typedAnswer.trim()) return;

    const answer = typedAnswer.trim();
    const accepted = [
      currentQuestion.word.irishWord,
      ...currentQuestion.word.acceptedAlternatives,
    ];
    const exactMatch = accepted.some(
      (a) => a.toLowerCase() === answer.toLowerCase(),
    );
    const fadaRelaxedMatch =
      !exactMatch &&
      stripFadas(currentQuestion.word.irishWord) === stripFadas(answer);

    const isCorrect = exactMatch;
    recordAttempt(currentQuestion, isCorrect);
    setFeedback({
      isCorrect,
      message: isCorrect
        ? 'Iontach! Exact Irish spelling.'
        : fadaRelaxedMatch
          ? `Close! Remember the síneadh fada: "${currentQuestion.word.irishWord}".`
          : `Expected "${currentQuestion.word.irishWord}".`,
      detail: currentQuestion.word.exampleSentence
        ? `${currentQuestion.word.exampleSentence} — ${currentQuestion.word.exampleTranslation}`
        : undefined,
    });
  };

  const handleScrambleSubmit = () => {
    if (!currentQuestion || feedback) return;
    const built = scrambleSlots.map((s) => s.letter).join('');
    const isCorrect =
      built.toLowerCase() === currentQuestion.word.irishWord.toLowerCase();
    recordAttempt(currentQuestion, isCorrect);
    setFeedback({
      isCorrect,
      message: isCorrect
        ? 'Ar fheabhas! Word assembled.'
        : `Correct spelling: "${currentQuestion.word.irishWord}".`,
      detail: currentQuestion.word.exampleSentence
        ? `${currentQuestion.word.exampleSentence} — ${currentQuestion.word.exampleTranslation}`
        : undefined,
    });
  };

  const handleMissingLettersSubmit = () => {
    if (!currentQuestion || feedback || !currentQuestion.missingIndices) return;
    const chars = Array.from(currentQuestion.word.irishWord);
    currentQuestion.missingIndices.forEach((wordIdx, slotIdx) => {
      if (missingFilled[slotIdx]) {
        chars[wordIdx] = missingFilled[slotIdx].letter;
      }
    });
    const built = chars.join('');
    const isCorrect =
      built.toLowerCase() === currentQuestion.word.irishWord.toLowerCase();
    recordAttempt(currentQuestion, isCorrect);
    setFeedback({
      isCorrect,
      message: isCorrect
        ? 'Go hiontach! Word completed.'
        : `Full word: "${currentQuestion.word.irishWord}".`,
      detail: currentQuestion.word.exampleSentence
        ? `${currentQuestion.word.exampleSentence} — ${currentQuestion.word.exampleTranslation}`
        : undefined,
    });
  };

  const handleNextQuestion = () => {
    if (questionIndex + 1 < questions.length) {
      setQuestionIndex((i) => i + 1);
      resetQuestionInputs();
    } else {
      finishAdventureStage(stageScore, false);
    }
  };

  const encounteredList = useMemo(
    () =>
      Object.values(encounterLog).sort(
        (a, b) => (a.frequencyRank ?? 99999) - (b.frequencyRank ?? 99999),
      ),
    [encounterLog],
  );

  const accuracyPct = useMemo(() => {
    const totals = encounteredList.reduce(
      (acc, e) => ({ seen: acc.seen + e.seenCount, right: acc.right + e.correctCount }),
      { seen: 0, right: 0 },
    );
    return totals.seen > 0 ? Math.round((totals.right / totals.seen) * 100) : 100;
  }, [encounteredList]);

  useEffect(() => {
    if (phase !== 'PLAYING' || !currentQuestion) return;
    if (currentQuestion.format === 'word_builder') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.target instanceof HTMLInputElement && !e.target.disabled) ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (feedback && e.key === 'Enter') {
        e.preventDefault();
        handleNextQuestion();
        return;
      }
      if (
        !feedback &&
        ['1', '2', '3', '4'].includes(e.key) &&
        currentQuestion.options.length >= Number(e.key)
      ) {
        const opt = currentQuestion.options[Number(e.key) - 1];
        if (opt) {
          e.preventDefault();
          handleOptionSubmit(opt);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/3" />
          <div className="h-4 bg-slate-100 rounded w-2/3" />
          <div className="h-64 bg-slate-100 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="bg-white border border-red-200 rounded-2xl p-8">
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Could not load approved vocabulary
          </h2>
          <p className="text-slate-600 mt-2">{error}</p>
          <button
            onClick={loadPool}
            className="mt-5 px-4 py-2 bg-emerald-700 text-white text-sm font-medium rounded-lg hover:bg-emerald-800 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (pool.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 md:p-10">
          <p className="text-xs font-medium text-amber-700">
            No Approved Gameplay Vocabulary Active
          </p>
          <h1 className="font-display text-3xl font-semibold text-slate-900 mt-2 text-balance">
            Select class topics or approve vocabulary in Teacher Studio
          </h1>
          <p className="text-slate-600 mt-3 max-w-2xl leading-relaxed">
            Normal student gameplay uses only teacher-verified and approved words from
            selected classroom topics. Right now there are zero approved words matching your
            active topic selection.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              onClick={onOpenTeacherStudio}
              className="px-5 py-2.5 bg-emerald-700 text-white text-sm font-medium rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
            >
              Open Teacher Studio
            </button>
            <button
              onClick={loadPool}
              className="px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Refresh Pool
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'TITLE_MENU') {
    const activeTopicsText = settings?.overrideTopicRestriction
      ? 'Teacher Override Active (All Approved Topics)'
      : settings?.selectedTopics.length
        ? settings.selectedTopics.join(' · ')
        : 'None selected';

    const nextUnlockedStageIdx = Math.min(
      STAGES.findIndex((s) => !completedStages.includes(s.index)),
      STAGES.length - 1,
    );
    const activeStartIdx = nextUnlockedStageIdx === -1 ? 0 : nextUnlockedStageIdx;
    const nextUnlockedForgeIdx = Math.min(
      WORD_FORGE_TIERS.findIndex((t) => !forgePassedTiers.includes(t.index)),
      WORD_FORGE_TIERS.length - 1,
    );
    const activeForgeIdx = nextUnlockedForgeIdx === -1 ? 0 : nextUnlockedForgeIdx;

    return (
      <div className="max-w-6xl mx-auto px-6 py-8 md:py-10 space-y-8">
        {/* 2-Column Balanced Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 bg-slate-900 text-white border border-slate-800 rounded-2xl p-7 md:p-9 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-400">
                Junior Cycle Irish · {pool.length} Verified Words · 6 Point-Gated Levels
              </p>
              <h1 className="font-display text-3xl md:text-4xl font-semibold text-white mt-3 leading-tight text-balance">
                Master core Irish vocabulary &amp; build words for points
              </h1>
              <p className="text-slate-300 mt-4 leading-relaxed text-sm md:text-base">
                Clear six progressive levels by hitting each stage&apos;s required points
                total across seven challenge formats—including letter-rack word building
                checked against the 6,450-lemma Irish corpus.
              </p>

              <div className="mt-6 pt-5 border-t border-slate-800 space-y-2.5 text-sm text-slate-300">
                <div className="flex items-start justify-between gap-4">
                  <span className="text-slate-400 shrink-0">Active Topics</span>
                  <span className="font-medium text-white text-right">
                    {activeTopicsText}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-400">Optional Timer</span>
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-800 border border-slate-700">
                    <button
                      type="button"
                      onClick={() => setTimerEnabled(false)}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        !timerEnabled
                          ? 'bg-emerald-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Untimed
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimerEnabled(true)}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        timerEnabled
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Timed (+20 Bonus)
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={() => startStage(activeStartIdx)}
                className="inline-flex items-center gap-2 px-5 py-3 bg-emerald-500 text-slate-950 text-sm font-semibold rounded-lg hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
              >
                <span>
                  {completedStages.length > 0 && completedStages.length < STAGES.length
                    ? `Play Level ${activeStartIdx + 1}`
                    : 'Start 6-Level Run'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => startWordForgeTier(activeForgeIdx)}
                className="inline-flex items-center gap-2 px-4 py-3 border border-emerald-500/40 bg-emerald-950/50 text-emerald-200 text-sm font-semibold rounded-lg hover:bg-emerald-900/60 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Word Forge (Letter Rack)</span>
              </button>
              {encounteredList.length > 0 && (
                <button
                  onClick={startNewAdventure}
                  className="px-3.5 py-3 border border-slate-700 text-slate-300 text-xs font-medium rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Reset Progress
                </button>
              )}
              <button
                onClick={() => setJournalOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-3 text-slate-300 text-xs font-medium rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <BookMarked className="w-4 h-4" />
                <span>Log ({encounteredList.length})</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[280px]">
            <img
              src="/src/assets/images/hero_irish_adventure_1797335581539.jpg"
              alt="Irish coastal trail"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </section>

        {/* Full-Width 4-Column Summary Strip Below Hero */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Journey Levels</p>
            <p className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
              {completedStages.length}/{STAGES.length}
            </p>
            <p className="text-xs text-emerald-700 mt-1">Point-gated stages passed</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Word Forge Tiers</p>
            <p className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
              {forgePassedTiers.length}/{WORD_FORGE_TIERS.length}
            </p>
            <p className="text-xs text-amber-700 mt-1">Letter-rack ranks cleared</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Accuracy</p>
            <p className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
              {accuracyPct}%
            </p>
            <p className="text-xs text-sky-700 mt-1">Across {encounteredList.length} words</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Corpus Word Check</p>
            <p className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
              {stats?.corpusRecords.toLocaleString() || '6,450'}
            </p>
            <p className="text-xs text-slate-600 mt-1">Valid Irish lemmas recognized</p>
          </div>
        </section>

        {/* Dedicated Word Forge Quick Launch Strip */}
        <section className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Word Forge · Collection of Letters
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Build real Irish words from 10-letter racks to reach each tier&apos;s mandatory point goal.
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-emerald-300">
              {timerEnabled ? 'Timer Active' : 'Timer Off (Relaxed)'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {WORD_FORGE_TIERS.map((tier) => {
              const isPassed = forgePassedTiers.includes(tier.index);
              const isUnlocked =
                tier.index === 0 || forgePassedTiers.includes(tier.index - 1);
              return (
                <div
                  key={tier.index}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    isPassed
                      ? 'border-emerald-500/50 bg-slate-800/80'
                      : isUnlocked
                        ? 'border-slate-700 bg-slate-800/50'
                        : 'border-slate-800 bg-slate-900/50 opacity-65'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-emerald-300">
                        {isPassed ? 'Cleared' : isUnlocked ? 'Ready' : 'Locked'}
                      </span>
                      <span className="font-mono-tabular text-slate-400">
                        Goal: {tier.targetPoints} pts
                      </span>
                    </div>
                    <h3 className="font-semibold text-white text-sm mt-1">
                      {tier.title}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {timerEnabled ? `${tier.timerSeconds}s limit` : 'Untimed'} · 10-tile rack
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => startWordForgeTier(tier.index)}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      isUnlocked
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isUnlocked ? (isPassed ? 'Replay Tier' : 'Play Tier') : `Pass Tier ${tier.index} First`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6-Level Point-Gated Irish Journey Route */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Compass className="w-5 h-5 text-emerald-700" />
              <h2 className="font-display text-xl font-semibold text-slate-900">
                6-Level Point-Gated Irish Journey
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {completedStages.length === STAGES.length
                ? 'Journey Complete · All 6 levels passed'
                : `${completedStages.length} of ${STAGES.length} levels passed`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {STAGES.map((st) => {
              const isDone = completedStages.includes(st.index);
              const isUnlocked =
                st.index === 0 || completedStages.includes(st.index - 1);
              const isNext = !isDone && isUnlocked;
              const bestScore = bestStageScores[st.index] ?? 0;

              return (
                <div
                  key={st.index}
                  className={`rounded-xl border overflow-hidden flex flex-col transition-colors ${
                    isDone
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : isNext
                        ? 'border-amber-300 bg-amber-50/30'
                        : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between px-4 pt-4 pb-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                          isDone
                            ? 'bg-emerald-600'
                            : isNext
                              ? st.accentBg
                              : 'bg-slate-400'
                        }`}
                      >
                        {isDone ? (
                          <Check className="w-4 h-4" />
                        ) : isNext ? (
                          <MapPin className="w-4 h-4" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">
                          {st.region} · {st.questionCount} challenges
                        </p>
                        <p className="text-xs font-semibold text-slate-800">
                          {isDone
                            ? 'Passed'
                            : isNext
                              ? 'Unlocked'
                              : `Locked · Pass Level ${st.index}`}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-700">
                      Pass: {st.targetScore} pts
                    </span>
                  </div>

                  <div className={`h-32 mx-4 mt-2 rounded-lg overflow-hidden bg-gradient-to-br ${st.fallbackBg}`}>
                    <img
                      src={st.image}
                      alt={st.title}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${!isUnlocked ? 'grayscale opacity-75' : ''}`}
                    />
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-medium text-emerald-800">{st.subtitle}</p>
                      <h3 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                        {st.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {st.description}
                      </p>
                      {bestScore > 0 && (
                        <p className="font-mono-tabular text-[11px] font-semibold text-slate-700 mt-2">
                          Best Score: {bestScore} / {st.targetScore} pts
                        </p>
                      )}
                    </div>
                    <button
                      disabled={!isUnlocked}
                      onClick={() => startStage(st.index)}
                      className={`mt-4 w-full py-2 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        !isUnlocked
                          ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          : isNext
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {!isUnlocked
                        ? `Reach ${STAGES[st.index - 1].targetScore} pts on L${st.index}`
                        : isDone
                          ? `Replay Level ${st.index + 1}`
                          : `Play Level ${st.index + 1}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {journalOpen && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Encountered Vocabulary Journal
              </h3>
              <button
                onClick={() => setJournalOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-800 rounded-lg"
                aria-label="Close journal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {encounteredList.length === 0 ? (
              <p className="text-sm text-slate-500">
                Start a level or Word Forge round to begin tracking the Irish words you encounter.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {encounteredList.map((entry) => (
                  <div
                    key={entry.id}
                    className="border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{entry.irishWord}</p>
                      <p className="text-xs text-slate-500">
                        {entry.englishTranslation} · {entry.topic || 'General'}
                      </p>
                    </div>
                    <div className="text-right font-mono-tabular text-xs text-slate-600">
                      <div>
                        {entry.correctCount}/{entry.seenCount}
                      </div>
                      {entry.frequencyRank && (
                        <div className="text-slate-400">#{entry.frequencyRank}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

  if (phase === 'WORD_FORGE_PLAY') {
    const tier = WORD_FORGE_TIERS[forgeTierIndex] || WORD_FORGE_TIERS[0];
    return (
      <div className="max-w-5xl mx-auto px-6 py-6 md:py-8 space-y-5">
        <div className="bg-slate-900 text-white border border-slate-800 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setPhase('TITLE_MENU')}
              className="text-sm font-medium text-slate-300 hover:text-white whitespace-nowrap"
            >
              ← Menu
            </button>
            <span className="text-slate-700" aria-hidden="true">
              |
            </span>
            <div>
              <p className="text-sm font-semibold text-white">{tier.title}</p>
              <p className="text-xs text-slate-400">
                Required to pass:{' '}
                <span className="font-mono-tabular text-emerald-300">
                  {tier.targetPoints} pts
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm">
            {timerEnabled && (
              <div
                className={`inline-flex items-center gap-1.5 font-mono-tabular px-2.5 py-1 rounded-lg bg-slate-800 ${
                  timeLeft <= 15
                    ? 'text-red-300'
                    : timeLeft <= 30
                      ? 'text-amber-300'
                      : 'text-slate-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatClock(timeLeft)}</span>
              </div>
            )}
            <button
              onClick={() => setMuted((m) => !m)}
              className="p-2 text-slate-400 hover:text-white rounded-lg"
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <WordForgeChallenge
            pool={pool}
            corpusLexicon={corpusLexicon}
            targetPoints={tier.targetPoints}
            muted={muted}
            rackKey={`standalone-${forgeTierIndex}-${tier.targetPoints}`}
            onWordBanked={(res) => {
              setForgeRoundScore((prev) => prev + res.points);
              setForgeWordsBuilt((prev) => [res, ...prev]);
              setScore((s) => s + res.points);
            }}
            onCompleteChallenge={({ roundScore, wordsBuilt }) =>
              finishWordForgeTier(roundScore, wordsBuilt, false)
            }
            finishButtonLabel="Complete Tier"
            allowSkipEarly={false}
          />
        </div>
      </div>
    );
  }

  if (phase === 'WORD_FORGE_SUMMARY') {
    const tier = WORD_FORGE_TIERS[forgeTierIndex] || WORD_FORGE_TIERS[0];
    const passed = forgeRoundScore >= tier.targetPoints;
    const hasNextTier = forgeTierIndex + 1 < WORD_FORGE_TIERS.length;

    return (
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <div>
            <p
              className={`text-xs font-semibold ${
                passed ? 'text-emerald-800' : 'text-red-700'
              }`}
            >
              {timedOut
                ? 'Time Expired'
                : passed
                  ? 'Tier Passed'
                  : 'Points Target Not Reached'}
            </p>
            <h2 className="font-display text-3xl font-semibold text-slate-900 mt-1">
              {passed
                ? `${tier.title} Cleared!`
                : `Need ${tier.targetPoints} pts to pass ${tier.title}`}
            </h2>
            <p className="text-slate-600 mt-2">
              You scored{' '}
              <span className="font-mono-tabular font-semibold text-slate-900">
                {forgeRoundScore} pts
              </span>{' '}
              across{' '}
              <span className="font-mono-tabular font-semibold text-slate-900">
                {forgeWordsBuilt.length}
              </span>{' '}
              Irish words built from the letter rack.
            </p>
          </div>

          {forgeWordsBuilt.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              {forgeWordsBuilt.map((w) => (
                <span
                  key={w.word}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800"
                >
                  {w.word} (+{w.points} pts)
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {passed && hasNextTier ? (
              <button
                onClick={() => startWordForgeTier(forgeTierIndex + 1)}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 transition-colors"
              >
                <span>Next: {WORD_FORGE_TIERS[forgeTierIndex + 1].title}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => startWordForgeTier(forgeTierIndex)}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{passed ? 'Play Again' : 'Retry Tier'}</span>
              </button>
            )}
            <button
              onClick={() => setPhase('TITLE_MENU')}
              className="px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors"
            >
              Route Map
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'STAGE_SUMMARY' || phase === 'ADVENTURE_COMPLETE') {
    const stage = STAGES[stageIndex];
    const isFinal = phase === 'ADVENTURE_COMPLETE';
    const passed = stageScore >= stage.targetScore;
    const pointsShort = Math.max(0, stage.targetScore - stageScore);

    return (
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="h-52 bg-slate-900 relative">
            <img
              src={
                passed && !isFinal && STAGES[stageIndex + 1]
                  ? STAGES[stageIndex + 1].image
                  : stage.image
              }
              alt={stage.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-8 space-y-6">
            {/* 6-Stage Journey Trail Stepper */}
            <div className="flex items-center justify-between gap-1.5 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
              {STAGES.map((st, idx) => {
                const isDone = completedStages.includes(st.index);
                const isCurrentFailed = idx === stageIndex && !passed;
                const isTargetNext = passed && !isFinal && idx === stageIndex + 1;
                return (
                  <React.Fragment key={st.index}>
                    <div className="flex items-center gap-1.5">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          isDone
                            ? 'bg-emerald-600 text-white'
                            : isCurrentFailed
                              ? 'bg-red-600 text-white'
                              : isTargetNext
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isDone ? <Check className="w-3.5 h-3.5" /> : st.index + 1}
                      </div>
                    </div>
                    {idx < STAGES.length - 1 && (
                      <div
                        className={`flex-1 h-1 rounded-full ${
                          completedStages.includes(st.index)
                            ? 'bg-emerald-500'
                            : idx === stageIndex && !passed
                              ? 'bg-red-300'
                              : 'bg-slate-200'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
              <Flag
                className={`w-4 h-4 shrink-0 ${
                  isFinal ? 'text-emerald-700' : 'text-slate-400'
                }`}
              />
            </div>

            <div>
              <p
                className={`text-xs font-semibold ${
                  passed ? 'text-emerald-800' : 'text-red-700'
                }`}
              >
                {timedOut
                  ? `Time Up · ${stage.title}`
                  : isFinal
                    ? 'All 6 Levels Complete · Comhghairdeas!'
                    : passed
                      ? `${stage.title} Passed`
                      : `${stage.title} · Points Goal Not Met`}
              </p>
              <h2 className="font-display text-3xl font-semibold text-slate-900 mt-1.5">
                {!passed
                  ? `Need ${pointsShort} more pts to unlock Level ${stageIndex + 2}`
                  : isFinal
                    ? 'You cleared all 6 Irish levels!'
                    : `Level ${stageIndex + 2} unlocked: ${STAGES[stageIndex + 1].title}`}
              </h2>
              <p className="text-slate-600 mt-3 leading-relaxed">
                {passed ? (
                  <>
                    You scored{' '}
                    <span className="font-mono-tabular font-semibold text-emerald-800">
                      {stageScore} pts
                    </span>{' '}
                    (target: {stage.targetScore} pts) in {stage.region}
                    {timedBonusEarned > 0
                      ? `, including a +${timedBonusEarned} pt speed bonus.`
                      : '.'}
                  </>
                ) : (
                  <>
                    Levels require at least{' '}
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {stage.targetScore} pts
                    </span>{' '}
                    to pass. You scored{' '}
                    <span className="font-mono-tabular font-semibold text-red-700">
                      {stageScore} pts
                    </span>{' '}
                    ({stageCorrectCount} of {questions.length} challenges accurate). Build
                    extra words in Word Forge or boost your streak to clear this level.
                  </>
                )}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-slate-100">
              <div
                className={`rounded-xl border p-4 ${
                  passed
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-red-50/70 border-red-200'
                }`}
              >
                <p className={`text-xs ${passed ? 'text-emerald-800' : 'text-red-800'}`}>
                  Level Points
                </p>
                <p
                  className={`font-mono-tabular text-2xl font-semibold mt-0.5 ${
                    passed ? 'text-emerald-950' : 'text-red-950'
                  }`}
                >
                  {stageScore} / {stage.targetScore}
                </p>
              </div>
              <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-4">
                <p className="text-xs text-sky-800">Words Met</p>
                <p className="font-mono-tabular text-2xl font-semibold text-sky-950 mt-0.5">
                  {encounteredList.length}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4">
                <p className="text-xs text-amber-800">Total Score</p>
                <p className="font-mono-tabular text-2xl font-semibold text-amber-950 mt-0.5">
                  {score}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {!passed ? (
                <button
                  onClick={() => startStage(stageIndex)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retry Level {stageIndex + 1}</span>
                </button>
              ) : !isFinal ? (
                <button
                  onClick={() => startStage(stageIndex + 1)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
                >
                  <span>Continue to {STAGES[stageIndex + 1].title}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={startNewAdventure}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
              )}
              <button
                onClick={() => setPhase('TITLE_MENU')}
                className="px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Route Map
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // PLAYING PHASE
  const stage = STAGES[stageIndex];
  const progressPct =
    questions.length > 0
      ? Math.round(((questionIndex + (feedback ? 1 : 0)) / questions.length) * 100)
      : 0;
  const stageTargetMet = stageScore >= stage.targetScore;
  const stagePointsPct = Math.min(
    100,
    Math.round((stageScore / Math.max(1, stage.targetScore)) * 100),
  );

  return (
    <div className="max-w-5xl mx-auto px-6 py-6 md:py-8 space-y-5">
      {/* Sleek Dark-Slate HUD & 6-Level Journey Strip */}
      <div className="bg-slate-900 text-white border border-slate-800 rounded-xl px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setPhase('TITLE_MENU')}
              className="text-sm font-medium text-slate-300 hover:text-white whitespace-nowrap"
            >
              ← Route
            </button>
            <span className="text-slate-700" aria-hidden="true">
              |
            </span>
            <div>
              <p className="text-sm font-semibold text-white">{stage.title}</p>
              <p className="text-xs text-slate-400">
                {stage.region} · Challenge{' '}
                <span className="font-mono-tabular text-slate-200">
                  {questionIndex + 1}/{questions.length}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            {timerEnabled && (
              <div
                className={`inline-flex items-center gap-1.5 font-mono-tabular px-2.5 py-1 rounded-lg bg-slate-800 ${
                  timeLeft <= 15
                    ? 'text-red-300'
                    : timeLeft <= 30
                      ? 'text-amber-300'
                      : 'text-slate-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatClock(timeLeft)}</span>
              </div>
            )}
            <div
              className={`inline-flex items-center gap-1.5 font-mono-tabular px-2.5 py-1 rounded-lg bg-slate-800 ${
                stageTargetMet ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>
                {stageScore}/{stage.targetScore} pts
              </span>
            </div>
            <div className="font-mono-tabular px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200">
              <span className="text-slate-400 text-xs mr-1.5">Combo</span>
              <span className="font-semibold">
                {streak >= 4 ? 'x2' : streak >= 2 ? 'x1.5' : `${streak}`}
              </span>
            </div>
            <button
              onClick={() => setJournalOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
            >
              <BookMarked className="w-4 h-4" />
              <span>Log ({encounteredList.length})</span>
            </button>
            <button
              onClick={() => setMuted((m) => !m)}
              className="p-2 text-slate-400 hover:text-white rounded-lg"
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Pass Threshold Bar + 6-Stage Journey Strip */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>
              {stageTargetMet
                ? 'Level Pass Target Reached — Finish remaining challenges to advance'
                : `Pass Goal: Earn ${stage.targetScore - stageScore} more pts to unlock Level ${stageIndex + 2 <= STAGES.length ? stageIndex + 2 : 'Completion'}`}
            </span>
            <span className="font-mono-tabular text-slate-300">{stagePointsPct}%</span>
          </div>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                stageTargetMet ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              style={{ width: `${stagePointsPct}%` }}
            />
          </div>

          <div className="grid grid-cols-6 gap-1.5 pt-1">
            {STAGES.map((st) => {
              const isActive = st.index === stageIndex;
              const isDone = completedStages.includes(st.index);
              const barWidth = isDone ? 100 : isActive ? progressPct : 0;
              return (
                <div key={st.index} className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span
                      className={`truncate ${
                        isActive
                          ? 'text-emerald-300 font-semibold'
                          : isDone
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                      }`}
                    >
                      L{st.index + 1}
                    </span>
                    <span className="font-mono-tabular text-slate-400">
                      {isDone ? '✓' : isActive ? `${questionIndex + 1}/${questions.length}` : ''}
                    </span>
                  </div>
                  <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        isDone ? 'bg-emerald-400' : 'bg-sky-400'
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Challenge Stage */}
      {currentQuestion && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-10">
          {/* Unboxed Metadata Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-emerald-800">
                {FORMAT_LABELS[currentQuestion.format]}
              </span>
              {currentQuestion.format !== 'word_builder' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.word.topic || 'General'}</span>
                  {currentQuestion.word.wordType !== 'unverified' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{currentQuestion.word.wordType}</span>
                    </>
                  )}
                  {currentQuestion.word.frequencyRank && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        Corpus Rank #{currentQuestion.word.frequencyRank}
                      </span>
                    </>
                  )}
                </>
              )}
              {currentQuestion.isRevisit && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-amber-700">Spaced Revisit</span>
                </>
              )}
            </div>

            {currentQuestion.format !== 'word_builder' && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakIrishText(currentQuestion.word.irishWord)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-900"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </button>
              </div>
            )}
          </div>

          {/* Challenge Body */}
          <div
            className={`py-8 mx-auto ${
              currentQuestion.format === 'word_builder' ? 'max-w-3xl' : 'max-w-2xl'
            }`}
          >
            {currentQuestion.format === 'word_builder' && (
              <WordForgeChallenge
                pool={pool}
                corpusLexicon={corpusLexicon}
                anchorWord={currentQuestion.word}
                targetPoints={currentQuestion.forgeTargetPoints ?? 30}
                muted={muted}
                rackKey={currentQuestion.id}
                onWordBanked={handleForgeWordInStage}
                onCompleteChallenge={() => {
                  setStageCorrectCount((c) => c + 1);
                  handleNextQuestion();
                }}
                finishButtonLabel="Next Challenge"
                allowSkipEarly={true}
              />
            )}

            {currentQuestion.format === 'picture_id' && (
              <div className="text-center space-y-6">
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    Cén focal Gaeilge a fhreagraíonn don phictiúr seo?
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Aithint pictiúir · Roghnaigh an focal ceart thíos
                  </p>
                </div>
                <div className="flex justify-center">
                  <WordIllustration word={currentQuestion.word} size="lg" />
                </div>
                {showHint && (
                  <p className="text-xs text-emerald-800 font-medium">
                    Which Irish word matches this pictiúr? · Meaning: {currentQuestion.word.englishTranslation} · Starts with &ldquo;
                    {currentQuestion.word.irishWord.charAt(0)}&rdquo;
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = selectedOption === opt;
                    const isAnswer =
                      opt.toLowerCase() === currentQuestion.word.irishWord.toLowerCase();
                    let style =
                      'border-slate-200 bg-white text-slate-900 hover:border-emerald-600 hover:bg-emerald-50/40';
                    if (feedback) {
                      if (isAnswer) {
                        style = 'border-emerald-600 bg-emerald-50 text-emerald-900';
                      } else if (isPicked && !isAnswer) {
                        style = 'border-red-400 bg-red-50 text-red-900';
                      } else {
                        style = 'border-slate-200 bg-slate-50 text-slate-400';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        disabled={Boolean(feedback)}
                        onClick={() => handleOptionSubmit(opt)}
                        className={`min-h-[54px] px-4 py-3 border rounded-xl text-base font-semibold transition-colors flex items-center justify-between gap-3 ${style}`}
                      >
                        <span className="font-mono-tabular text-xs text-slate-400 border border-slate-200 rounded px-1.5 py-0.5">
                          {idx + 1}
                        </span>
                        <span className="flex-1 text-center">{opt}</span>
                        <span className="w-5" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {currentQuestion.format === 'irish_to_english' && (
              <div className="text-center space-y-6">
                <p className="text-sm font-medium text-slate-500">
                  Choose the English meaning for this Irish word
                </p>
                <div>
                  <h2 className="font-display text-4xl md:text-5xl font-semibold text-slate-900">
                    {currentQuestion.word.irishWord}
                  </h2>
                  {showHint && currentQuestion.word.exampleSentence && (
                    <p className="text-sm text-slate-600 mt-3 italic">
                      &ldquo;{currentQuestion.word.exampleSentence}&rdquo;
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = selectedOption === opt;
                    const isAnswer =
                      opt.toLowerCase() ===
                      currentQuestion.word.englishTranslation.toLowerCase();
                    let style =
                      'border-slate-200 bg-white text-slate-900 hover:border-emerald-600 hover:bg-emerald-50/40';
                    if (feedback) {
                      if (isAnswer) {
                        style = 'border-emerald-600 bg-emerald-50 text-emerald-900';
                      } else if (isPicked && !isAnswer) {
                        style = 'border-red-400 bg-red-50 text-red-900';
                      } else {
                        style = 'border-slate-200 bg-slate-50 text-slate-400';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        disabled={Boolean(feedback)}
                        onClick={() => handleOptionSubmit(opt)}
                        className={`min-h-[54px] px-4 py-3 border rounded-xl text-base font-medium transition-colors flex items-center justify-between gap-3 ${style}`}
                      >
                        <span className="font-mono-tabular text-xs text-slate-400 border border-slate-200 rounded px-1.5 py-0.5">
                          {idx + 1}
                        </span>
                        <span className="flex-1 text-center">{opt}</span>
                        <span className="w-5" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {currentQuestion.format === 'english_to_irish' && (
              <form onSubmit={handleTypedSubmit} className="space-y-6 text-center">
                <p className="text-sm font-medium text-slate-500">
                  Translate into Irish (Gaeilge)
                </p>
                <div>
                  <h2 className="font-display text-3xl md:text-4xl font-semibold text-slate-900">
                    {currentQuestion.word.englishTranslation}
                  </h2>
                  {showHint && (
                    <p className="text-xs text-slate-500 mt-2">
                      First letter: &ldquo;{currentQuestion.word.irishWord.charAt(0)}&rdquo; ·{' '}
                      <span className="font-mono-tabular">
                        {currentQuestion.word.irishWord.length}
                      </span>{' '}
                      letters
                    </p>
                  )}
                </div>

                <div className="max-w-md mx-auto space-y-3">
                  <input
                    type="text"
                    value={typedAnswer}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    disabled={Boolean(feedback)}
                    placeholder="Type the Irish word..."
                    autoFocus
                    className="w-full px-4 py-3 text-center text-lg font-medium border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />

                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="text-xs text-slate-400 mr-1">Fada:</span>
                    {FADA_VOWELS.slice(0, 5).map((vowel) => (
                      <button
                        key={vowel}
                        type="button"
                        disabled={Boolean(feedback)}
                        onClick={() => setTypedAnswer((prev) => prev + vowel)}
                        className="w-9 h-9 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        {vowel}
                      </button>
                    ))}
                  </div>

                  {!feedback && (
                    <button
                      type="submit"
                      disabled={!typedAnswer.trim()}
                      className="w-full py-3 bg-emerald-700 text-white text-sm font-semibold rounded-xl hover:bg-emerald-800 disabled:opacity-40 transition-colors"
                    >
                      Check Answer
                    </button>
                  )}
                </div>
              </form>
            )}

            {currentQuestion.format === 'missing_letters' && (
              <div className="space-y-6 text-center">
                <p className="text-sm font-medium text-slate-500">
                  Fill in the missing letters for{' '}
                  <span className="text-slate-900 font-semibold">
                    &ldquo;{currentQuestion.word.englishTranslation}&rdquo;
                  </span>
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2 py-2">
                  {Array.from(currentQuestion.word.irishWord).map((ch, idx) => {
                    const missingIdxPos = currentQuestion.missingIndices?.indexOf(idx) ?? -1;
                    const isBlank = missingIdxPos !== -1;
                    const filledEntry = isBlank ? missingFilled[missingIdxPos] : null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!isBlank || Boolean(feedback) || !filledEntry}
                        onClick={() => {
                          if (!isBlank || feedback) return;
                          setMissingFilled((prev) =>
                            prev.filter((_, i) => i !== missingIdxPos),
                          );
                        }}
                        className={`w-11 h-12 rounded-xl border text-xl font-semibold flex items-center justify-center transition-colors ${
                          isBlank
                            ? filledEntry
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                              : 'border-dashed border-slate-400 bg-slate-50 text-slate-400'
                            : 'border-slate-200 bg-white text-slate-900'
                        }`}
                      >
                        {isBlank ? filledEntry?.letter || '_' : ch}
                      </button>
                    );
                  })}
                </div>

                {!feedback && currentQuestion.tileLetters && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {currentQuestion.tileLetters.map((letter, tileIdx) => {
                        const alreadyUsed = missingFilled.some((m) => m.tileIdx === tileIdx);
                        return (
                          <button
                            key={tileIdx}
                            type="button"
                            disabled={
                              alreadyUsed ||
                              missingFilled.length >=
                                (currentQuestion.missingIndices?.length || 0)
                            }
                            onClick={() =>
                              setMissingFilled((prev) => [...prev, { letter, tileIdx }])
                            }
                            className={`w-11 h-11 rounded-lg border text-base font-semibold transition-colors ${
                              alreadyUsed
                                ? 'border-slate-100 bg-slate-100 text-slate-300'
                                : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {letter}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setMissingFilled([])}
                        className="px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        disabled={
                          missingFilled.length <
                          (currentQuestion.missingIndices?.length || 0)
                        }
                        onClick={handleMissingLettersSubmit}
                        className="px-6 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-40"
                      >
                        Check Word
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {currentQuestion.format === 'word_scramble' && (
              <div className="space-y-6 text-center">
                <p className="text-sm font-medium text-slate-500">
                  Unscramble the Irish word for{' '}
                  <span className="text-slate-900 font-semibold">
                    &ldquo;{currentQuestion.word.englishTranslation}&rdquo;
                  </span>
                </p>

                <div className="min-h-[56px] flex flex-wrap items-center justify-center gap-2 py-2 px-4 rounded-xl bg-slate-50 border border-slate-200">
                  {scrambleSlots.length === 0 ? (
                    <span className="text-sm text-slate-400">
                      Click letters below in order
                    </span>
                  ) : (
                    scrambleSlots.map((slot, pos) => (
                      <button
                        key={`${slot.tileIdx}-${pos}`}
                        type="button"
                        disabled={Boolean(feedback)}
                        onClick={() =>
                          setScrambleSlots((prev) => prev.filter((_, i) => i !== pos))
                        }
                        className="w-11 h-11 rounded-lg border border-emerald-600 bg-white text-lg font-semibold text-emerald-900 hover:bg-red-50"
                      >
                        {slot.letter}
                      </button>
                    ))
                  )}
                </div>

                {showHint && (
                  <p className="text-xs text-slate-500">
                    Starts with &ldquo;{currentQuestion.word.irishWord.charAt(0)}&rdquo;
                  </p>
                )}

                {!feedback && currentQuestion.tileLetters && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {currentQuestion.tileLetters.map((letter, tileIdx) => {
                        const used = scrambleSlots.some((s) => s.tileIdx === tileIdx);
                        return (
                          <button
                            key={tileIdx}
                            type="button"
                            disabled={used}
                            onClick={() =>
                              setScrambleSlots((prev) => [...prev, { letter, tileIdx }])
                            }
                            className={`w-11 h-11 rounded-lg border text-lg font-semibold transition-colors ${
                              used
                                ? 'border-slate-100 bg-slate-100 text-slate-300'
                                : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {letter}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setScrambleSlots([])}
                        className="px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
                      >
                        Reset Tiles
                      </button>
                      <button
                        type="button"
                        disabled={
                          scrambleSlots.length !== currentQuestion.word.irishWord.length
                        }
                        onClick={handleScrambleSubmit}
                        className="px-6 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-40"
                      >
                        Check Spelling
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {currentQuestion.format === 'sentence_completion' && (
              <div className="space-y-6 text-center">
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <p className="text-sm font-medium text-slate-600">
                    Líon isteach an bhearna · Complete the Irish sentence
                  </p>
                  {currentQuestion.grammar && (
                    <button
                      type="button"
                      onClick={() => setShowGrammarNote((v) => !v)}
                      className="text-xs font-semibold text-sky-800 border border-sky-200 bg-sky-50 hover:bg-sky-100 rounded-md px-2.5 py-1 transition-colors"
                    >
                      {showGrammarNote ? 'Hide Nóta Gramadaí' : 'Nóta Gramadaí (Séimhiú / Urú)'}
                    </button>
                  )}
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-3">
                  <p className="font-display text-2xl font-semibold text-slate-900 leading-snug">
                    {currentQuestion.blankedSentence || currentQuestion.word.exampleSentence}
                  </p>
                  <p className="text-sm text-slate-600">
                    {currentQuestion.word.exampleTranslation}
                  </p>
                  {showHint && (
                    <p className="text-xs text-emerald-800 font-medium">
                      Target meaning: {currentQuestion.word.englishTranslation}
                    </p>
                  )}
                  {showGrammarNote && currentQuestion.grammar && (
                    <div className="mt-3 pt-3 border-t border-slate-200 text-left text-xs text-slate-700 bg-white rounded-lg p-3.5 border">
                      <p className="font-semibold text-sky-900">
                        {currentQuestion.grammar.mutationLabel}
                      </p>
                      <p className="mt-1 text-slate-600 leading-relaxed">
                        {currentQuestion.grammar.mutationType === 'base'
                          ? 'Look at the context: this word appears in its dictionary base form here.'
                          : `Watch the initial letter in context — this blank uses ${currentQuestion.grammar.mutationLabel.toLowerCase()}. Select the matching base lemma below.`}
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = selectedOption === opt;
                    const isAnswer =
                      opt.toLowerCase() === currentQuestion.word.irishWord.toLowerCase();
                    let style =
                      'border-slate-200 bg-white text-slate-900 hover:border-emerald-600 hover:bg-emerald-50/40';
                    if (feedback) {
                      if (isAnswer) {
                        style = 'border-emerald-600 bg-emerald-50 text-emerald-900';
                      } else if (isPicked && !isAnswer) {
                        style = 'border-red-400 bg-red-50 text-red-900';
                      } else {
                        style = 'border-slate-200 bg-slate-50 text-slate-400';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        disabled={Boolean(feedback)}
                        onClick={() => handleOptionSubmit(opt)}
                        className={`min-h-[54px] px-4 py-3 border rounded-xl text-base font-semibold transition-colors flex items-center justify-between gap-3 ${style}`}
                      >
                        <span className="font-mono-tabular text-xs text-slate-400 border border-slate-200 rounded px-1.5 py-0.5">
                          {idx + 1}
                        </span>
                        <span className="flex-1 text-center">{opt}</span>
                        <span className="w-5" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Answer Feedback Panel */}
            {feedback && (
              <div
                className={`mt-8 rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  feedback.isCorrect
                    ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                    : 'border-red-200 bg-red-50/80 text-red-950'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      feedback.isCorrect
                        ? 'bg-emerald-700 text-white'
                        : 'bg-red-700 text-white'
                    }`}
                  >
                    {feedback.isCorrect ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <X className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold">{feedback.message}</p>
                    {feedback.detail && (
                      <p className="text-xs opacity-90">{feedback.detail}</p>
                    )}
                    {feedback.grammarNote && (
                      <div className="mt-2 pt-2 border-t border-black/10 text-xs">
                        <span className="font-semibold">
                          Nóta Gramadaí · {feedback.grammarNote.mutationLabel}:{' '}
                        </span>
                        <span>{feedback.grammarNote.explanation}</span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={handleNextQuestion}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>
                    {questionIndex + 1 < questions.length ? 'Next Challenge (Enter)' : 'Finish Level'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Encountered Words Drawer during Play */}
      {journalOpen && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Words Encountered in This Adventure ({encounteredList.length})
            </h3>
            <button
              onClick={() => setJournalOpen(false)}
              className="p-2 text-slate-500 hover:text-slate-900"
              aria-label="Close journal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {encounteredList.length === 0 ? (
            <p className="text-sm text-slate-500">
              Complete your first challenge to add words to your adventure journal.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {encounteredList.map((entry) => (
                <div
                  key={entry.id}
                  className="border border-slate-200 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{entry.irishWord}</p>
                    <p className="text-xs text-slate-500">{entry.englishTranslation}</p>
                  </div>
                  <span className="font-mono-tabular text-xs text-slate-600">
                    {entry.correctCount}/{entry.seenCount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
