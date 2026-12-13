import data from '../content/japanese-passage-readings.json';
import type { GlossaryEntry, WordPart } from './words';

const passages = new Map(Object.entries(data.passages));
const entries: GlossaryEntry[] = data.forms.map(([word, reading, meaning, base, baseReading, form, glossType], index) => ({
  id: 'passage-reading-' + index,
  word,
  reading,
  meaning: base && glossType !== 'surface' ? `기본형 뜻 · ${meaning}` : meaning,
  note: base ? `${form} · 기본형은 ${base}（${baseReading}）예요.` : '',
}));

type WordLink = { start: number; end: number; entry: GlossaryEntry };

export function applyPassageReadings(text: string, parts: WordPart[]): WordPart[] {
  const positions = passages.get(text);
  if (!positions) return parts;

  const existing: WordLink[] = [];
  let cursor = 0;
  for (const { text, entry } of parts) {
    const end = cursor + text.length;
    if (entry) existing.push({ start: cursor, end, entry });
    cursor = end;
  }

  // Attach only readings checked against this passage, since the same spelling can sound different elsewhere.
  const verified = positions.map(([start, index]) => {
    const entry = entries[index];
    return { start, end: start + entry.word.length, entry };
  }).filter(link => !existing.some(current => current.start <= link.start && current.end >= link.end &&
    (current.start < link.start || current.end > link.end || current.entry.reading === link.entry.reading)));

  const links = existing.filter(current =>
    !verified.some(link => link.start < current.end && link.end > current.start));
  links.push(...verified);
  links.sort((a, b) => a.start - b.start);

  const result: WordPart[] = [];
  cursor = 0;
  for (const { start, end, entry } of links) {
    if (start > cursor) result.push({ text: text.slice(cursor, start) });
    result.push({ text: entry.word, entry });
    cursor = end;
  }
  if (cursor < text.length) result.push({ text: text.slice(cursor) });
  return result;
}
