import wordReadings from '../content/japanese-word-readings.json';
import readingKinds from '../content/japanese-reading-kinds.json';
import type { GlossaryEntry } from './words';
export type ReadingPart={text:string;reading:string};
export type ReadingGuide={parts:ReadingPart[];grouped?:boolean;note?:string};
const authored:Record<string,string[][]>=wordReadings;
const kinds:Record<string,string>=readingKinds;
const suffixes:Record<string,string[]>={階:['かい','がい'],月:['がつ'],日:['にち'],時:['じ'],分:['ふん','ぷん'],年:['ねん'],人:['にん'],冊:['さつ'],本:['ほん','ぼん','ぽん'],匹:['ひき','びき','ぴき'],杯:['はい','ばい','ぱい'],台:['だい'],回:['かい'],枚:['まい'],円:['えん']};
const counter=/^(\d+)([階月日時分年人冊本匹杯台回枚円])$/u;

function irregularCounter(digits:string,unit:string,reading:string){
 return (unit==='日'&&!reading.endsWith('にち'))||(unit==='人'&&Number(digits)<=2);
}

export function getReadingKind(entry:GlossaryEntry){
 if(entry.word==='人')return entry.reading==='にん'?'음독':'훈독';
 if(entry.word==='中')return entry.reading==='ちゅう'?'음독':'훈독';
 if(entry.word==='時')return entry.reading==='じ'?'음독':'훈독';
 if(entry.word==='日'&&entry.reading.includes('／'))return '훈독·음독';
 const number=entry.word.match(counter);
 if(!number)return kinds[entry.word];
 const [,digits,unit]=number;
 if(irregularCounter(digits,unit,entry.reading.split('／')[0]))return '묶음 읽기';
 return unit==='匹'?'훈독':'음독';
}

export function getReadingGuide(entry:GlossaryEntry):ReadingGuide|undefined{
 if(!/\p{Script=Han}/u.test(entry.word))return;
 const primary=entry.reading.split('／')[0];
 const group=(note:string):ReadingGuide=>({parts:[{text:entry.word,reading:primary}],grouped:true,note});
 if(entry.word==='時計')return group('時計는 글자별 소리로 나누기보다 とけい라는 단어 전체로 읽어주세요.');
 const explicit=authored[entry.word];
 if(explicit&&explicit.map(([,reading])=>reading).join('')===primary){
  if(explicit.length===1 && /\p{Script=Han}.*\p{Script=Han}/u.test(entry.word)){
   return group('이 표현은 '+primary+'라고 단어 전체를 묶어 읽어요. 아래의 음독·훈독은 글자 자체의 사전 읽기예요.');
  }
  return {parts:explicit.map(([text,reading])=>({text,reading})),note:entry.reading.includes('／')?'아래 글자별 표시는 첫 번째 읽기를 기준으로 했어요.':undefined};
 }
 const single=entry.word.match(/^([\p{Script=Hiragana}\p{Script=Katakana}ー]*)(\p{Script=Han})([\p{Script=Hiragana}\p{Script=Katakana}ー]*)$/u);
 if(single){
  const [,prefix,character,suffix]=single;
  // Kana already written in the word anchors the only kanji's pronunciation.
  if(primary.startsWith(prefix)&&primary.endsWith(suffix)&&primary.length>prefix.length+suffix.length){
   return {parts:[
    {text:prefix,reading:prefix},
    {text:character,reading:primary.slice(prefix.length,primary.length-suffix.length)},
    {text:suffix,reading:suffix},
   ].filter(part=>part.text),note:entry.reading.includes('／')?'아래 글자별 표시는 첫 번째 읽기를 기준으로 했어요.':undefined};
  }
 }
 const number=entry.word.match(counter);
 if(number){
  const [,digits,unit]=number;
  if(irregularCounter(digits,unit,primary))return group('숫자와 한자를 묶어 읽는 표현이에요. 위에 적힌 단어 전체의 소리를 함께 익혀주세요.');
  // These are verified counter suffixes; irregular calendar/person readings are grouped above.
  const suffix=suffixes[unit].find(value=>primary.endsWith(value));
  if(suffix)return {parts:[{text:digits,reading:primary.slice(0,-suffix.length)},{text:unit,reading:suffix}],note:'여기에 적힌 소리는 이 숫자와 붙었을 때의 읽기예요.'};
 }
}

export function characterReadings(guide:ReadingGuide|undefined,character:string){
 if(!guide||guide.grouped)return '';
 return [...new Set(guide.parts.filter(part=>part.text===character).map(part=>part.reading))].join('／');
}
