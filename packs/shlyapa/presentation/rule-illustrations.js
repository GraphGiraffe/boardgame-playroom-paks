// Fixed examples use the same word-card face and back as the table.
(function(root){
 'use strict';
 root.PlayroomPackRuleIllustrations={create(){
  const H=root.PlayroomShared,tr=root.PlayroomViews.helpers.translator();
  const label=id=>tr.format({key:'book.art.'+id});
  return id=>{
   const word=label('word'),topic=label('topic');
   if(H.wordCardExample)return H.wordCardExample({word,topic,side:id});
   return H.rulebookArt().button(id==='back'?'?':word);
  };
 }};
})(globalThis);
