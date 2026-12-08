import fs from 'node:fs';
import path from 'node:path';
import { LibrarySchema,validateBook } from '../src/shared/schema.ts';
import { validateLibraryLinks } from '../src/lib/search.ts';
import kanjiMeanings from '../src/content/japanese-kanji.json';
import { getCharacterReadings, kanjiRepeatMark } from '../src/lib/character-readings.ts';
const folder=path.resolve('public/content');const library=LibrarySchema.parse(JSON.parse(fs.readFileSync(path.join(folder,'library.json'),'utf8')));
const books=library.books.map(summary=>{const book=validateBook(JSON.parse(fs.readFileSync(path.join(folder,'books',summary.id+'.json'),'utf8')));if(summary.pageCount!==book.pages.length||summary.version!==book.version)throw new Error('manifest 판본 불일치: '+book.id);return book;});
validateLibraryLinks(library,books);
for (const subject of library.subjects) for (const material of subject.materials ?? []) {
  if (!fs.existsSync(path.resolve('public',material.path))) {
    throw new Error('공개 학습 자료가 없습니다. ' + subject.id + ' / ' + material.path);
  }
}
const meanings:Record<string,string>=kanjiMeanings;
for(const character of Object.keys(meanings)){
 if(character===kanjiRepeatMark)continue;
 const {on,kun}=getCharacterReadings(character);
 if(!on.length&&!kun.length)throw new Error('한자 읽기 누락: '+character);
 if([...on,...kun].some(reading=>!/^[-\p{Script=Hiragana}\p{Script=Katakana}ー.]+$/u.test(reading)))throw new Error('한자 읽기 표기 오류: '+character);
}
const missingKanji:string[]=[];
for(const book of books.filter(book=>book.subject==='japanese'))for(const page of book.pages){
 const characters=new Set(JSON.stringify(page).match(/\p{Script=Han}/gu));
 const missing=[...characters].filter(character=>!meanings[character]?.trim()||/풀이\s*준비\s*중/u.test(meanings[character]));
 if(missing.length)missingKanji.push(book.id+'/'+page.id+': '+missing.join(' '));
}
if(missingKanji.length)throw new Error('본문 한자 풀이 누락\n'+missingKanji.join('\n'));
for(const book of books)for(const page of book.pages)for(const block of page.blocks){
 if(block.headers&&block.rows?.some(row=>row.length!==block.headers!.length))throw new Error('표 열 불일치: '+block.id);
 if(block.question?.wrongExplanations&&block.question.wrongExplanations.length!==block.question.options.length)throw new Error('선택지 해설 수 불일치: '+block.id);
}
console.log('콘텐츠·판본·본문 한자·표·문항·노선·개념 연결 검증: '+books.length+'권 통과');

