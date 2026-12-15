import type { CorpusLexiconEntry, VocabularyRecord } from '../types/vocabulary.ts';

export interface LetterTile {
  id: number;
  letter: string;
  points: number;
}

export interface BuiltWordResult {
  word: string;
  points: number;
  tilePoints: number;
  lengthBonus: number;
  classBonus: number;
  isApprovedClassWord: boolean;
  englishTranslation?: string;
  topic?: string;
  corpusRank: number | null;
}

export interface GeneratedWordRack {
  tiles: LetterTile[];
  approvedTargets: VocabularyRecord[];
  possibleCorpusCount: number;
  maxPossiblePoints: number;
}

const LETTER_POINTS: Record<string, number> = {
  a: 1,
  e: 1,
  i: 1,
  o: 1,
  n: 1,
  r: 1,
  s: 1,
  t: 1,
  l: 1,
  c: 2,
  d: 2,
  g: 2,
  m: 2,
  u: 2,
  b: 3,
  h: 3,
  p: 3,
  f: 4,
  á: 4,
  é: 4,
  í: 4,
  ó: 4,
  ú: 4,
};

const FILLER_LETTERS = ['a', 'e', 'i', 'o', 'n', 'r', 's', 't', 'l', 'c', 'm', 'b'];

export function getLetterPoints(char: string): number {
  return LETTER_POINTS[char.toLowerCase()] ?? 5;
}

export function stripFadasChar(char: string): string {
  return char.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function countChars(chars: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const ch of chars) {
    const lower = ch.toLowerCase();
    map.set(lower, (map.get(lower) ?? 0) + 1);
  }
  return map;
}

export function canFormFromRack(word: string, rackCounts: Map<string, number>): boolean {
  const needed = new Map<string, number>();
  for (const ch of Array.from(word.toLowerCase())) {
    const next = (needed.get(ch) ?? 0) + 1;
    if (next > (rackCounts.get(ch) ?? 0)) {
      return false;
    }
    needed.set(ch, next);
  }
  return true;
}

export function scoreWordValue(
  word: string,
  isApprovedClassWord: boolean,
): { points: number; tilePoints: number; lengthBonus: number; classBonus: number } {
  const chars = Array.from(word.toLowerCase());
  const tilePoints = chars.reduce((sum, ch) => sum + getLetterPoints(ch), 0);
  const lengthBonus =
    chars.length >= 5 ? (chars.length - 3) * 4 : chars.length >= 3 ? (chars.length - 2) * 3 : 2;
  const classBonus = isApprovedClassWord ? 10 : 0;
  return {
    points: tilePoints + lengthBonus + classBonus,
    tilePoints,
    lengthBonus,
    classBonus,
  };
}

export function generateWordForgeRack(
  pool: VocabularyRecord[],
  corpusLexicon: CorpusLexiconEntry[],
  anchorWord?: VocabularyRecord,
  rackSize = 10,
): GeneratedWordRack {
  const singleWords = pool.filter((w) => /^\p{L}{2,10}$/u.test(w.irishWord.trim()));
  const fallbackWords = singleWords.length > 0 ? singleWords : pool;

  if (fallbackWords.length === 0) {
    const baseLetters = ['m', 'a', 'd', 'r', 'a', 'c', 't', 's', 'o', 'l'];
    return {
      tiles: baseLetters.map((letter, idx) => ({
        id: idx,
        letter,
        points: getLetterPoints(letter),
      })),
      approvedTargets: [],
      possibleCorpusCount: 0,
      maxPossiblePoints: 40,
    };
  }

  let bestCandidate: GeneratedWordRack | null = null;
  let bestScore = -1;

  for (let attempt = 0; attempt < 18; attempt++) {
    const primary =
      attempt === 0 && anchorWord && /^\p{L}{2,9}$/u.test(anchorWord.irishWord.trim())
        ? anchorWord
        : fallbackWords[Math.floor(Math.random() * fallbackWords.length)];

    const bag = Array.from(primary.irishWord.trim().toLowerCase());
    const others = shuffle(fallbackWords.filter((w) => w.id !== primary.id));

    for (const candidate of others) {
      if (bag.length >= rackSize) break;
      const candidateChars = Array.from(candidate.irishWord.trim().toLowerCase());
      const missingChars: string[] = [];
      const tempCounts = countChars(bag);

      for (const ch of candidateChars) {
        const have = tempCounts.get(ch) ?? 0;
        if (have > 0) {
          tempCounts.set(ch, have - 1);
        } else {
          missingChars.push(ch);
        }
      }

      if (bag.length + missingChars.length <= rackSize) {
        bag.push(...missingChars);
      }
    }

    while (bag.length < rackSize) {
      bag.push(FILLER_LETTERS[Math.floor(Math.random() * FILLER_LETTERS.length)]);
    }

    const finalBag = bag.slice(0, rackSize);
    const rackCounts = countChars(finalBag);

    const approvedTargets = fallbackWords.filter((w) =>
      canFormFromRack(w.irishWord.trim(), rackCounts),
    );
    const corpusMatches = corpusLexicon.filter((c) => canFormFromRack(c.irishWord, rackCounts));

    const approvedIdWords = new Set(approvedTargets.map((w) => w.irishWord.toLowerCase()));
    const approvedPoints = approvedTargets.reduce(
      (sum, w) => sum + scoreWordValue(w.irishWord, true).points,
      0,
    );
    const extraCorpusPoints = corpusMatches
      .filter((c) => !approvedIdWords.has(c.irishWord.toLowerCase()))
      .slice(0, 12)
      .reduce((sum, c) => sum + scoreWordValue(c.irishWord, false).points, 0);

    const qualityScore = approvedTargets.length * 25 + Math.min(corpusMatches.length, 25) * 3;
    if (qualityScore > bestScore) {
      bestScore = qualityScore;
      bestCandidate = {
        tiles: shuffle(finalBag).map((letter, idx) => ({
          id: idx,
          letter,
          points: getLetterPoints(letter),
        })),
        approvedTargets: approvedTargets.sort((a, b) => b.irishWord.length - a.irishWord.length),
        possibleCorpusCount: corpusMatches.length,
        maxPossiblePoints: approvedPoints + extraCorpusPoints,
      };
    }
  }

  return bestCandidate!;
}

export function validateRackWord(
  wordInput: string,
  tiles: LetterTile[],
  alreadyFound: string[],
  poolMap: Map<string, VocabularyRecord>,
  corpusMap: Map<string, number | null>,
):
  | { ok: true; result: BuiltWordResult }
  | { ok: false; error: string } {
  const word = wordInput.trim().toLowerCase();
  if (Array.from(word).length < 2) {
    return { ok: false, error: 'Words must be at least 2 letters long.' };
  }
  if (alreadyFound.includes(word)) {
    return { ok: false, error: `"${word}" has already been banked in this round.` };
  }

  const rackCounts = countChars(tiles.map((t) => t.letter));
  if (!canFormFromRack(word, rackCounts)) {
    return { ok: false, error: `"${word}" uses letters not available in this rack.` };
  }

  const approvedMatch = poolMap.get(word);
  if (approvedMatch) {
    const scored = scoreWordValue(word, true);
    return {
      ok: true,
      result: {
        word,
        ...scored,
        isApprovedClassWord: true,
        englishTranslation: approvedMatch.englishTranslation,
        topic: approvedMatch.topic,
        corpusRank: approvedMatch.frequencyRank,
      },
    };
  }

  if (corpusMap.has(word)) {
    const scored = scoreWordValue(word, false);
    return {
      ok: true,
      result: {
        word,
        ...scored,
        isApprovedClassWord: false,
        corpusRank: corpusMap.get(word) ?? null,
      },
    };
  }

  return {
    ok: false,
    error: `"${word}" is not in the approved class list or Irish corpus lexicon.`,
  };
}
