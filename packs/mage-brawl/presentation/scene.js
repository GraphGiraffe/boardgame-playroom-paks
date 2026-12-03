(function(r,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;r.PlayroomPackPresentation=a;})(globalThis,function(){
 const F=()=>globalThis.PlayroomFrameSequence||(typeof require==='function'?require('../../../shared/domain/frame-sequence.js'):null);
 const message=(key,params={})=>({key:'mage-brawl.'+key,params});
 const metadata={sceneEvents:'revision',sceneLastEvent:'mage-brawl.life-lost',cover:{kind:'asset',id:'assets/cover.webp'},name:message('meta.name'),description:message('meta.description'),scoreLabel:message('meta.score-label'),presets:[{id:'classic',label:message('meta.classic'),description:message('modes.classic')},...[2,3,4].map(count=>({id:'teams'+(count>2?count:''),label:message('meta.teams'+count),description:message('modes.teams')}))],rules:Array.from({length:11},(_,i)=>message('rules.'+(i+1))),rulebook:{intro:{"sections":[{"paragraphs":[{"key":"book.intro.flavor"}],"figures":[{"id":"table-overview","role":"diagram","caption":{"key":"book.intro.table"}}]}]},sections:[{title:message('book.survival'),blocks:[{type:'paragraph',text:message('book.section-1.0')},{type:'paragraph',text:message('book.section-1.1')}],figures:[]},{text:message('rules.2'),blocks:[{type:'paragraph',text:message('book.section-2.0')},{type:'list',ordered:true,items:[message('book.section-2.1'),message('book.section-2.2')]},{type:'paragraph',text:message('book.section-2.3')},{type:'list',ordered:false,items:[message('book.section-2.4'),message('book.section-2.5')]}],layout:'stack',figures:[{id:'type-control',caption:message('book.type-control'),role:'control'}]},{text:message('rules.3'),blocks:[{type:'paragraph',text:message('book.section-3.0')},{type:'list',ordered:false,items:[message('book.section-3.1'),message('book.section-3.2'),message('book.section-3.3'),message('book.section-3.4')]}],layout:'stack',figures:[{id:'order',role:'diagram'}]},{text:message('rules.4'),blocks:[{type:'table',headers:[message('book.section-4.0'),message('book.section-4.1')],rows:[[message('book.section-4.2'),message('book.section-4.3')],[message('book.section-4.4'),message('book.section-4.5')],[message('book.section-4.6'),message('book.section-4.7')],[message('book.section-4.8'),message('book.section-4.9')]]}],figures:[{id:'air-movement',caption:message('book.air-movement'),role:'diagram'},{id:'earth-movement',caption:message('book.earth-movement'),role:'diagram'},{id:'water-movement',caption:message('book.water-movement'),role:'diagram'},{id:'fire-movement',caption:message('book.fire-movement'),role:'diagram'}]},{text:message('rules.5'),blocks:[{type:'table',headers:[message('book.section-5.0'),message('book.section-5.1')],rows:[[message('book.section-5.2'),message('book.section-5.3')],[message('book.section-5.4'),message('book.section-5.5')],[message('book.section-5.6'),message('book.section-5.7')],[message('book.section-5.8'),message('book.section-5.9')]]}],figures:[{id:'air-attack',caption:message('book.air-attack'),role:'diagram'},{id:'earth-attack',caption:message('book.earth-attack'),role:'diagram'},{id:'water-attack',caption:message('book.water-attack'),role:'diagram'},{id:'fire-attack',caption:message('book.fire-attack'),role:'diagram'}]},{text:message('rules.6'),blocks:[{type:'paragraph',text:message('book.section-6.0')},{type:'paragraph',text:message('book.section-6.1')},{type:'table',headers:[message('book.section-6.2'),message('book.section-6.3')],rows:[[message('book.section-6.4'),message('book.section-6.5')],[message('book.section-6.6'),message('book.section-6.7')],[message('book.section-6.8'),message('book.section-6.9')],[message('book.section-6.10'),message('book.section-6.11')]]},{type:'paragraph',text:message('book.section-6.12')},{type:'paragraph',text:message('book.section-6.13')}],figures:[{id:'air-ultimate',caption:message('book.air-ultimate'),role:'diagram'},{id:'earth-ultimate',caption:message('book.earth-ultimate'),role:'diagram'},{id:'water-ultimate',caption:message('book.water-ultimate'),role:'diagram'},{id:'fire-ultimate',caption:message('book.fire-ultimate'),role:'diagram'}]},{title:message('book.tiles'),blocks:[{type:'paragraph',text:message('book.section-7.0')},{type:'paragraph',text:message('book.section-7.1')},{type:'paragraph',text:message('book.section-7.2')}],layout:'list',figures:[{id:'tile-puddle',caption:message('book.tile-puddle'),role:'tile'},{id:'tile-desert',caption:message('book.tile-desert'),role:'tile'},{id:'tile-air_island',caption:message('book.tile-air_island'),role:'tile'},{id:'tile-forest',caption:message('book.tile-forest'),role:'tile'},{id:'tile-ground',caption:message('book.tile-ground'),role:'tile'},{id:'tile-base',caption:message('book.tile-base'),role:'tile'},{id:'tile-wall',caption:message('book.tile-wall'),role:'tile'},{id:'tile-spikes',caption:message('book.tile-spikes'),role:'tile'},{id:'tile-falling_floor',caption:message('book.tile-falling_floor'),role:'tile'}]},{text:message('rules.8'),blocks:[{type:'paragraph',text:message('book.section-8.0')},{type:'list',ordered:false,items:[message('book.section-8.1'),message('book.section-8.2'),message('book.section-8.3'),message('book.section-8.4')]}],figures:[]},{text:message('rules.9'),blocks:[{type:'paragraph',text:message('book.section-9.0')},{type:'paragraph',text:message('book.section-9.1')},{type:'paragraph',text:message('book.section-9.2')},{type:'list',ordered:true,items:[message('book.section-9.3'),message('book.section-9.4'),message('book.section-9.5')]},{type:'paragraph',text:message('book.section-9.6')}],figures:[]},{text:message('rules.10'),blocks:[{type:'list',ordered:true,items:[message('book.section-10.0'),message('book.section-10.1'),message('book.section-10.2')]},{type:'list',ordered:false,items:[message('book.section-10.3'),message('book.section-10.4'),message('book.section-10.5')]}],figures:[]},{text:message('rules.11'),blocks:[{type:'table',headers:[message('book.section-11.0'),message('book.section-11.1')],rows:[[message('book.section-11.2'),message('book.section-11.3')],[message('book.section-11.4'),message('book.section-11.5')],[message('book.section-11.6'),message('book.section-11.7')],[message('book.section-11.8'),message('book.section-11.9')]]},{type:'paragraph',text:message('book.section-11.10')},{type:'paragraph',text:message('book.section-11.11')},{type:'list',ordered:false,items:[message('book.section-11.12'),message('book.section-11.13'),message('book.section-11.14')]}],figures:[]}]},botSettings:{strategies:['aggressor','fighter','mind','tactician','defender','random'].map(id=>({id,label:message('bot.'+id),description:message('bot.'+id+'.description')}))}};
 const action=c=>message('actions.'+c.type),metric=id=>message('metric.'+(id==='damage'?'damage':'survival'));
 function event({type}){
  const suffix=type.split('.').at(-1);
  return {message:message('events.'+suffix),kind:type.endsWith('revealed')?'play':'action',
   ...(['revealed','life-lost','shrink','round'].includes(suffix)?{sound:null}:{})};
 }
 // These descriptions only need the event type. Keep the formatter for
 // older players and for types introduced without a registered description.
 metadata.eventDescriptions=Object.fromEntries(['revealed','life-lost','shrink','round','respawn','loot'].map(suffix=>{
  const type='mage-brawl.'+suffix;
  return [type,event({type})];
 }));
 const choice=(c,p)=>c.type==='plan'?{element:p.data.players[p.actor]?.hand?.find(card=>card.id===c.cardId)?.element}:c.type==='loot'?{targetKind:'player',targetChoice:'card',target:p.data.loot.victim,cardIndex:c.index,targetCardShape:'square'}:{};
 function healthMetric(v,config={}){return {id:'health',kind:'points',value:v.health,label:message('ui.health'),placement:'score',resultUsage:false,display:{icon:'heart',capacity:config?.health||3,overlap:true}};}
 function playerMetrics(v,config={}){return [{id:'kills',kind:'points',value:v.kills,label:message('ui.kills'),placement:'score',resultUsage:false},...(v.ultimate>0?[{id:'ultimate',kind:'points',value:v.ultimate,label:message('ui.ultimate'),placement:'score',resultUsage:false,display:{icon:'crown',capacity:1}}]:[]),...(!config.teams&&(config.extraLives??1)>0?[{id:'lives',kind:'points',value:Math.max(0,v.lives-1),label:message('ui.reserve-life'),placement:'score',resultUsage:false,display:{icon:'meeple',capacity:Math.max(1,config.extraLives??1)}}]:[]),healthMetric(v,config)];}

 const arenaLabels=[...['water', 'fire', 'air', 'earth', 'light', 'dark'].map(id=>'ui.team-'+id),"actions.plan","actions.unready","actions.respawn","phase.start","ui.movement","ui.attack","ui.reserve-life","ui.ultimate","ui.ready","ui.wait","ui.plan","ui.respawn","ui.rotate","ui.frame","ui.live","ui.health","ui.lives","ui.cards","ui.shrink","ui.arena","ui.blocked-jump","ui.legend","ui.previous","ui.next","ui.replay","ui.ready-status","ui.plan-status","element.air","element.earth","element.water","element.fire","tile.ground","tile.base","tile.wall","tile.spikes","tile.falling_floor","tile.puddle","tile.desert","tile.air_island","tile.forest","tile.void","ui.speed","phase.reveal","phase.shrink","phase.movement-air","phase.movement-earth","phase.movement-water","phase.movement-fire","phase.attack-air","phase.attack-earth","phase.attack-water","phase.attack-fire","phase.reveal-actions","tile-help.ground","tile-help.void","tile-help.base","tile-help.wall","tile-help.spikes","tile-help.falling_floor","tile-help.puddle","tile-help.desert","tile-help.air_island","tile-help.forest","ui.rotate-left","ui.rotate-right","ui.action","ui.tiles","ui.card-help","ui.applied","ui.direction.0","ui.direction.1","ui.direction.2","ui.direction.3","actions.loot","ui.loot","ui.loot-card","ui.loot-from","ui.hand-limit","ui.kills","ui.reset-plan","ui.first-action","ui.second-action","ui.action-number","ui.order-heading","ui.resolution-order","ui.order-detail","book.order","book.order-movement","book.order-attack","action-help.air.movement","action-help.air.attack","action-help.air.ultimate","action-help.earth.movement","action-help.earth.attack","action-help.earth.ultimate","action-help.water.movement","action-help.water.attack","action-help.water.ultimate","action-help.fire.movement","action-help.fire.attack","action-help.fire.ultimate","ui.memo","ui.round-step","ui.movements","ui.attacks","ui.no-actions","ui.shrink-count","ui.team-lives","ui.team-blue","ui.team-red","ui.team-cyan","ui.team-brown","ui.team-life-pool","ui.direction-label","ui.element-label"];
 const displayPlayer=(player,config)=>({...player,healthMetric:healthMetric(player,config),metrics:playerMetrics(player,config)});
 const art=id=>({kind:'graphic',id});
 const CardFaceAsset=globalThis.PlayroomCardFaceAsset||(typeof require==='function'?require('../../../shared/presentation/card-face-asset.js'):null);
 const cardActions=['movement','attack','ultimate'];
 const cardVariants=new Map();
 class ElementalCard extends CardFaceAsset {
  print(card){
   if(!cardVariants.has(card.element)){
    // Cards of the same element share immutable art references.
    const variants=Object.fromEntries(cardActions.map(action=>[action,Object.freeze(art('card-'+card.element+'-'+action))]));
    cardVariants.set(card.element,Object.freeze(variants));
   }
   const artVariants=cardVariants.get(card.element);
   return {...card,art:artVariants.attack,artVariants};
  }
 }
 const elementalCard=new ElementalCard();

 const roundOf=p=>({number:p.data.round,limit:null,starts:p.timeline?.roundStarts||[0]});
 const teamOf=(enabled,team)=>{
  const teamId=enabled?['water', 'fire', 'air', 'earth', 'light', 'dark'][team]:null;
  return {teamId,team:teamId?{id:teamId,label:{key:'team.'+teamId},colorRole:'team.'+teamId,color:['#407da5', '#bb5847', '#428159', '#ad821e', '#c76920', '#8055a2'][team]}:null};
 };
 const saveProgress=p=>({round:roundOf(p),players:p.data.config.teams?p.data.players.map((person,player)=>({player,team:teamOf(true,person.team).team})):[]});
 function scene(p){
  const d=p.data;
  const tiles=[...new Set(d.board.filter(Boolean)),'void'];
  const frames=F().expand(d.frameSequence);
  const loss=p.events?.findLast(event=>event.type==='mage-brawl.life-lost');
  const explanations=[
   ...(loss?[{id:'life-lost',anchor:'player',player:loss.params?.player,text:message('explain.life-lost')}]:[]),
   ...(d.shrinkCounter?.scheduled?[{id:'shrink-warning',anchor:'shrink',text:message('explain.shrink-warning')}]:[]),
   ...(d.inset>0?[{id:'shrink-done',anchor:'shrink',text:message('explain.shrink-done')}]:[]),
   ...(d.players[p.viewer]?.ultimate>0?[{id:'ultimate',anchor:'player',player:p.viewer,text:message('explain.ultimate')}]:[])
  ];
  // Both scene consumers receive the same authorized hand and metric records.
  // The public phase plan never reads a player's hand.
  const arenaPlayers=d.players.map(player=>({
   ...displayPlayer(player,d.config),art:art('player-pawn'),
   ...(player.hand?{hand:player.hand.map(card=>elementalCard.describe(card))}:{})
  }));
  return {
   explanations,
   playerChoices:{kind:'cards',cardShape:'square',choices:p.actions.filter(command=>command.type==='loot')
    .map(command=>({player:d.loot.victim,index:command.index,command,label:message('actions.loot')}))},
   arenaLayout:{kind:'elemental-grid',labels:Object.fromEntries(arenaLabels.map(key=>[key,message(key)]))},
   arena:{size:d.size,board:d.board,inset:d.inset,phase:d.phase,shrink:d.shrink,shrinkCounter:d.shrinkCounter,
    teamLives:d.teamLives,startingBases:d.startingBases,config:d.config,players:arenaPlayers,
    tileAssets:Object.fromEntries(tiles.map(tile=>[tile,art('terrain-'+tile)])),
    tileLabels:Object.fromEntries(tiles.map(tile=>[tile,message('tile.'+tile)])),
    window:d.window,loot:d.loot,previews:d.previews,planned:d.planned,frames,shields:d.shields},
   plan:presentationPlan(d,frames),contractVersion:1,id:'mage-arena',family:'board',handLayout:'overlap',
   commandParameters:{
    action:{label:message('ui.action'),values:cardActions.map(value=>({value,label:message('ui.'+value),art:art('action-'+value)}))},
    direction:{label:message('ui.direction-label'),values:[0,1,2,3].map(value=>({value,label:message('ui.direction.'+value)}))},
    element:{label:message('ui.element-label'),values:['air','earth','water','fire'].map(value=>({value,label:message('element.'+value),art:art('element-'+value)}))}
   },
   round:roundOf(p),
   players:arenaPlayers.map((player,index)=>{
    return {player:index,...(player.hand?{hand:player.hand}:{}),...teamOf(d.config.teams,player.team),
     botSettings:{...player.bot},handCount:player.maxHand,showHand:false,countLabel:message('ui.hand-limit'),metrics:player.metrics};
   })
  };
 }

 // Presentation groups public snapshots; it never resolves or reorders rules.
 function phaseGroups(raw=[]){
  const groups=[];
  for(let i=0;i<raw.length;){
   const first=raw[i];if(!/^(movement|attack)-|^shrink$/.test(first.phase)){i++;continue;}
   let end=i+1;while(end<raw.length&&raw[end].phase===first.phase&&raw[end].step===first.step)end++;
   const frames=raw.slice(i,end),motions=new Map();
   for(const frame of frames)for(const motion of frame.motions||[]){const old=motions.get(motion.player);motions.set(motion.player,{...motion,from:old?.from||motion.from});}
   groups.push({id:'phase:'+i,phase:first.phase,step:first.step||0,previous:raw[i-1]||raw[0],last:frames.at(-1),effects:frames.flatMap(frame=>frame.effect?[frame.effect]:[]),motions:[...motions.values()]});
   i=end;
  }
  return groups;
 }
 // Public snapshots and semantic cues are produced before any renderer runs.
 function presentationPlan(d,raw=F().expand(d.frameSequence)){
  const publicState={board:d.board,inset:d.inset,phase:d.phase,shrink:d.shrink,shrinkCounter:d.shrinkCounter,teamLives:d.teamLives,
   players:d.players.map(v=>({pos:v.pos,health:v.health,lives:v.lives,team:v.team,maxHand:v.maxHand,kills:v.kills,ultimate:v.ultimate,handCount:v.handCount}))};
  const scenes=[],groups=[];
  const add=(scene,duration,cues=[])=>{
   const index=scenes.length;
   const effect=scene.effects?.[0];
   // A phase owns its sound; the player joins it to the visual group.
   const sound=scene.kind==='turn-reveal'||scene.kind==='reveal'?'mage.reveal'
    :effect?(effect.action==='movement'?(effect.element==='earth'?'mage.shield':'mage.move'):'mage.'+effect.element)
    :scene.phase==='shrink'?'mage.fall':null;
   scenes.push(scene);
   groups.push({scene:index,duration,cues:sound?[...cues,{id:'phase-sound:'+index,kind:'sound',sounds:[sound]}]:cues});
  };
  const revealDuration=750;let shownStep=-1;
  if(raw.length&&!raw.some(frame=>frame.phase==='reveal-actions'))add({kind:'start',state:raw[0]},250);
  for(const phase of phaseGroups(raw)){
   const {id,effects,previous,last,motions}=phase;
   if(phase.phase!=='shrink'&&phase.step!==shownStep){
    shownStep=phase.step;const reveal=raw.find(frame=>frame.phase==='reveal-actions'&&(frame.step||0)===shownStep);
    if(reveal){
     const choices=Object.entries(reveal.plans||{}).map(([actor,c])=>({actor:Number(actor),element:c.element,action:c.action,direction:c.direction}));
     const phases=['movement','attack'].flatMap(kind=>['air','earth','water','fire'].map(element=>({phase:kind+'-'+element,kind,element,cards:choices.filter(c=>c.element===element&&(c.action==='movement')===(kind==='movement'))}))).filter(group=>group.cards.length);
     add({kind:'turn-reveal',round:Math.max(1,d.round-1),step:shownStep,phases,state:{...reveal,outcomes:[],motions:[],attempts:[],effect:null}},2*revealDuration);
    }
   }
   if(effects.length)add({kind:'reveal',phase:phase.phase,step:phase.step,effects,state:{...previous,outcomes:[],motions:[],attempts:[],effect:null}},revealDuration,
    effects.map((effect,i)=>({id:id+':reveal:'+i,kind:'reveal',target:{entity:{namespace:'mage',id:String(effect.actor)}},element:effect.element,action:effect.action})));
   const cues=[...motions.map((motion,i)=>({id:id+':move:'+i,kind:'movement',target:{entity:{namespace:'mage',id:String(motion.player)}},...motion})),
    ...effects.filter(e=>e.action!=='movement').map((effect,i)=>({id:id+':attack:'+i,kind:'attack',target:{entity:{namespace:'mage',id:String(effect.actor)}},...effect})),
    ...(last.outcomes||[]).flatMap((outcome,i)=>{
     const target={entity:{namespace:'mage',id:String(outcome.player)}},prefix=id+':outcome:'+i;
     return [...(outcome.damage>0?[{id:prefix+':damage',kind:'damage',target,amount:outcome.damage}]:[]),
      ...(outcome.fall?[{id:prefix+':fall',kind:'fall',target,at:outcome.at}]:[]),
      ...(outcome.death?[{id:prefix+':death',kind:'death',target}]:[]),
      ...(outcome.killers||[]).map((player,j)=>({id:prefix+':kill:'+j,kind:'kill',target:{entity:{namespace:'mage',id:String(player)}},victim:target.entity}))];
    })];
   const bursts=effects.filter(e=>e.burst).map(e=>({...e,origin:e.burst.origin,cells:e.burst.cells,projectile:null,burst:null}));
   if(bursts.length){
    const before={...previous,outcomes:[],motions:[],attempts:[],effect:null};
    add({kind:'effects',phase:phase.phase,step:phase.step,effects,state:{...before,effects}},650,cues.filter(c=>c.kind==='attack'));
    add({kind:'effects',phase:phase.phase,step:phase.step,effects:bursts,state:{...before,effects:bursts}},650,
     bursts.map((effect,i)=>({id:id+':burst:'+i,kind:'attack',target:{entity:{namespace:'mage',id:String(effect.actor)}},...effect})));
    add({kind:'effects',phase:phase.phase,step:phase.step,effects:[],state:{...last,effect:null,effects:[],motions}},350,cues.filter(c=>c.kind!=='attack'));
   }else add({kind:'effects',phase:phase.phase,step:phase.step,effects,state:{...last,effect:null,effects,motions}},650,cues);
  }
  const final=scenes.length;scenes.push({kind:'live',state:publicState});
  for(const scene of scenes)if(scene.state?.players)scene.state={...scene.state,players:scene.state.players.map(player=>displayPlayer(player,d.config))};
  return {id:'mage:'+d.round+':'+JSON.stringify(raw[0]?.board||[]),initial:0,final,scenes,groups};
 }
 // Geometry contains only public identities from the authorized projection.
 function sceneLayout(p){const d=p.data;return {geometry:{topology:'grid:'+d.size+':'+d.inset},zones:[{id:'field',kind:'board'},...d.players.map((v,owner)=>({id:'hand-'+owner,kind:'hand',owner,count:v.handCount}))],objects:d.players.flatMap((v,owner)=>[...(v.pos?[{ref:{namespace:'mage',id:String(owner)},zone:'field',owner,point:v.pos}]:[]),...(v.hand||[]).map((card,index)=>elementalCard.place(card.id,'hand-'+owner,index))]),interactions:p.actions.map(command=>{const source=command.cardId?{entity:elementalCard.ref(command.cardId)}:null,preview=(d.previews||[]).find(v=>v.command.cardId===command.cardId&&v.command.action===command.action&&v.command.direction===command.direction),point=preview?.cells?.find(cell=>cell.every(v=>Number.isInteger(v)&&v>=0&&v<d.size));return {command,kind:source?'select':'activate',...(source?{source}:{}),target:point?{zone:'field',cell:point[0]*d.size+point[1]}:command.type==='loot'&&d.loot?{zone:'hand-'+d.loot.victim,index:command.index}:{zone:'field'}};})};}
 metadata.rulebook.sections.push({title:message('book.teams'),blocks:[{type:'paragraph',text:message('book.teams-goal')},{type:'paragraph',text:message('book.teams-lives')},{type:'paragraph',text:message('book.shrink-lives')},{type:'paragraph',text:message('book.shrink-counter')}]});
 // Concise, separately authored player introduction; full rulebook stays intact.
 metadata.rulebook.brief={sections:[
  {title:message('book.plan'),paragraphs:[message('brief.0.text')],figures:[{id:'plan-example',role:'diagram',caption:message('book.plan-example')} ]},
  {title:message('book.reveal'),paragraphs:[message('brief.1.text')],figures:[{id:'order',role:'diagram',caption:message('brief.1.caption')}]},
  {title:message('brief.2.title'),paragraphs:[message('brief.2.text')]}
 ]};
 return Object.freeze({metadata,action,choice,event,metric,saveProgress,scene:p=>({...scene(p),...sceneLayout(p),screenFamily:'board',showTurn:false,fieldSizing:'scroll',layout:{focus:'field',wideHand:true}}),playerMetrics,healthMetric,phaseGroups,presentationPlan,message});
});
