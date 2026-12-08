import data from '../content/japanese-character-readings.json';

const readings:Record<string,string[][]>=data;
export const kanjiRepeatMark='々';

export function getCharacterReadings(character:string){
 const [on=[],kun=[]]=readings[character]??[];
 return {on,kun};
}
