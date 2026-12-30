// Each ordered three-digit code has the same chance; cards are replaced each round.
const CODES = [];
for (let a = 1; a <= 4; a++) {
  for (let b = 1; b <= 4; b++) {
    for (let c = 1; c <= 4; c++) {
      if (a !== b && b !== c && a !== c) CODES.push([a, b, c]);
    }
  }
}

export function drawCode(random = Math.random) {
  return CODES[Math.floor(random() * CODES.length)].slice();
}

export function parseWordLibrary(text) {
  return [...new Set(String(text || '').split(/[\n\r,，、;；]+/).map(word => word.trim()).filter(Boolean))];
}

export function drawWords(pool, excluded = [], random = Math.random) {
  const remaining = [...new Set(pool)].filter(word => !excluded.includes(word));
  if (remaining.length < 4) throw new Error('可用词语不足四个');
  const result = [];
  for (let i = 0; i < 4; i++) {
    result.push(remaining.splice(Math.floor(random() * remaining.length), 1)[0]);
  }
  return result;
}

export function validWords(words, count) {
  return Array.isArray(words) && (count ? words.length === count : words.length >= 8)
    && words.length <= 1000 && new Set(words).size === words.length
    && words.every(word => typeof word === 'string' && word.trim() === word && word.length > 0 && word.length <= 24);
}

export function isValidCode(code) {
  return Array.isArray(code) && code.length === 3 && new Set(code).size === 3
    && code.every(n => Number.isInteger(n) && n >= 1 && n <= 4);
}
export function parseRecordedCode(text) {
  const digits = String(text || '').replace(/[\s,，-]/g, '');
  if (!/^[1-4]{3}$/.test(digits)) return null;
  const code = digits.split('').map(Number);
  return isValidCode(code) ? code : null;
}
export function restoreTeam(value) {
  const validCode = isValidCode(value?.code);
  return {
    code: validCode ? value.code.slice() : null,
    round: validCode && Number.isSafeInteger(value.round) && value.round > 0 ? value.round : (validCode ? 1 : 0),
    words: validWords(value?.words, 4) ? value.words.slice() : [],
    wordSource: typeof value?.wordSource === 'string' ? value.wordSource.slice(0, 60) : '',
    notes: Array.from({ length: 4 }, (_, i) => typeof value?.notes?.[i] === 'string' ? value.notes[i].slice(0, 1000) : ''),
    history: Array.isArray(value?.history) ? value.history.filter(item => item && Number.isSafeInteger(item.round) && item.round > 0 && isValidCode(item.code)).map(item => ({round:item.round, code:item.code.slice()})) : [],
  };
}
