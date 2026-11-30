// Public examples use a fixed sample drawing and never read a round's secret word.
(function(root){
 'use strict';
 function create(){
  const V=root.PlayroomVectorArt,H=root.PlayroomViews.helpers;
  const art=(content,width=216,height=94)=>V.viewport({width,height,content,attrs:'fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"'});
  const canvas=x=>`<g transform="translate(${x} 25)">
   <rect width="100" height="100" rx="5" fill="var(--color-material-card-face,#fffbed)"/>
   <path d="m16 56 34-25 34 25M24 50v23h52V50M44 72V59h12v13" stroke="var(--color-side-blue,#668fad)"/>
  </g>`;
  const tools=['undo','redo','zoom-in'];
  const toolbar='<rect x="9" y="5" width="100" height="17" rx="4" fill="var(--color-surface-panel,#f8f5e9)" stroke-width="1"/>'+
   '<circle cx="18" cy="13.5" r="2.5" fill="currentColor" stroke="none"/>'+
   V.place(H.icon('fill'),{x:29,y:8,width:11,height:11})+
   '<circle cx="51" cy="13.5" r="3.5" fill="var(--color-side-blue,#668fad)" stroke-width="1"/>'+
   tools.map((icon,i)=>V.place(H.icon(icon),{x:[62,78,94][i],y:8,width:11,height:11})).join('');
  const translator=H.translator();
  const text=key=>translator.format({key,params:{}});
  const sampleWord=text('book.example.word');
  const drawing=()=>art(
   toolbar+canvas(9)+canvas(145)+
   '<rect x="9" y="131" width="100" height="25" rx="6" fill="var(--color-surface-panel,#f8f5e9)" stroke-width="1"/>'+
   '<rect x="145" y="131" width="100" height="25" rx="6" fill="var(--color-surface-panel,#f8f5e9)" stroke-width="1"/>'+
   V.place(H.icon('player'),{x:14,y:136,width:14,height:14})+
   V.place(H.icon('player'),{x:150,y:136,width:14,height:14})+
   V.text(sampleWord,{x:66,y:143.5,size:12,weight:700,attrs:'stroke="none"'})+
   '<rect x="175" y="137" width="63" height="13" rx="5" fill="var(--color-material-card-face,#fffbed)" stroke-width="1"/>'+
   V.place(H.icon('send'),{x:225,y:139,width:9,height:9}),
   254,162
  );
  const guess=()=>art(
   '<rect x="5" y="11" width="206" height="42" rx="21" fill="var(--color-material-card-face,#fffbed)"/>'+
   '<path d="M24 28h9m6 0h9m6 0h9M24 36h43" stroke-opacity=".65"/>'+
   V.place(H.icon('send'),{x:176,y:20,width:24,height:24}),
   216,64
  );
  const answerPreview=(mode)=>{
   const capsule=(x,word,avatar)=>'<g transform="translate('+x+' 16)">'+
    '<rect width="106" height="32" rx="16" fill="var(--color-material-card-face,#fffbed)" stroke-width="1"/>'+
    (avatar?'<circle cx="17" cy="16" r="10" fill="'+avatar+'" stroke="none"/>'+
     V.place(H.icon('player'),{x:11,y:10,width:12,height:12}):'')+
    V.text(word,{x:avatar?63:53,y:16,size:14,weight:600,attrs:'stroke="none"'})+'</g>';
   let content;
   if(mode==='oral'){
    content='<circle cx="50" cy="32" r="23" fill="var(--color-surface-selected,#e0eacb)" stroke-width="1"/>'+
     V.place(H.icon('player'),{x:37,y:19,width:26,height:26})+
     '<path d="M92 15h119a9 9 0 0 1 9 9v16a9 9 0 0 1-9 9H98l-13 7v-9a8 8 0 0 1-3-7V24a9 9 0 0 1 10-9Z" fill="var(--color-material-card-face,#fffbed)" stroke-width="1.5"/>'+
     V.text(text('settings.answerMode.art.guess'),{x:150,y:32,size:16,weight:600,attrs:'stroke="none"'});
   }else{
    const named=mode==='named';
    content=capsule(7,text('settings.answerMode.art.guess'),named?'var(--color-side-red,#ce735d)':'')+
     capsule(127,text('settings.answerMode.art.guess2'),named?'var(--color-side-blue,#668fad)':'');
   }
   return V.viewport({width:240,height:64,content,attrs:'data-art-role="parameter-diagram" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'});
  };
  const examples={
   "table-overview":()=>art(toolbar+canvas(9),120,131),drawing,guess,
   'setting-answer-anonymous':()=>answerPreview('anonymous'),
   'setting-answer-named':()=>answerPreview('named'),
   'setting-answer-oral':()=>answerPreview('oral')};
  return id=>examples[id]?.()||'';
 }
 root.PlayroomPackRuleIllustrations=Object.freeze({create});
})(globalThis);
