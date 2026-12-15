export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced' | 'unassigned';

export type WordType =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'preposition'
  | 'pronoun'
  | 'conjunction'
  | 'other'
  | 'unverified';

export type VerificationStatus =
  | 'verified'
  | 'ai_unverified'
  | 'requires_verification'
  | 'excluded';

export interface VocabularyRecord {
  id: string;
  // Original 4 fields from michmech/irish-word-frequency (preserved verbatim)
  frequencyRank: number | null;
  irishWord: string;
  corpusFrequency: number | null;
  averageWindowSize: number | null;

  // Separate educational enrichment fields
  englishTranslation: string;
  topic: string;
  difficultyLevel: DifficultyLevel;
  firstYearSuitable: boolean | null;
  wordType: WordType;
  acceptedAlternatives: string[];
  exampleSentence: string;
  exampleTranslation: string;
  verificationStatus: VerificationStatus;
  teacherApproved: boolean;
  alreadyTaught: boolean;
  source: string;
  isCustom: boolean;
  visualKey?: string;
  updatedAt: string;
}

export interface TeacherSettings {
  topics: string[];
  selectedTopics: string[];
  overrideTopicRestriction: boolean;
  overrideWordIds: string[];
  corpusImportedAt: string | null;
  corpusSource: 'github' | 'manual_upload' | 'pending';
  corpusTotalRecords: number;
}

export interface VocabularyStats {
  totalRecords: number;
  corpusRecords: number;
  customRecords: number;
  verifiedCount: number;
  approvedCount: number;
  aiUnverifiedCount: number;
  requiresVerificationCount: number;
  excludedCount: number;
  alreadyTaughtCount: number;
  firstYearSuitableCount: number;
  activeGamePoolCount: number;
}

export interface VocabularyQueryResponse {
  items: VocabularyRecord[];
  total: number;
  page: number;
  pageSize: number;
  stats: VocabularyStats;
  settings: TeacherSettings;
}

export interface GamePoolResponse {
  words: VocabularyRecord[];
  settings: TeacherSettings;
  stats: VocabularyStats;
}

export interface CorpusLexiconEntry {
  irishWord: string;
  frequencyRank: number | null;
}

export type ChallengeFormat =
  | 'picture_id'
  | 'irish_to_english'
  | 'english_to_irish'
  | 'missing_letters'
  | 'word_scramble'
  | 'sentence_completion'
  | 'word_builder';

