// Fish Audio's zh-CN language option controls normalization, not which reading a
// polyphonic Han character uses. Its Chinese phoneme control accepts one lowercase
// tone-number pinyin syllable per character. Build that control text only from the
// exact reading already attached to the record; ambiguous or incomplete alignments
// fail closed to Fish's ordinary text instead of inventing a pronunciation.

const TONE_MARKS: Record<string, [base: string, tone: string]> = {
  ā: ['a', '1'], á: ['a', '2'], ǎ: ['a', '3'], à: ['a', '4'],
  ē: ['e', '1'], é: ['e', '2'], ě: ['e', '3'], è: ['e', '4'],
  ī: ['i', '1'], í: ['i', '2'], ǐ: ['i', '3'], ì: ['i', '4'],
  ō: ['o', '1'], ó: ['o', '2'], ǒ: ['o', '3'], ò: ['o', '4'],
  ū: ['u', '1'], ú: ['u', '2'], ǔ: ['u', '3'], ù: ['u', '4'],
  ǖ: ['ü', '1'], ǘ: ['ü', '2'], ǚ: ['ü', '3'], ǜ: ['ü', '4'],
  ǹ: ['n', '4'],
};

const isVowel = (character: string) => 'aeiouü'.includes(character);

/** Split tone-marked/numbered pinyin without guessing boundaries between wholly
 * unmarked syllables. A following marked syllable or an explicit separator/number
 * supplies the boundary; neutral final syllables retain the recorded tone 5. */
export function fishPinyinSyllables(reading: string): string[] | null {
  if (!reading.trim() || reading.includes('/')) return null;
  const syllables: string[] = [];
  let syllable = '';
  let tone = '';
  let coda = '';
  const flush = (): boolean => {
    if (!syllable) return true;
    if (!/^[a-zü]+$/.test(syllable)) return false;
    syllables.push(`${syllable}${tone || '5'}`);
    syllable = '';
    tone = '';
    coda = '';
    return true;
  };
  for (const raw of reading.normalize('NFC').toLowerCase()) {
    const character = raw === 'v' ? 'ü' : raw;
    if (/[\s'’\-·]/.test(character) || /\p{P}/u.test(character)) {
      if (!flush()) return null;
      continue;
    }
    if (/^[1-5]$/.test(character)) {
      if (!syllable || tone) return null;
      tone = character;
      if (!flush()) return null;
      continue;
    }
    const marked = TONE_MARKS[character];
    if (marked) {
      if (tone && !flush()) return null;
      syllable += marked[0];
      tone = marked[1];
      continue;
    }
    if (!/^[a-zü]$/.test(character)) return null;
    if (tone) {
      if (syllable === 'n' && !coda && character === 'g') {
        syllable += character;
        coda = 'ng';
        continue;
      }
      if (isVowel(character)) {
        syllable += character;
        continue;
      }
      if (!coda && (character === 'n' || character === 'r')) {
        syllable += character;
        coda = character;
        continue;
      }
      if (coda === 'n' && character === 'g') {
        syllable += character;
        coda = 'ng';
        continue;
      }
      if (!flush()) return null;
    }
    syllable += character;
  }
  return flush() && syllables.length ? syllables : null;
}

/** Replace every Han syllable with its recorded Fish phoneme tag, retaining the
 * original punctuation and spacing. Erhua and other non-one-to-one forms return
 * null because assigning their sounds by shape would be unsupported inference. */
export function fishPronunciationText(text: string, reading: string | null | undefined): string | null {
  if (!reading) return null;
  const syllables = fishPinyinSyllables(reading);
  if (!syllables) return null;
  // A written 儿 after another syllable may be a non-syllabic erhua ending, not r5.
  if (text.includes('儿') && syllables.includes('r5')) return null;
  let index = 0;
  let output = '';
  for (const character of text) {
    if (!/\p{Script=Han}/u.test(character)) {
      output += character;
      continue;
    }
    const syllable = syllables[index++];
    if (!syllable) return null;
    output += `<|phoneme_start|>${syllable}<|phoneme_end|>`;
  }
  return index === syllables.length && index > 0 ? output : null;
}
