/* Shared word selection for rules. Each language supplies its own entries. */
(function(root) {
 'use strict';
 const domain=root.PlayroomPackDomain??={};
 const empty=Object.freeze([]);
 const languages=new Map([['ru',domain.russianWordEntries]]);
 const indexes=new Map();

 function indexFor(language) {
  if (indexes.has(language)) return indexes.get(language);
  const index=new Map();
  for (const [text,difficulty,themes] of languages.get(language)||empty) {
   for (const theme of themes) {
    if (!index.has(theme)) index.set(theme,{all:[],byDifficulty:new Map()});
    const group=index.get(theme);
    group.all.push(text);
    if (!group.byDifficulty.has(difficulty)) group.byDifficulty.set(difficulty,[]);
    group.byDifficulty.get(difficulty).push(text);
   }
  }
  for (const group of index.values()) {
   Object.freeze(group.all);
   for (const words of group.byDifficulty.values()) Object.freeze(words);
  }
  indexes.set(language,index);
  return index;
 }

 function words({language='ru',theme='general',difficulty}={}) {
  const group=indexFor(language).get(theme);
  return (difficulty===undefined?group?.all:group?.byDifficulty.get(difficulty))||empty;
 }

 // Old lobby preferences can still contain the retired songs topic.
 function migrateThemes(value){
  const themes=value.split(',');
  if(!themes.includes('songs'))return value;
  return themes.filter(theme=>theme!=='songs').join(',')||'general';
 }
 domain.wordPool=Object.freeze({words,migrateThemes});
})(globalThis);
