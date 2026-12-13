import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import data from '../src/content/japanese-passage-readings.json';
import kanji from '../src/content/japanese-kanji.json';
import { getCharacterReadings } from '../src/lib/character-readings.ts';
import { applyPassageReadings } from '../src/lib/passage-readings.ts';
import { getWordEntries } from '../src/lib/word-data.ts';
import { getReadingGuide, getReadingKind } from '../src/lib/word-readings.ts';
import { createWordMatcher } from '../src/lib/words.ts';
import type { Book, Library, Page } from '../src/shared/schema.ts';

function readerTexts(page: Page): string[] {
  const texts = [page.title, page.goal];
  for (const block of page.blocks) {
    if (block.type !== 'question' && block.type !== 'reflection') {
      if (block.title) texts.push(block.title);
      if (block.text) texts.push(...block.text.split(/\n{2,}/u));
    }
    for (const example of block.examples ?? []) {
      texts.push(example.ja, example.note ?? '');
    }
    texts.push(...block.headers ?? [], ...(block.rows ?? []).flat());
    if (block.question) texts.push(block.question.prompt, block.question.explanation);
    if (block.reflection) texts.push(block.reflection.prompt, ...block.reflection.explanation.split(/\n{2,}/u));
  }
  return texts;
}

test('전권 본문·예문·표·해설의 읽기 위치와 원문을 검증한다', () => {
  const library: Library = JSON.parse(fs.readFileSync('public/content/library.json', 'utf8'));
  const meanings: Record<string, string> = kanji;
  const passages = new Map(Object.entries(data.passages));
  const visited = new Set<string>();
  const usedForms = new Set<number>();
  for (const summary of library.books.filter(book => book.subject === 'japanese')) {
    const book: Book = JSON.parse(fs.readFileSync('public/content/books/' + summary.id + '.json', 'utf8'));
    const split = createWordMatcher(getWordEntries(book.glossary));
    for (const page of book.pages) for (const text of new Set(readerTexts(page))) {
      for (const character of text.match(/\p{Script=Han}/gu) ?? []) {
        assert.ok(meanings[character], character);
        const { on, kun } = getCharacterReadings(character);
        assert.ok(character === '々' || on.length || kun.length, character);
      }
      const parts = applyPassageReadings(text, split(text));
      assert.equal(parts.map(part => part.text).join(''), text);
      for (const part of parts) {
        if (!/\p{Script=Han}/u.test(part.text)) continue;
        assert.ok(part.entry, book.id + '/' + page.id + ' ' + text);
        const guide = getReadingGuide(part.entry);
        assert.ok(guide, part.text + ' / ' + part.entry.reading);
        assert.ok(getReadingKind(part.entry), part.text);
        assert.equal(guide.parts.map(piece => piece.text).join(''), part.text);
        assert.equal(guide.parts.map(piece => piece.reading).join(''), part.entry.reading.split('／')[0]);
      }
      const positions = passages.get(text);
      if (!positions) continue;
      visited.add(text);
      const byPosition = new Map<number, (typeof parts)[number]>();
      let index = 0;
      for (const part of parts) {
        byPosition.set(index, part);
        index += part.text.length;
      }
      for (const [start, id] of positions) {
        usedForms.add(id);
        const [word, reading] = data.forms[id];
        assert.equal(text.slice(start, start + word.length), word);
        const actual = byPosition.get(start);
        assert.equal(actual?.entry?.word, word, page.id + ': ' + text);
        assert.equal(actual.entry.reading, reading, word);
      }
    }
  }
  assert.equal(visited.size, passages.size, '현행 교재에 없는 읽기 자료가 있습니다');
  assert.equal(usedForms.size, data.forms.length, '등록 위치가 없는 형태가 있습니다');
});

test('같은 표기의 읽기를 문장별로 구별하고 사전형을 별도로 안내한다', () => {
  const split = createWordMatcher(getWordEntries([]));
  const find = (text: string, word: string) => applyPassageReadings(text, split(text)).find(part => part.text === word)?.entry;
  assert.equal(find('窓が開いていることに気づきました。', '開いて')?.reading, 'あいて');
  assert.equal(find('本を開いて、名前を書きます。', '開いて')?.reading, 'ひらいて');
  assert.match(find('本を開いて、名前を書きます。', '開いて')?.note ?? '', /기본형은 開く（ひらく）/u);
  assert.equal(find('今日は雨です。', '今日')?.reading, 'きょう');
});

// Compare spoken kana, ignoring spacing, punctuation and non-spoken speaker labels.
function kana(text: string) {
  return text.normalize('NFKC').replace(/^[AB]:/u, '')
    .replaceAll('BTS', 'ビーティーエス').replaceAll('IT', 'アイティー')
    .replaceAll('123-456-7890', 'いちにさんよんごろくななはちきゅうゼロ')
    .replaceAll('165', 'ひゃくろくじゅうご').replaceAll('189', 'ひゃくはちじゅうきゅう')
    .replaceAll('4キロ', 'よんキロ').replaceAll('2つ', 'ふたつ')
    .replace(/[ァ-ヶ]/gu, c => String.fromCharCode(c.charCodeAt(0) - 96))
    .replace(/[\s、。!?・…「」,.:~〜]/gu, '');
}

test('전권 예문·읽기 열이 있는 표·접힌 모범 답안의 가나가 본문 단어 읽기와 일치한다', () => {
  const library: Library = JSON.parse(fs.readFileSync('public/content/library.json', 'utf8'));
  for (const summary of library.books.filter(book => book.subject === 'japanese')) {
    const book: Book = JSON.parse(fs.readFileSync('public/content/books/' + summary.id + '.json', 'utf8'));
    const split = createWordMatcher(getWordEntries(book.glossary));
    for (const page of book.pages) for (const block of page.blocks) {
      const checkReading = (ja: string, reading: string) => {
        const parts = applyPassageReadings(ja, split(ja));
        let readings = [''];
        for (const { entry, text } of parts) {
          const alternatives = entry && /[\p{Script=Han}\d]/u.test(text)
            ? entry.reading.split('／') : [text];
          readings = readings.flatMap(prefix => alternatives.map(suffix => prefix + suffix));
        }
        const expected = readings.map(kana);
        for (const variant of reading.split('／')) {
          assert.ok(expected.includes(kana(variant)),
            [book.id, page.id, ja, expected.join('／'), variant].join(' '));
        }
      };
      for (const [i, header] of (block.headers ?? []).entries()) {
        if (!i || !['읽기', '기본형 읽기', '보통체 읽기', '가나 읽기〔보충〕'].includes(header)) continue;
        for (const row of block.rows ?? []) {
          if (/\p{Script=Han}/u.test(row[i-1])) checkReading(row[i-1], row[i]);
        }
      }
      for (const example of block.examples ?? []) {
        checkReading(example.ja, example.reading);
        assert.doesNotMatch(example.ja, /(?:ます|です)です/u);
      }
    }
  }
});
