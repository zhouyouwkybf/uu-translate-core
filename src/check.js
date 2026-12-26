const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' });
const emojiPattern = /\p{Extended_Pictographic}|\p{Emoji_Presentation}|[#*0-9]\uFE0F?\u20E3/u;
const linkPattern = /https?:\/\/[^\s<>"\x60，。！？；：、…“”‘’「」『』（）【】《》]+/giu;
const numberPattern = /\p{Nd}+(?:[.,'’\u066B\u066C\u00A0\u2009\u202F]\p{Nd}+)*/gu;
const opening = { ')': '(', ']': '[', '}': '{' };

// Keep balanced delimiters in paths and IPv6 hosts, but drop surrounding prose.
function trimLink(token) {
  const excess = {};
  let end = token.length;
  while (end > 0) {
    const last = token[end - 1];
    if (opening[last]) {
      excess[last] ??= token.split(last).length - token.split(opening[last]).length;
      if (excess[last] <= 0) break;
      excess[last]--;
    } else if (!/[.,;:!?']/u.test(last)) {
      break;
    }
    end--;
  }
  return token.slice(0, end);
}

function inventory(text) {
  const links = [];
  const prose = text.replace(linkPattern, token => {
    const link = trimLink(token);
    if (/^https?:\/\/$/i.test(link)) return token;
    links.push(link);
    return ' ';
  });

  const emoji = [];
  let numberText = prose;
  if (emojiPattern.test(prose)) {
    numberText = '';
    for (const { segment } of graphemes.segment(prose)) {
      if (emojiPattern.test(segment)) {
        emoji.push(segment.replaceAll('\uFE0F', ''));
        numberText += ' ';
      } else {
        numberText += segment;
      }
    }
  }

  return {
    numbers: numberText.match(numberPattern) ?? [],
    links,
    emoji,
    lineBreaks: text.match(/\r\n?|[\n\u2028\u2029]/gu)?.length ?? 0,
  };
}

function sameTokens(a, b) {
  if (a.length !== b.length) return false;
  a.sort();
  b.sort();
  return a.every((token, index) => token === b[index]);
}

/** Return advisory warnings without altering either string or rejecting a translation. */
export function checkTranslation(source, translation) {
  if (typeof source !== 'string' || typeof translation !== 'string') {
    throw new TypeError('source and translation must be strings');
  }

  const before = inventory(source);
  const after = inventory(translation);
  const warnings = [];
  if (!translation.trim()) warnings.push('empty');
  for (const key of ['numbers', 'links', 'emoji']) {
    if (!sameTokens(before[key], after[key])) warnings.push(key);
  }
  if (before.lineBreaks !== after.lineBreaks) warnings.push('line-breaks');
  return warnings;
}
