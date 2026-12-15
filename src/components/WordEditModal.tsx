import React, { useState } from 'react';
import { X } from 'lucide-react';
import type {
  DifficultyLevel,
  VerificationStatus,
  VocabularyRecord,
  WordType,
} from '../types/vocabulary.ts';

interface WordEditModalProps {
  mode: 'edit' | 'create';
  record?: VocabularyRecord;
  topics: string[];
  onClose: () => void;
  onSave: (payload: Partial<VocabularyRecord>, isCreate: boolean) => Promise<void>;
}

export const WordEditModal: React.FC<WordEditModalProps> = ({
  mode,
  record,
  topics,
  onClose,
  onSave,
}) => {
  const [irishWord, setIrishWord] = useState(record?.irishWord || '');
  const [englishTranslation, setEnglishTranslation] = useState(
    record?.englishTranslation || '',
  );
  const [topic, setTopic] = useState(record?.topic || topics[0] || '');
  const [customTopic, setCustomTopic] = useState('');
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>(
    record?.difficultyLevel || 'beginner',
  );
  const [firstYearSuitable, setFirstYearSuitable] = useState<'yes' | 'no' | 'unassessed'>(
    record?.firstYearSuitable === true
      ? 'yes'
      : record?.firstYearSuitable === false
        ? 'no'
        : 'unassessed',
  );
  const [wordType, setWordType] = useState<WordType>(record?.wordType || 'noun');
  const [alternativesText, setAlternativesText] = useState(
    (record?.acceptedAlternatives || []).join(', '),
  );
  const [exampleSentence, setExampleSentence] = useState(record?.exampleSentence || '');
  const [exampleTranslation, setExampleTranslation] = useState(
    record?.exampleTranslation || '',
  );
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    record?.verificationStatus || (mode === 'create' ? 'verified' : 'requires_verification'),
  );
  const [teacherApproved, setTeacherApproved] = useState<boolean>(
    record?.teacherApproved ?? (mode === 'create'),
  );
  const [alreadyTaught, setAlreadyTaught] = useState<boolean>(
    record?.alreadyTaught ?? false,
  );
  const [source, setSource] = useState(
    record?.source ||
      (mode === 'create' ? 'Teacher Manual Entry' : 'Teacher Verified Enrichment'),
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    const resolvedTopic = customTopic.trim() || topic;
    if (!irishWord.trim()) {
      setErr('Irish word is required.');
      return;
    }
    if (verificationStatus === 'verified' && !englishTranslation.trim()) {
      setErr('An English translation is required before marking a word as Verified.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          irishWord: irishWord.trim(),
          englishTranslation: englishTranslation.trim(),
          topic: resolvedTopic,
          difficultyLevel,
          firstYearSuitable:
            firstYearSuitable === 'yes'
              ? true
              : firstYearSuitable === 'no'
                ? false
                : null,
          wordType,
          acceptedAlternatives: alternativesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          exampleSentence: exampleSentence.trim(),
          exampleTranslation: exampleTranslation.trim(),
          verificationStatus,
          teacherApproved: verificationStatus === 'verified' ? teacherApproved : false,
          alreadyTaught,
          source: source.trim() || 'Teacher Entry',
        },
        mode === 'create',
      );
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Failed to save vocabulary entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <div>
            <h2 id="word-modal-title" className="font-display text-xl font-semibold text-slate-900">
              {mode === 'create'
                ? 'Add Vocabulary Word'
                : `Edit Enrichment: ${record?.irishWord}`}
            </h2>
            {mode === 'edit' && record && !record.isCustom && (
              <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                Corpus Rank #{record.frequencyRank} · Freq{' '}
                {record.corpusFrequency?.toLocaleString()} · Window{' '}
                {record.averageWindowSize?.toLocaleString()}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
            aria-label="Close editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {err && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800">
              {err}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Irish Word (Lemma)
              </label>
              <input
                type="text"
                value={irishWord}
                onChange={(e) => setIrishWord(e.target.value)}
                disabled={mode === 'edit' && !record?.isCustom}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm disabled:bg-slate-100 disabled:text-slate-600"
                placeholder="e.g. madra"
              />
              {mode === 'edit' && !record?.isCustom && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Original corpus lemma preserved verbatim.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                English Translation
              </label>
              <input
                type="text"
                value={englishTranslation}
                onChange={(e) => setEnglishTranslation(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                placeholder="e.g. dog"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Topic / Category
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">Unassigned</option>
                {topics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Or Create New Topic
              </label>
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                placeholder="Optional new topic name"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Word Type
              </label>
              <select
                value={wordType}
                onChange={(e) => setWordType(e.target.value as WordType)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="unverified">Unverified</option>
                <option value="noun">Noun</option>
                <option value="verb">Verb</option>
                <option value="adjective">Adjective</option>
                <option value="adverb">Adverb</option>
                <option value="preposition">Preposition</option>
                <option value="pronoun">Pronoun</option>
                <option value="conjunction">Conjunction</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Difficulty Level
              </label>
              <select
                value={difficultyLevel}
                onChange={(e) => setDifficultyLevel(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="unassigned">Unassigned</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                First-Year Suitability
              </label>
              <select
                value={firstYearSuitable}
                onChange={(e) =>
                  setFirstYearSuitable(e.target.value as 'yes' | 'no' | 'unassessed')
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="unassessed">Unassessed</option>
                <option value="yes">Yes — Suitable</option>
                <option value="no">No — Too Complex</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Accepted Alternative Answers (comma-separated)
            </label>
            <input
              type="text"
              value={alternativesText}
              onChange={(e) => setAlternativesText(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              placeholder="e.g. a dog, hound"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Example Sentence (Irish)
              </label>
              <input
                type="text"
                value={exampleSentence}
                onChange={(e) => setExampleSentence(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                placeholder="e.g. Tá madra beag agam."
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Translation of Example Sentence
              </label>
              <input
                type="text"
                value={exampleTranslation}
                onChange={(e) => setExampleTranslation(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                placeholder="e.g. I have a small dog."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Verification Status
              </label>
              <select
                value={verificationStatus}
                onChange={(e) => {
                  const next = e.target.value as VerificationStatus;
                  setVerificationStatus(next);
                  if (next === 'verified') {
                    setTeacherApproved(true);
                  } else {
                    setTeacherApproved(false);
                  }
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="verified">Verified</option>
                <option value="ai_unverified">AI Suggestion (Unverified)</option>
                <option value="requires_verification">Requires Verification</option>
                <option value="excluded">Excluded</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Source of Translation / Verification
              </label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                placeholder="e.g. Teacher Verified / Teanglann"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={teacherApproved && verificationStatus === 'verified'}
                disabled={verificationStatus !== 'verified'}
                onChange={(e) => setTeacherApproved(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>Approve for student gameplay</span>
            </label>

            <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={alreadyTaught}
                onChange={(e) => setAlreadyTaught(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>Mark as already taught in class</span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : mode === 'create' ? 'Add Word' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
