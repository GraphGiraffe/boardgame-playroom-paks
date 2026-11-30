// Public rulebook examples composed from gameplay renderers; no session or commands.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomPackRuleIllustrations=api;})(globalThis,function(root){
 'use strict';
 function create({card:renderCard,linksSVG}={}){
  const C=root.PlayroomShared,H=root.PlayroomViews.helpers,R=C.rulebookArt();
  const source=typeof require==='function'&&!root.PlayroomPack;
  const tr=H.translator(source?{ru:require('../lang/ru.json')}:root.PlayroomPackResources.locales);
  const t=key=>tr.format({key:'durak.book.art-label.'+key,params:{}});
  const card=value=>(renderCard||C.card)({...value,id:'rule-example'});
  const V=root.PlayroomVectorArt;
  const piece=(value,x,y,width=43,height=60.2)=>{const red=value.color==='red'||['♥','♦'].includes(value.suit);return V.place(card(value).match(/<svg\b[\s\S]*<\/svg>/)?.[0]||'',{x,y,width,height,attrs:`stroke="none" style="color:var(--color-material-card-${red?'red':'ink'},${red?'#b94f40':'#264e43'})"`});};
  const diagram=(id,content,width=320,height=158,alignment='center')=>V.viewport({width,height,attrs:`data-art-role="parameter-diagram" data-art-alignment="${alignment}" data-durak-setting="${id}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"`,content});
  const label=(text,x,y,size=14)=>V.text(text,{x,y,size,weight:500,attrs:'stroke="none"'});
  const zone=(name,x,width)=>`<rect data-example-zone="${name}" x="${x}" y="23" width="${width}" height="119" rx="8" stroke-opacity=".3"/>`+label(name,x+width/2,39);
  const addCard=allowed=>diagram(allowed?'throwin':'simple',zone(SDK.text("presentation.da639244db1d"),6,180)+zone(SDK.text("presentation.2494e9cbbc1d"),238,76)+piece({rank:6,suit:'♥'},22,68)+piece({rank:8,suit:'♥'},40,56)+`<rect data-add-slot x="115" y="72" width="42" height="58.8" rx="3" stroke-dasharray="4 4" stroke-opacity=".5"/>`+piece({rank:6,suit:'♠'},254,70)+`<path data-hand-to-table d="M247 101H169m8-8-8 8 8 8"/>`+(allowed?label(SDK.text("presentation.d8cbde90e56a"),209,63,12):`<path data-add-blocked d="m200 89 20 24m0-24-20 24"/>`));
  const transfer=()=>diagram('transfer',zone(SDK.text("presentation.da639244db1d"),6,180)+zone(SDK.text("presentation.f54f58cf08df"),238,76)+piece({rank:6,suit:'♥'},22,68)+label('+',78,99,22)+piece({rank:6,suit:'♠'},94,68)+`<path data-transfer-to-player d="M163 101H232m-8-8 8 8-8 8"/>`+label(SDK.text("presentation.4ac45591613f"),198,64,12)+V.place(H.icon('player'),{x:252,y:70,width:48,height:48,attrs:'data-next-player data-player-glyph="canonical"'}));
  const jokerInk=color=>`var(--color-material-card-${color==='red'?'red':'ink'},${color==='red'?'#b94f40':'#264e43'})`;
  const joker=(color,x)=>piece({joker:true,color,rank:15,suit:'★'},x,5,47,65.8);
  const suitMarks={
   heart:'M8 3C4-1 0 2 0 6c0 4 8 9 8 9s8-5 8-9c0-4-4-7-8-3Z',
   diamond:'m8 0 7 8-7 8-7-8Z',
   spade:'M8 0c-2 4-8 6-8 10 0 3 4 5 7 2l-2 4h6l-2-4c3 3 7 1 7-2 0-4-6-6-8-10Z',
   club:'M8 1a4 4 0 0 1 3 6 4 4 0 1 1-2 6l2 3H5l2-3a4 4 0 1 1-2-6 4 4 0 0 1 3-6Z'
  };
  const suits=(color,x,keys)=>`<g fill="${jokerInk(color)}" stroke="none">${keys.map((key,i)=>`<path transform="translate(${x+i*19} 76)" d="${suitMarks[key]}"/>`).join('')}</g>`;
  const jokerOrder=universal=>diagram('jokers-'+(universal?'universal':'color'),joker('red',6)+joker('black',79)+
   (universal?'<path d="m61 32 10 6-10 6" stroke-width="2.8"/>':suits('red',12,['heart','diamond'])+suits('black',85,['spade','club'])),132,96,'fixed');
  const examples={
   "table-overview":()=>R.scene(`<div class="rule-art-table-stage rule-art-card-table">
    <div class="rule-art-piles">${R.row(
     `<div class="rule-art-trick-stock">${card({rank:8,suit:'♥'})}${card({hidden:true,deck:'standard'})}<div class="rule-art-trump-token">${card({suit:'♥',suitOnly:true})}</div></div>`,
     `<div class="rule-art-trick-pair">${card({rank:6,suit:'♣'})}${card({rank:10,suit:'♣'})}</div>`,
     `<div class="rule-art-trick-pair">${card({rank:6,suit:'♠'})}<span class="rule-art-trick-empty"></span></div>`)}</div>
    <div class="rule-art-fan">${R.row(card({rank:7,suit:'♠'}),card({rank:9,suit:'♠'}),card({rank:11,suit:'♥'}),card({rank:8,suit:'♣'}))}</div>
   </div>`),
   "setting-variant-simple":()=>addCard(false),
   "setting-variant-throwin":()=>addCard(true),
   "setting-variant-transfer":()=>transfer(),
   "setting-jokerMode-color":()=>jokerOrder(false),
   "setting-jokerMode-universal":()=>jokerOrder(true),
   "defend":()=>R.scene(R.row(card({rank:6,suit:'♥'}),R.arrow(),card({rank:12,suit:'♥'}))),
   "throw":()=>R.scene(R.row(card({rank:6,suit:'♥'}),card({rank:12,suit:'♥'}),R.arrow(),card({rank:6,suit:'♠'}))),
   "controls":()=>R.scene(R.row(R.button(t('take')),R.button(t('beaten'))))
  };
  return id=>examples[id]?.()||'';
 }
 return Object.freeze({create});
});
