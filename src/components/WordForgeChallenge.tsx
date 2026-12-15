import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Delete,
  HelpCircle,
  RotateCcw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import type { CorpusLexiconEntry, VocabularyRecord } from '../types/vocabulary.ts';
import {
  generateWordForgeRack,
  stripFadasChar,
  validateRackWord,
  type BuiltWordResult,
  type LetterTile,
} from '../utils/wordBuilder.ts';
import { playFeedbackTone, speakIrishText } from '../utils/audio.ts';

interface WordForgeChallengeProps {
  pool: VocabularyRecord[];
  corpusLexicon: CorpusLexiconEntry[];
  anchorWord?: VocabularyRecord;
  targetPoints: number;
  muted: boolean;
  onWordBanked: (result: BuiltWordResult) => void;
  onCompleteChallenge: (summary: {
    roundScore: number;
    wordsBuilt: BuiltWordResult[];
    passedTarget: boolean;
  }) => void;
  finishButtonLabel?: string;
  allowSkipEarly?: boolean;
  rackKey?: string;
}

export const WordForgeChallenge: React.FC<WordForgeChallengeProps> = ({
  pool,
  corpusLexicon,
  anchorWord,
  targetPoints,
  muted,
  onWordBanked,
  onCompleteChallenge,
  finishButtonLabel = 'Bank Points & Continue',
  allowSkipEarly = false,
  rackKey,
}) => {
  const generated = useMemo(
    () => generateWordForgeRack(pool, corpusLexicon, anchorWord, 10),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pool, corpusLexicon, anchorWord?.id, rackKey],
  );

  const [tiles, setTiles] = useState<LetterTile[]>(generated.tiles);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bankedWords, setBankedWords] = useState<BuiltWordResult[]>([]);
  const [roundScore, setRoundScore] = useState(0);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [hintRevealed, setHintRevealed] = useState<string | null>(null);

  useEffect(() => {
    setTiles(generated.tiles);
    setSelectedIds([]);
    setBankedWords([]);
    setRoundScore(0);
    setStatusMessage(null);
    setHintRevealed(null);
  }, [generated]);

  const poolMap = useMemo(() => {
    const m = new Map<string, VocabularyRecord>();
    for (const r of pool) {
      m.set(r.irishWord.trim().toLowerCase(), r);
    }
    return m;
  }, [pool]);

  const corpusMap = useMemo(() => {
    const m = new Map<string, number | null>();
    for (const c of corpusLexicon) {
      m.set(c.irishWord.toLowerCase(), c.frequencyRank);
    }
    return m;
  }, [corpusLexicon]);

  const currentWord = useMemo(
    () =>
      selectedIds
        .map((id) => tiles.find((t) => t.id === id)?.letter || '')
        .join(''),
    [selectedIds, tiles],
  );

  const handlePickTile = useCallback(
    (tileId: number) => {
      if (selectedIds.includes(tileId)) return;
      setSelectedIds((prev) => [...prev, tileId]);
      setStatusMessage(null);
    },
    [selectedIds],
  );

  const handleBackspace = useCallback(() => {
    setSelectedIds((prev) => prev.slice(0, -1));
    setStatusMessage(null);
  }, []);

  const handleClear = useCallback(() => {
    setSelectedIds([]);
    setStatusMessage(null);
  }, []);

  const handleShuffle = useCallback(() => {
    setTiles((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  }, []);

  const handleSubmitWord = useCallback(() => {
    if (!currentWord) return;
    const already = bankedWords.map((b) => b.word);
    const check = validateRackWord(currentWord, tiles, already, poolMap, corpusMap);

    if (!check.ok) {
      playFeedbackTone('incorrect', muted);
      setStatusMessage({ type: 'error', text: check.error });
      return;
    }

    const res = check.result;
    playFeedbackTone('correct', muted);
    if (!muted) {
      speakIrishText(res.word);
    }
    setBankedWords((prev) => [res, ...prev]);
    setRoundScore((prev) => prev + res.points);
    setSelectedIds([]);
    onWordBanked(res);

    setStatusMessage({
      type: 'success',
      text: res.isApprovedClassWord
        ? `+${res.points} pts · "${res.word}" (${res.englishTranslation}) — Class Word +10!`
        : `+${res.points} pts · "${res.word}" (Irish Corpus #${res.corpusRank ?? '—'})`,
    });
  }, [bankedWords, corpusMap, currentWord, muted, onWordBanked, poolMap, tiles]);

  const handleRevealHint = () => {
    const foundSet = new Set(bankedWords.map((b) => b.word));
    const remaining = generated.approvedTargets.filter(
      (w) => !foundSet.has(w.irishWord.toLowerCase()),
    );
    if (remaining.length === 0) {
      setHintRevealed('All approved class words in this rack have been found!');
      return;
    }
    const target = remaining[0];
    setHintRevealed(
      `${target.irishWord.length}-letter class word meaning "${target.englishTranslation}" (starts with "${target.irishWord.charAt(0).toUpperCase()}")`,
    );
  };

  // Direct keyboard typing for fast 15-year-old gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmitWord();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        handleShuffle();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
        return;
      }

      if (e.key.length === 1 && /\p{L}/u.test(e.key)) {
        const keyLower = e.key.toLowerCase();
        // Match exact letter first, then fada-insensitive vowel if exact absent
        const exactTile = tiles.find(
          (t) => !selectedIds.includes(t.id) && t.letter.toLowerCase() === keyLower,
        );
        const fallbackTile =
          exactTile ??
          tiles.find(
            (t) =>
              !selectedIds.includes(t.id) &&
              stripFadasChar(t.letter) === stripFadasChar(keyLower),
          );
        if (fallbackTile) {
          e.preventDefault();
          handlePickTile(fallbackTile.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleClear, handlePickTile, handleShuffle, handleSubmitWord, selectedIds, tiles]);

  const targetMet = roundScore >= targetPoints;
  const pctToGoal = Math.min(100, Math.round((roundScore / Math.max(1, targetPoints)) * 100));

  return (
    <div className="space-y-6">
      {/* Header & Target Progress */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Cruthaigh Focail · Create Irish words from this 10-letter rack
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Click tiles or type on your keyboard · Class words earn{' '}
            <span className="font-semibold text-emerald-700">+10 bonus pts</span>
          </p>
        </div>

        <div className="text-right">
          <p className="font-mono-tabular text-sm font-semibold text-slate-900">
            <span className={targetMet ? 'text-emerald-700' : 'text-amber-700'}>
              {roundScore}
            </span>{' '}
            / {targetPoints} pts goal
          </p>
          <div className="w-44 h-2 bg-slate-200 rounded-full overflow-hidden mt-1 ml-auto">
            <div
              className={`h-full transition-all duration-200 ${
                targetMet ? 'bg-emerald-600' : 'bg-amber-500'
              }`}
              style={{ width: `${pctToGoal}%` }}
            />
          </div>
        </div>
      </div>

      {/* Word Staging Tray */}
      <div className="bg-slate-900 rounded-2xl p-5 sm:p-6 text-center space-y-4">
        <div className="min-h-[60px] flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700">
          {selectedIds.length === 0 ? (
            <span className="text-sm text-slate-400">
              Select letters below or start typing (Enter to submit · Space to shuffle)
            </span>
          ) : (
            selectedIds.map((id) => {
              const tile = tiles.find((t) => t.id === id);
              if (!tile) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setSelectedIds((prev) => prev.filter((item) => item !== id))
                  }
                  className="relative w-12 h-12 rounded-xl bg-emerald-400 text-slate-950 font-display text-xl font-bold flex items-center justify-center hover:bg-emerald-300 transition-transform active:scale-95"
                >
                  <span className="uppercase">{tile.letter}</span>
                  <span className="absolute bottom-0.5 right-1 font-mono-tabular text-[10px] font-semibold opacity-75">
                    {tile.points}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* 10-Tile Rack */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {tiles.map((tile) => {
            const isUsed = selectedIds.includes(tile.id);
            return (
              <button
                key={tile.id}
                type="button"
                disabled={isUsed}
                onClick={() => handlePickTile(tile.id)}
                className={`relative w-12 h-12 rounded-xl border font-display text-xl font-bold flex items-center justify-center transition-all ${
                  isUsed
                    ? 'border-slate-700 bg-slate-800/40 text-slate-600 cursor-default'
                    : 'border-slate-600 bg-slate-100 text-slate-900 hover:border-emerald-400 hover:-translate-y-0.5 shadow-sm'
                }`}
              >
                <span className="uppercase">{tile.letter}</span>
                <span className="absolute bottom-1 right-1.5 font-mono-tabular text-[10px] font-semibold text-slate-500">
                  {tile.points}
                </span>
              </button>
            );
          })}
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg hover:bg-slate-800 whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Shuffle</span>
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            disabled={selectedIds.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <Delete className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={selectedIds.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
          <button
            type="button"
            onClick={handleRevealHint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-700 text-amber-300 text-xs font-medium rounded-lg hover:bg-slate-800 whitespace-nowrap"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Clue</span>
          </button>
          <button
            type="button"
            onClick={handleSubmitWord}
            disabled={selectedIds.length < 2}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-emerald-500 text-slate-950 text-xs font-semibold rounded-lg hover:bg-emerald-400 disabled:opacity-40 whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Submit Word</span>
          </button>
        </div>

        {hintRevealed && (
          <p className="text-xs text-amber-300 font-medium">{hintRevealed}</p>
        )}
      </div>

      {/* Inline Status Feedback */}
      {statusMessage && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : statusMessage.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          <span>{statusMessage.text}</span>
          {statusMessage.type === 'success' && bankedWords[0] && (
            <button
              type="button"
              onClick={() => speakIrishText(bankedWords[0].word)}
              className="inline-flex items-center gap-1 text-emerald-800 hover:text-emerald-950 shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Hear</span>
            </button>
          )}
        </div>
      )}

      {/* Banked Words Ledger + Finish CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            Banked Words ({bankedWords.length}) ·{' '}
            <span className="text-slate-700">
              {generated.approvedTargets.length} class words &amp; {generated.possibleCorpusCount}{' '}
              corpus lemmas available in this rack
            </span>
          </p>
          {bankedWords.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {bankedWords.map((item) => (
                <div
                  key={item.word}
                  className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                    item.isApprovedClassWord
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <span className="font-semibold">{item.word}</span>
                  <span className="text-slate-500">
                    {item.englishTranslation || `Rank #${item.corpusRank ?? '—'}`}
                  </span>
                  <span className="font-mono-tabular font-semibold text-emerald-700">
                    +{item.points}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={!targetMet && !(allowSkipEarly && bankedWords.length >= 1)}
          onClick={() =>
            onCompleteChallenge({
              roundScore,
              wordsBuilt: bankedWords,
              passedTarget: targetMet,
            })
          }
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
            targetMet
              ? 'bg-emerald-700 text-white hover:bg-emerald-800'
              : allowSkipEarly && bankedWords.length >= 1
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
          }`}
        >
          {targetMet ? <Check className="w-4 h-4" /> : null}
          <span>
            {targetMet
              ? `${finishButtonLabel} (+${roundScore} pts)`
              : allowSkipEarly && bankedWords.length >= 1
                ? `Bank ${roundScore} pts & Next`
                : `Need ${targetPoints - roundScore} more pts`}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
