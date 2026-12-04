// Fixed, public examples. None of these figures reads the live gallery.
(function(root){
 'use strict';
 function create(){
  const V=root.PlayroomVectorArt,H=root.PlayroomViews.helpers,tr=H.translator();
  const word=tr.format({key:'doodling.art.word'});
  const pale='var(--color-material-card-face,#fffbed)',good='#d4ecd9',bad='#f6d9d6';
  const art=(content,width,height,parameter=false)=>V.viewport({width,height,content,attrs:
   (parameter?'data-art-role="parameter-diagram" data-art-alignment="fixed" ':'')+'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'});
  const rect=(x,y,w,h,fill=pale,rx=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${rx}" stroke-width="1"/>`;
  const icon=(id,x,y,size)=>V.place(H.icon(id),{x,y,width:size,height:size});
  const text=(value,x,y,size)=>V.text(String(value),{x,y,size,weight:700,attrs:'stroke="none"'});
  const lines=[
   'M6 20Q8 7 17 7t11 13q-5-3-11 0-5-3-11 0Zm11-13v18q0 4 4 3',
   'M5 19l12-10 12 10m-20-3v11h16V16M15 27v-6h5v6',
   'M7 22q-4-8 5-10 6-10 11 0 10 0 7 9-3 5-23 1Z',
   'M17 28V17m0 4Q6 22 7 12q9 0 10 9Zm0-3q2-9 10-8 1 8-10 8Z',
   'M6 19q8-13 17-4l6-5v16l-6-4q-9 7-17-3Zm6-1h1',
   'M8 22l8-13 7 9 4-4 5 8Z'
  ];
  const sheet=(x,y,i,fill)=>`<g transform="translate(${x} ${y})">${rect(0,0,34,34,fill)}<path d="${lines[i%lines.length]}" stroke-width="1.6"/></g>`;
  const grid=(cols,rows,{verdicts=false}={})=>Array.from({length:cols*rows},(_,i)=>
   sheet(4+(i%cols)*39,4+Math.floor(i/cols)*39,i,verdicts?(i===1?good:i===4?bad:pale):pale)).join('');
  const card=(x,y,face=true)=>rect(x,y,54,38,face?pale:'#497769')+
   (face?text(word,x+27,y+19,9):`<path d="m${x+27} ${y+9} 10 10-10 10-10-10Z" stroke="#f2ddad"/>`);
  const drawing=()=>art(card(5,37)+icon('arrow',68,46,19)+
   rect(100,8,62,14)+text('00:03',131,15,8)+rect(100,22,62,62,'#fff')+
   `<g transform="translate(107 29) scale(1.35)" stroke="#293f37"><path d="${lines[0]}"/></g>`,168,90);
  const question=()=>art(rect(4,4,68,68,'#fff')+
   `<g transform="translate(9 10) scale(1.7)" stroke="#293f37"><path d="${lines[0]}"/></g>`+
   card(84,4,false)+icon('help',98,46,24)+icon('arrow',149,24,18)+card(178,4)+
   rect(178,46,24,24,bad)+rect(208,46,24,24,good)+icon('close',183,51,14)+icon('check',213,51,14),236,76);
  const timer=(action,dial='clock')=>art(icon(action,16,17,38)+icon(dial,64,16,40),120,72,true);
  const answerPreview=oral=>{
   const artist='<circle cx="50" cy="32" r="23" fill="var(--color-surface-selected,#e0eacb)" stroke-width="1"/>'+icon('player',37,19,26);
   const message=oral
    ?'<path d="M92 15h119a9 9 0 0 1 9 9v16a9 9 0 0 1-9 9H98l-13 7v-9a8 8 0 0 1-3-7V24a9 9 0 0 1 10-9Z" fill="var(--color-material-card-face,#fffbed)" stroke-width="1.5"/>'
    :rect(82,15,138,34,pale,17)+icon('send',191,22,20);
   return art(artist+message+V.text(word,{x:oral?150:132,y:32,size:16,weight:600,attrs:'stroke="none"'}),240,64,true);
  };
  const figures={'setting-answer-oral':()=>answerPreview(true),'setting-answer-text':()=>answerPreview(false),
   'timer-showSeconds':()=>timer('eye'),'timer-drawSeconds':()=>timer('edit'),
   'timer-answerSeconds':()=>timer('chat'),'timer-unlimited':()=>timer('chat','infinity'),
   'table-overview':()=>art(grid(4,3,{verdicts:true}),159,120),drawing,question};
  const sizes={12:[4,3],16:[4,4],20:[5,4],25:[5,5]};
  return id=>{
   if(figures[id])return figures[id]();
   const match=/^setting-grid-(12|16|20|25)$/.exec(id);
   if(!match)return '';
   const [cols,rows]=sizes[match[1]],scale=.46;
   const left=(120-(cols*39+3)*scale)/2,top=(96-(rows*39+3)*scale)/2;
   return art(`<g transform="translate(${left} ${top}) scale(${scale})">${grid(cols,rows)}</g>`,120,96,true);
  };
 }
 root.PlayroomPackRuleIllustrations=Object.freeze({create});
})(globalThis);
