const words = (text: string) => [...text.matchAll(/[\p{L}\p{N}]+/gu)].map(match => ({
  word: match[0].normalize("NFKC").toLocaleLowerCase(), end: match.index + match[0].length,
}));

/** Suppress likely speaker echo, not short human acknowledgements or new answers. */
export function stripSpeechEcho(text: string, audiblePhrases: string[]): string {
  const input = words(text);
  if (input.length < 4) {
    const normalized = input.map(item => item.word).join(" ");
    if (input.length >= 2 && audiblePhrases.some(phrase => words(phrase).map(item => item.word).join(" ") === normalized)) return "";
    return text.trim();
  }
  const references = [...audiblePhrases, audiblePhrases.join(" ")].map(phrase => words(phrase).map(item => item.word));
  for (const reference of references.sort((a, b) => b.length - a.length)) {
    if (reference.length < 4) continue;
    if (reference.length < input.length && reference.every((word, index) => input[index].word === word)) {
      return text.slice(input[reference.length - 1].end).replace(/^[\s,.;:!?]+/, "").trim();
    }
    const normalized = input.map(item => item.word).join(" ");
    if (reference.join(" ").includes(normalized)) return "";
    const available = [...reference];
    let matches = 0;
    for (const item of input) { const index = available.indexOf(item.word); if (index >= 0) { matches++; available.splice(index, 1); } }
    if (matches / input.length >= 0.9 && input.length >= reference.length * 0.65) return "";
  }
  return text.trim();
}
