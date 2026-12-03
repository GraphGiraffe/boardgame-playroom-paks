(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomPackPresentation=api;})(globalThis,function(){
 'use strict';const message=(key,params={})=>({key:'mau.'+key,params}),player=index=>({kind:'player-reference',index});
 // This order is shared by the choice pad and its rulebook illustration.
 const suitOrder=['green','yellow','blue','red'];
 // The table, public reveals and rulebook share one print definition per skin.
 const prints={
  elements:{hand:'elemental-deck',set:'elemental-deck',back:'assets/shared-packs/elemental-deck/back.svg',label:'color.'},
  playing:{hand:'mini-split-four-color',set:'mini-split-deck',label:'suit.',suits:{red:'♠',yellow:'♦',green:'♥',blue:'♣'}}
 };
 const printFor=skin=>Object.hasOwn(prints,skin)?prints[skin]:prints.elements;
 const ranks={A:14,K:13,Q:12,J:11};
 const marks={7:'+2',8:'∞',10:'⇄',Q:'suit-picker',A:'⊘'};
 const color=(value,skin)=>message(printFor(skin).label+value),face=card=>card.value;
 const figure=(id,caption,role='diagram')=>({id,caption:message(caption),role,variants:{skin:{playing:id+'-playing'}}});
 const cardFigures=[
  ...['2','3','4','5','6','7','8','9','10','J','Q','K','A'].map(value=>
   figure('card-'+value,'book.card-'+value,'card')),
  figure('card-K-penalty','book.card-K-penalty','card')
 ];
 const brief=['goal','turn','finish'].map(id=>({title:message('brief.'+id+'.title'),paragraphs:[message('brief.'+id+'.text')],
  ...(id==='turn'?{figures:[figure('matching','book.matching.caption')]}:{})}));
 const sections=Array.from({length:7},(_,index)=>({
  text:message('book.heading.'+(index+1)),blocks:[{type:'paragraph',text:message('rules.'+(index+1))}],
  ...(index===1?{figures:[figure('matching','book.matching.caption')]}:{})
 }));
 sections[2].layout='list';
 sections[2].figures=cardFigures;
 sections[4].figures=[figure('declaration','book.declaration.caption')];
 const metadata={eventPresentation:'frame',sceneEvents:'revision',deck:'standard',cover:{kind:'asset',id:'assets/cover.webp'},
  name:message('meta.name'),description:message('meta.description'),scoreLabel:message('meta.points'),
  presets:[{id:'classic',label:message('presets.classic')}],rules:Array.from({length:7},(_,i)=>message('rules.'+(i+1))),
  rulebook:{intro:{"sections":[{"paragraphs":[{"key":"book.intro.flavor"}],"figures":[{"id":"table-overview","role":"diagram","caption":{"key":"book.intro.table"},"variants":{"skin":{"playing":"table-overview-playing"}}}]}]},brief:{sections:brief},sections}};
 function faceForPrint(card,print,effect){
  if(print.suits)return {...card,rank:ranks[card.value]||Number(card.value),suit:print.suits[card.color],faceVariant:print.hand};
  return {...card,assetSet:print.set,...(effect?{effect}:{})};
 }
 function cardFace(card,settings,print=printFor(settings.skin)){
  if(!card||card.hidden)return card;
  // Effects describe marks printed by the elemental deck, including option-specific values.
  let effect;
  if(!print.suits){
   if(card.value==='6')effect=settings.six==='cover'?'↻':settings.six==='penalty'?'+1':null;
   else if(card.value==='K')effect=card.color==='red'&&settings.fireKing!=='normal'?'+5':'+4';
   else effect=marks[card.value];
  }
  return faceForPrint(card,print,effect);
 }
 function action(command,projection){if(command.type==='draw'&&projection.data.pending)return message('actions.draw-count',{count:projection.data.pending});if(command.type==='choose-suit')return color(command.color,projection.data.settings.skin);if(command.type==='accuse-mau')return message('actions.accuse-mau',{target:player(command.target)});if(command.type==='play'){const card=projection.data.hands[projection.actor].find(card=>card.id===command.card);if(!card||card.hidden)return message('view.drop');return message('actions.play',{card:face(card),color:color(command.color||card.color,projection.data.settings.skin)});}return message('actions.'+command.type);}
 function choice(command){return command.type==='declare-mau'?{notify:true}:command.type==='accuse-mau'?{notify:true,targetKind:'player',targetPrompt:message('actions.accuse-mau',{target:player(command.target)})}:{};}
 function event(value){const p=value.params,actor=value.actor,who=player(actor),callTitle=message('notice.call-title',{player:who});
  if(value.type==='mau.declared')return {message:message('events.declared'),kind:'mau',sound:{id:'mau.call'},...(!p.automatic?{speech:{speaker:actor,text:message('speech.mau'),result:'success'}}:{}),notice:{title:callTitle,detail:message(p.automatic?'notice.automatic':'notice.one-left'),tone:'success'}};
  if(value.type==='mau.early-call')return {message:message('events.early-call',{count:p.count}),kind:'false-mau',sound:{id:'mau.call'},speech:{speaker:actor,text:message('speech.mau'),result:'error'},notice:{title:message('notice.early-title',{player:who}),detail:message('notice.no-penalty'),tone:'warning'}};
  if(value.type==='mau.caught')return {message:message('events.caught',{target:player(p.target)}),kind:'mau-caught',target:p.target,speech:{speaker:actor,target:p.target,text:message('notice.accusing'),result:'success'}};
  if(value.type==='mau.false-accusation')return {message:message('events.false-accusation',{target:player(p.target),reason:message('reason.'+p.reason,{target:player(p.target),count:p.count})}),kind:'false-accusation',target:p.target,speech:{speaker:actor,target:p.target,text:message('notice.accusing'),result:'error'}};
  if(value.type==='mau.penalized')return {message:message('events.penalized',{count:p.count,suffix:p.count<2?message('events.stock-empty'):''}),kind:'draw',...(p.count?{feedback:{kind:'penalty',player:actor},transfer:{player:actor,count:p.count,from:'stock'},speech:{speaker:actor,icon:'cards',count:p.count,result:'error'}}:{}),sound:{id:'penalty',target:actor},notice:p.reason==='missed'?{title:message('notice.missed-title',{player:who}),...(p.count?{personalTitle:message('notice.missed-personal'),focusPlayer:actor}:{}),detail:message('notice.missed-detail',{player:who,accuser:player(p.accuser),count:p.count}),tone:'warning'}:{title:message('notice.false-title'),...(p.count?{personalTitle:message('notice.false-personal'),focusPlayer:actor}:{}),detail:message('notice.false-detail',{player:who,count:p.count}),tone:'danger'}};
  if(value.type==='mau.drawn')return {message:message(p.count?'events.drawn':'events.no-card',{count:p.count}),kind:'draw',...(p.count?{transfer:{player:actor,count:p.count,from:'stock'}}:{}),sound:{id:p.count?'draw':'notify',target:actor}};
  if(value.type==='mau.passed')return {message:message('events.passed'),kind:'pass',feedback:{kind:'pass',player:actor}};
  if(value.type==='mau.played')return {message:message('events.played',{card:face(p.card),color:color(p.color,p.skin)}),kind:'play',reveal:{kind:'card',card:cardFace(p.card,{skin:p.skin||'elements',six:p.six||'penalty',fireKing:p.fireKing}),entity:{namespace:'card',id:p.card.id}},...(p.skipped!==null?{feedback:{kind:'skip',player:p.skipped}}:p.card.value==='10'?{feedback:{kind:'reverse',player:actor}}:{}),sound:p.skipped!==null?{id:'attack.skip',target:p.skipped}:{id:p.card.value==='10'?'reverse':'move'}};
  if(value.type==='mau.draw-skipped')return {message:message('events.draw-skipped',{count:p.count}),kind:'draw',feedback:{kind:'skip',player:actor},...(p.count?{transfer:{player:actor,count:p.count,from:'stock'}}:{}),sound:{id:p.heavy?'attack.heavy':'attack.light',target:actor}};
  if(value.type==='mau.exhausted')return {message:message('events.exhausted'),finish:true};
  if(value.type==='mau.won')return {message:message('events.won',{points:p.points}),finish:true};
  if(value.type==='mau.deal-end')return {message:message('events.deal-end')};
  throw Error('MAU_EVENT_UNKNOWN');
 }
 const metric=id=>message(id==='hand-count'?'meta.hand-count':'meta.points');
 // Explain the effect of the selected rules variant on the card itself.
 const specialValues=new Set(['7','8','10','Q','K','A']);
 function cardHelp(card,settings){
  if(card.value==='6')return message('help.6.'+settings.six);
  if(card.value==='K'&&card.color==='red'&&settings.fireKing!=='normal')return message('help.K.spades');
  return message('help.'+(specialValues.has(card.value)?card.value:'number'));
 }
 const scene=(projection,print)=>({contractVersion:1,id:'mau-table',family:'card-table',handLayout:'fan',handPrint:print.hand,deck:'standard',...(print.back&&Object.hasOwn(prints,projection.data.settings.skin)?{cardBack:{kind:'asset',id:print.back}}:{}),cardHelp:message('view.card-help'),nextPlayerByCard:Object.fromEntries(projection.actions.filter(c=>c.type==='play'&&Object.hasOwn(projection.data.nextPlayerByCard||{},c.card)).map(c=>[c.card,projection.data.nextPlayerByCard[c.card]])),turnPreviewByCard:projection.data.turnPreviewByCard||{},stockCount:projection.data.drawPile.length,discardCount:projection.data.discard.length,activePlayerCount:projection.playerCount-projection.data.out.length,manualDeclaration:projection.data.mau?.mode==='manual',declarationOpen:projection.data.mau?.declarationOpen||[],declared:projection.data.mau?.declared||[],discard:cardFace(projection.data.discard.at(-1),projection.data.settings,print),color:projection.data.color,direction:projection.data.direction,turnOrder:Array.from({length:projection.playerCount},(_,index)=>(index*projection.data.direction+projection.playerCount)%projection.playerCount),players:projection.data.hands.map((hand,player)=>({player,finishPlace:(projection.data.ending?.groups||[]).findIndex(group=>group.includes(player))+1,hand:hand.map(card=>card.hidden?card:{...cardFace(card,projection.data.settings,print),help:cardHelp(card,projection.data.settings)}),metrics:[{id:'points',kind:'points',value:projection.data.finalHandPoints?.[player]??projection.data.points[player],label:metric('points'),resultUsage:true}]}))});

 // Geometry contains only public identities from the authorized projection.
 function sceneLayout(p){const d=p.data;return {geometry:{topology:'fixed'},zones:[{id:'field',kind:'table'},{id:'stock',kind:'stock',count:d.drawPile.length},...d.hands.map((hand,owner)=>({id:'hand-'+owner,kind:'hand',owner,count:hand.length}))],objects:[...d.hands.flatMap((hand,owner)=>hand.flatMap((card,index)=>card&&!card.hidden&&card.id!=null?[{ref:{namespace:'card',id:String(card.id)},zone:'hand-'+owner,index}]:[])),...(d.discard.length?[{ref:{namespace:'card',id:String(d.discard.at(-1).id)},zone:'field',index:0}]:[])],interactions:p.actions.map(command=>{const source=command.card!=null?{entity:{namespace:'card',id:String(command.card)}}:null;return {command,kind:source?'move':'activate',...(source?{source}:{}),target:command.type==='choose-suit'?{entity:{namespace:'card',id:d.discard.at(-1).id}}:
   command.type==='draw'?{zone:'stock'}:{zone:'field'}};})};}
 return Object.freeze({metadata,action,choice,event,metric,scene:p=>({...scene(p,printFor(p.data.settings.skin)),...sceneLayout(p),screenFamily:'cards',layout:{focus:'hands'},fieldSizing:'content',
  commandParameters:{color:{palette:'elemental',label:message('view.drop-color'),values:suitOrder.map(value=>({value,label:color(value,p.data.settings.skin)}))}},
  actionDock:{start:p.actions.filter(c=>c.type==='declare-mau').map(command=>({label:message('speech.mau'),command})),primary:p.actions.filter(c=>!c.card&&!['declare-mau','accuse-mau'].includes(c.type)).map(command=>({label:action(command,p),command}))},tableLayout:{kind:'stock-discard',stockLabel:message('view.draw'),stockHelp:message('view.stock-help'),stockCountLabel:message('view.stock-count'),discardLabel:message('view.discard-caption',{count:p.data.discard.length}),discardHelp:message('view.discard-help'),dropLabel:message('view.drop-caption'),dropActionLabel:message('view.drop'),dropChoiceLabel:message('view.drop-color'),...(!p.data.queen?{flow:{color:p.data.color,label:color(p.data.color,p.data.settings.skin),description:message('view.active-color',{color:color(p.data.color,p.data.settings.skin)}),...(p.playerCount-p.data.out.length>2?{direction:p.data.direction,directionLabel:message(p.data.direction===-1?'view.counterclockwise':'view.clockwise')}:{})}}:{})}}),face,color,message,printFor,faceForPrint});
});
