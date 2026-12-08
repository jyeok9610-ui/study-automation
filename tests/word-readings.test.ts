import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getWordEntries } from '../src/lib/word-data.ts';
import { getReadingGuide, getReadingKind, characterReadings } from '../src/lib/word-readings.ts';
import { getCharacterReadings } from '../src/lib/character-readings.ts';
import type { Book, Library } from '../src/shared/schema.ts';
const book=JSON.parse(fs.readFileSync('public/content/books/first-sentences.json','utf8'));
const entries=getWordEntries(book.glossary);
const entry=(word:string)=>entries.find(item=>item.word===word)!;

test('발행한 모든 일본어책에서 등록 단어의 표기와 문맥 읽기를 보존한다',()=>{
 const library:Library=JSON.parse(fs.readFileSync('public/content/library.json','utf8'));
 const books:Book[]=library.books.filter(book=>book.subject==='japanese').map(book=>JSON.parse(fs.readFileSync('public/content/books/'+book.id+'.json','utf8')));
 for(const book of books)for(const item of getWordEntries(book.glossary).filter(item=>/\p{Script=Han}/u.test(item.word))){
  const guide=getReadingGuide(item);assert.ok(guide,book.id+' / '+item.word);
  assert.equal(guide.parts.map(part=>part.text).join(''),item.word,item.word);
  const reading=guide.parts.map(part=>part.reading).join('');assert.ok(reading===item.reading||reading===item.reading.split('／')[0],item.word+': '+reading);
  for(const character of item.word.match(/\p{Script=Han}/gu)||[])assert.ok(guide.grouped||characterReadings(guide,character),item.word+': '+character);
  assert.ok(getReadingKind(item),book.id+' / '+item.word);
 }
});
test('같은 한자라도 단어의 소리를 쓰고 불규칙 표현은 묶어서 안내한다',()=>{
 assert.equal(characterReadings(getReadingGuide(entry('学生')),'生'),'せい');
 assert.equal(characterReadings(getReadingGuide(entry('誕生日')),'生'),'じょう');
 assert.equal(characterReadings(getReadingGuide(entry('誕生日')),'日'),'び');
 assert.equal(characterReadings(getReadingGuide(entry('1本')),'本'),'ぽん');
 assert.equal(characterReadings(getReadingGuide(entry('3本')),'本'),'ぼん');
 for(const word of ['1日','2日','20日','1人','2人','時計']){const guide=getReadingGuide(entry(word))!;assert.equal(guide.grouped,true);assert.equal(guide.parts.length,1);}
});

test('숙자훈과 개별 한자의 읽기, 반복 부호를 구별한다',()=>{
 const today=getReadingGuide(entry('今日'))!;
 assert.deepEqual(today.parts,[{text:'今日',reading:'きょう'}]);
 assert.ok(today.grouped);
 assert.equal(characterReadings(today,'今'),'');
 assert.ok(getCharacterReadings('今').kun.includes('いま'));
 assert.ok(getCharacterReadings('日').on.includes('にち'));
 assert.ok(getCharacterReadings('死').kun.includes('し.ぬ'));
 assert.deepEqual(getCharacterReadings('込').on,[]);
 assert.ok(getCharacterReadings('込').kun.includes('こ.む'));
 assert.deepEqual(getCharacterReadings('々'),{on:[],kun:[]});
});
