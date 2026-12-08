// Compare the match's immutable device history to dictionary spellings.
// FNV-1a over normalized lowercase UTF-8; no browser APIs in the rules VM.
globalThis.PlayroomRecentDraw=Object.freeze({
 id(word){
  let hash=2166136261;
  for(const ch of word.normalize('NFC').toLowerCase()){
   const cp=ch.codePointAt(0);
   const byte=n=>{hash=Math.imul(hash^n,16777619);};
   if(cp<128)byte(cp);
   else if(cp<2048){byte(192|(cp>>6));byte(128|(cp&63));}
   else if(cp<65536){byte(224|(cp>>12));byte(128|((cp>>6)&63));byte(128|(cp&63));}
   else{byte(240|(cp>>18));byte(128|((cp>>12)&63));byte(128|((cp>>6)&63));byte(128|(cp&63));}
  }
  return hash>>>0;
 },
 pick(draw,word,seen){
  let index=draw();
  // Three redraws give fresh eligible words priority; an all-recent pool still works.
  for(let i=0;seen.size&&i<3&&seen.has(this.id(word(index)));i++)index=draw();
  return index;
 }
});
