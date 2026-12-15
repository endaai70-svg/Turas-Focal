export type MutationType = 'uru' | 'seimhiu' | 't_prothesis' | 'base';

export interface SentenceGrammarAnalysis {
  blankedSentence: string;
  surfaceWord: string;
  mutationType: MutationType;
  mutationLabel: string;
  explanation: string;
}

const URU_MAP: Record<string, { prefix: string; baseChar: string }> = {
  b: { prefix: 'm', baseChar: 'b' },
  c: { prefix: 'g', baseChar: 'c' },
  d: { prefix: 'n', baseChar: 'd' },
  f: { prefix: 'bh', baseChar: 'f' },
  g: { prefix: 'n', baseChar: 'g' },
  p: { prefix: 'b', baseChar: 'p' },
  t: { prefix: 'd', baseChar: 't' },
};

const SEIMHIU_CONSONANTS = new Set(['b', 'c', 'd', 'f', 'g', 'm', 'p', 's', 't']);

export function analyzeSentenceGrammar(
  sentence: string,
  lemma: string,
): SentenceGrammarAnalysis | null {
  if (!sentence.trim() || !lemma.trim()) return null;

  const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escaped = escapeRegex(lemma);
  const lemmaInitial = lemma.charAt(0);
  const lowerFirst = lemmaInitial.toLowerCase();
  const lenitedVariant =
    SEIMHIU_CONSONANTS.has(lowerFirst) && lemma.length > 1
      ? `${escapeRegex(lemmaInitial)}h${escapeRegex(lemma.slice(1))}`
      : null;

  const patternParts = [
    `(?:bhf|[bmcdpgtsnh]-?)?${escaped}`,
    ...(lenitedVariant ? [lenitedVariant] : []),
  ];

  const regex = new RegExp(
    `(^|\\s|[’'])(${patternParts.join('|')})(?=$|[\\s.,!?;:'"’])`,
    'i',
  );

  const match = sentence.match(regex);
  if (!match) return null;

  const surfaceWord = match[2];
  const blankedSentence = sentence.replace(regex, (_, prefix) => `${prefix}_____`);
  const lowerSurface = surfaceWord.toLowerCase();
  const lowerLemma = lemma.toLowerCase();

  // 1. t-prothesis (e.g., t-iasc from iasc)
  if (lowerSurface === `t-${lowerLemma}`) {
    return {
      blankedSentence,
      surfaceWord,
      mutationType: 't_prothesis',
      mutationLabel: 't-Prothesis (an t-)',
      explanation: `Masculine singular nouns starting with a vowel take "t-" after "an" (${lemma} → ${surfaceWord}).`,
    };
  }

  // 2. Urú / Eclipsis (e.g., mbord from bord, gcathaoir from cathaoir)
  const firstChar = lowerLemma.charAt(0);
  const uruRule = URU_MAP[firstChar];
  if (uruRule && lowerSurface === `${uruRule.prefix}${lowerLemma}`) {
    return {
      blankedSentence,
      surfaceWord,
      mutationType: 'uru',
      mutationLabel: 'Urú (Eclipsis)',
      explanation: `"${uruRule.prefix}-" eclipses initial "${firstChar}" (${lemma} → ${surfaceWord}), typically after prepositions with the article such as "ar an", "faoin", or "ag an".`,
    };
  }

  // 3. Séimhiú / Lenition (e.g., ghrian from grian, chrann from crann)
  if (
    SEIMHIU_CONSONANTS.has(firstChar) &&
    lowerSurface === `${firstChar}h${lowerLemma.slice(1)}`
  ) {
    return {
      blankedSentence,
      surfaceWord,
      mutationType: 'seimhiu',
      mutationLabel: 'Séimhiú (Lenition)',
      explanation: `An "h" softens the initial "${firstChar}" (${lemma} → ${surfaceWord}), triggered by prepositions like "sa", possessives ("mo", "do"), or feminine nouns after "an".`,
    };
  }

  // Fallback for prefix-matched lenition/eclipsis caught by regex
  if (lowerSurface !== lowerLemma) {
    return {
      blankedSentence,
      surfaceWord,
      mutationType: 'seimhiu',
      mutationLabel: 'Initial Mutation',
      explanation: `The dictionary lemma "${lemma}" appears as "${surfaceWord}" in this sentence context.`,
    };
  }

  // 4. Base lemma form
  const resistsSeimhiu =
    lowerLemma.startsWith('sc') ||
    lowerLemma.startsWith('sm') ||
    lowerLemma.startsWith('sp') ||
    lowerLemma.startsWith('st');

  return {
    blankedSentence,
    surfaceWord,
    mutationType: 'base',
    mutationLabel: 'Bunfhoirm (Base Lemma)',
    explanation: resistsSeimhiu
      ? `"${lemma}" stays unmutated because initial "${lowerLemma.slice(0, 2)}-" clusters resist séimhiú in Irish.`
      : `"${lemma}" appears in its dictionary base form here without séimhiú or urú.`,
  };
}
