(function(root){
 'use strict';
 const seats=n=>Array.from({length:n},(_,i)=>i);
 // Stock, settings and team membership never change inside a transition.
 // Copy only records a branch writes, keeping the past position immutable.
 const copyPosition=previous=>({...previous,data:{...previous.data}});
 function takeTop(d){const top=d.deck[0];d.deck=d.deck.slice(1);return top;}
 function deferTop(d){d.deferred=d.deferred.concat(takeTop(d));}
 function editLog(d,index){
  const row={...d.log[index]};
  d.log=d.log.slice();d.log[index]=row;
  return row;
 }
 function shuffle(p,items){
  const deck=items.slice();
  for(let i=deck.length-1;i>0;i--){
   p.rng=(Math.imul(p.rng,1664525)+1013904223)>>>0;
   const j=Math.floor(p.rng/4294967296*(i+1));
   [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
 }
 function create(o){
  const raw=o.options||{};
  const number=(k,def,choices)=>{
   const n=Number(raw[k]??def);
   if(!choices.includes(n))throw Error('HAT_OPTION_'+k);
   return n;
  };
  // Older action histories may still replay with the retired timer choices.
  const timer=(key,fallback,min,max,step,legacy)=>{
   const value=Number(raw[key]??fallback);
   if(!legacy.includes(value)&&!(Number.isInteger(value)&&value>=min&&value<=max&&value%step===0))throw Error('HAT_OPTION_'+key);
   return value;
  };
  const yes=(k,def)=>String(raw[k]??def)==='true';
  const singleTeam=o.preset==='all'||raw.teamFormat==='all';
  const assignment=seats(o.playerCount).map(i=>singleTeam?0:raw.teamIndices?.[i]??(raw.seatIndices?.[i]??i)%2);
  if(assignment.some(id=>!Number.isInteger(id)||id<0||id>7))throw Error('HAT_TEAMS');
  const order=Array.isArray(raw.teamOrder)?raw.teamOrder:[];
  const teamIds=[...new Set([...order,0,1,2,3,4,5,6,7])].filter(id=>assignment.includes(id));
  const teams=teamIds.map(id=>seats(o.playerCount).filter(i=>assignment[i]===id)),team=teams.findIndex(row=>row.includes(o.firstPlayer));
  const settings={rounds:number('roundLimit',0,[0,1,2,3,5]),seconds:timer('durationSeconds',60,30,120,10,[20,45]),extra:timer('overtimeSeconds',5,0,30,5,[3]),passes:number('passLimit',0,[-1,0,1,3]),assign:yes('attribution',false),topic:yes('topicHint',true),length:yes('lengthHint',false)};
  const cardsPerPlayer=timer('cardsPerPlayer',10,5,15,1,[0]);
  settings.fixedTheme=cardsPerPlayer===0&&raw.themeMode==='turn';
  settings.rerolls=number('themeChanges',0,[-1,0,1,3,5,10]);
  const themes=root.PlayroomWordPool.migrateThemes(String(raw.wordTheme??root.PlayroomWordPool.defaultThemes)).split(',');
  const levels=String(raw.difficulty||'easy,medium').split(',');
  const pool=[];
  for(const [word,level,tags] of root.PlayroomWordPool.entries()){
   if(!levels.includes(level))continue;
   const eligible=tags.filter(t=>!themes||themes.includes(t));
   if(eligible.length)pool.push({word,theme:eligible.find(t=>t!=='general')||eligible[0],...(settings.fixedTheme?{themes:eligible}:{})});
  }
  if(!pool.length||team<0)throw Error('HAT_EMPTY');
  const p={playerCount:o.playerCount,turn:o.firstPlayer,status:'playing',winners:[],rng:o.rng,data:null};
  // Replays can carry the old fixed deck size. Current lobby settings are per player.
  const limit=raw.cardsPerPlayer==null&&raw.stockSize!=null?number('stockSize',30,[20,30,40,60]):
   cardsPerPlayer?o.playerCount*cardsPerPlayer:pool.length;
  const shuffled=shuffle(p,pool),seen=new Set(raw.recentWordIds||[]);
  if(seen.size)for(let i=0;i<Math.min(limit,shuffled.length);i++){
   if(!seen.has(root.PlayroomRecentDraw.id(shuffled[i].word)))continue;
   let index=i;
   for(let attempt=0;attempt<3;attempt++){
    p.rng=(Math.imul(p.rng,1664525)+1013904223)>>>0;index=i+p.rng%(shuffled.length-i);
    if(!seen.has(root.PlayroomRecentDraw.id(shuffled[index].word)))break;
   }
   [shuffled[i],shuffled[index]]=[shuffled[index],shuffled[i]];
  }
  const stock=shuffled.slice(0,limit);
  p.data={...(raw.teamNames?{teamNames:raw.teamNames}:{}),singleTeam,stock,deck:seats(stock.length),deferred:[],teams,teamIds,team,rotations:teams.map(row=>Math.max(0,row.indexOf(o.firstPlayer))),scores:teams.map(()=>0),personalScores:seats(o.playerCount).fill(0),settings,round:1,turnId:1,revision:0,phase:'ready',startedAt:0,deadline:0,log:[],turnStart:0,roundStart:0,passes:0,votes:[],voted:false,host:Number(raw.hostPlayer??o.hostPlayer??0),shared:raw.mode==='pass'||raw.sharedDevice===true,voter:0};
  prepareTheme(p);
  return p;
 }
 function inTurnTheme(d,id){
  const card=d.stock[id];
  return card.themes?card.themes.includes(d.turnTheme):card.theme===d.turnTheme;
 }
 function availableThemes(d){
  return [...new Set(d.deck.flatMap(id=>d.stock[id].themes||[d.stock[id].theme]))];
 }
 function chooseTheme(p,themes){
  const d=p.data;
  d.turnTheme=shuffle(p,themes)[0];
  // Keep the relative draw order inside each group and retain every unplayed card.
  const matches=id=>inTurnTheme(d,id);
  d.deck=d.deck.filter(matches).concat(d.deck.filter(id=>!matches(id)));
 }
 function prepareTheme(p){
  const d=p.data;
  if(!d.settings.fixedTheme)return;
  d.rerolls=d.settings.rerolls;
  chooseTheme(p,availableThemes(d));
 }
 function phase(d,name,now,ms=0){d.phase=name;d.startedAt=ms?now:0;d.deadline=ms?now+ms:0;}
 function review(p,now){
  const d=p.data;
  if(d.deferred.length)d.deck=shuffle(p,d.deck.concat(d.deferred));
  d.deferred=[];d.reviewStart=d.turnStart;phase(d,'review',now);
  updateReviewDeadline(p,now);
 }
 function updateReviewDeadline(p,now){
  const d=p.data;
  const latest=d.log.slice(d.turnStart).reduce((end,row)=>row.decisions&&Object.keys(row.decisions).length<p.playerCount-1?Math.max(end,row.until):end,0);
  d.deadline=latest>now?latest:0;
  d.startedAt=d.deadline?d.deadline-5000:0;
 }
 function next(p,now){
  const d=p.data;
  if(!d.deck.length){
   if(d.round===d.settings.rounds){finish(p);return;}
   d.round++;d.roundStart=d.log.length;d.deck=shuffle(p,seats(d.stock.length));d.voted=false;
  }
  d.rotations=d.rotations.slice();
  d.rotations[d.team]=(d.rotations[d.team]+1)%d.teams[d.team].length;
  d.team=(d.team+1)%d.teams.length;p.turn=d.teams[d.team][d.rotations[d.team]];
  d.turnId++;d.turnStart=d.log.length;d.passes=0;prepareTheme(p);phase(d,'ready',now);
 }
 function finish(p){
  const d=p.data,best=Math.max(...d.scores);
  p.winners=d.teams.filter((_,i)=>d.scores[i]===best).flat();p.status='finished';phase(d,'finished',0);
 }
 function actions(p,actor){
  const d=p.data,out=[];
  if(p.status!=='playing'||actor<0||actor>=p.playerCount)return out;
  function add(type,params={}){out.push({command:{type,step:d.revision,...params},visibility:'public'});}
  if(!d.shared&&actor!==p.turn&&['explain','overtime','review'].includes(d.phase)){
   for(let index=d.log.length-1;index>=d.turnStart;index--){
    const row=d.log[index];
    if(!row.decisions||Object.hasOwn(row.decisions,actor))continue;
    if(row.until<=d.startedAt||d.phase==='review'&&!d.deadline)continue;
    for(const type of ['protest','accept'])out.push({command:{type,index,turn:d.turnId},visibility:'public'});
   }
  }
  if(d.phase==='vote'){
   const voter=d.shared?d.voter:actor;
   if((!d.shared||actor===p.turn)&&!d.votes.some(v=>v.player===voter)){add('stop');add('keep');}
   return out;
  }
  if(d.phase==='review'){
   const latest=new Map();
   for(let i=d.reviewStart;i<d.log.length;i++)latest.set(d.log[i].card,i);
   for(let index=d.reviewStart;index<d.log.length;index++){
    const item=d.log[index];
    if(actor!==p.turn||!['guess','skip'].includes(item.kind))continue;
    if(latest.get(item.card)===index)add('correct',{index});
    if(d.settings.assign&&item.kind==='guess')for(const player of d.teams[item.team]){
     if(player!==item.speaker)add('assign',{index,player});
    }
    if(item.guesser>=0)add('assign',{index,player:-1});
   }
   if(!d.shared&&!d.deadline&&!d.deck.length&&!d.voted&&d.round!==d.settings.rounds)add('ballot');
   const pending=d.settings.assign&&d.log.slice(d.reviewStart).some(item=>
    item.kind==='guess'&&item.guesser<0&&d.teams[item.team].some(player=>player!==item.speaker));
   if(actor===p.turn&&!d.deadline&&!pending)add('next');
   return out;
  }
  if(actor!==p.turn)return out;
  if(d.phase==='ready'){
   if(d.settings.fixedTheme&&d.rerolls!==0&&availableThemes(d).length>1)add('reroll');
   add('ready');
  }
  if(d.phase==='explain'||d.phase==='overtime'){
   add('guess');add('end');
   if(d.phase==='explain'){
    if(d.settings.passes<=0||d.passes<d.settings.passes)add('skip');
   }
  }
  return out;
 }
 function transition(p,type,actor,turnEnded=false,roundEnded=false){
  p.data.revision++;
  return {position:p,events:[{type:'hat.'+type,actor,params:{round:p.data.round},visibility:{kind:'public'}}],turnEnded,roundEnded};
 }
 function reduce(previous,actor,c,context){
  const now=context.now;
  if(previous.data.deadline&&now>=previous.data.deadline)throw Error('HAT_TIME');
  if(!actions(previous,actor).some(({command:a})=>Object.keys(a).length===Object.keys(c).length&&Object.keys(a).every(k=>a[k]===c[k])))throw Error('HAT_STALE');
  const p=copyPosition(previous),d=p.data;
  let turnEnded=false,roundEnded=false;
  if(c.type==='protest'||c.type==='accept'){
   const row=editLog(d,c.index);
   if(now>=row.until)throw Error('HAT_TIME');
   row.decisions={...row.decisions,[actor]:c.type};
   if(d.phase==='review')updateReviewDeadline(p,now);
   // Independent votes must not invalidate another player's pending card command.
   return {position:p,events:[],turnEnded:false,roundEnded:false};
  }
  if(c.type==='ready')phase(d,'countdown',now,3000);
  else if(c.type==='reroll'){
   chooseTheme(p,availableThemes(d).filter(theme=>theme!==d.turnTheme));
   if(d.rerolls>0)d.rerolls--;
  }
  else if(['guess','skip'].includes(c.type)){
   const card=takeTop(d);
   d.log=d.log.concat({card,...(d.settings.fixedTheme?{theme:d.turnTheme}:{}),team:d.team,round:d.round,turn:d.turnId,speaker:p.turn,kind:c.type,guesser:-1,revealedAt:now,...(c.type==='guess'&&!d.shared?{until:now+5000,decisions:{}}:{})});
   if(c.type==='skip'){d.passes++;d.deferred=d.deferred.concat(card);}
   if(d.phase==='overtime'||!d.deck.length||d.settings.fixedTheme&&!inTurnTheme(d,d.deck[0])||d.settings.passes===-1&&c.type!=='guess')review(p,now);
  }else if(c.type==='end'){
   deferTop(d);review(p,now);
  }else if(c.type==='next'){
   const turn=d.log.slice(d.turnStart);
   const earned=Math.max(0,turn.reduce((sum,row)=>sum+(row.kind==='guess'?1:row.kind==='skip'?-1:0),0));
   d.scores=d.scores.slice();d.scores[d.team]+=earned;
   if(d.settings.assign){
    d.personalScores=d.personalScores.slice();
    d.personalScores[p.turn]+=earned;
    for(const row of turn)if(row.kind==='guess'&&row.guesser>=0)d.personalScores[row.guesser]++;
   }
   roundEnded=!d.deck.length;turnEnded=true;next(p,now);
  }else if(c.type==='correct'){
   const row=editLog(d,c.index);
   if(row.kind==='guess'){row.kind='skip';row.guesser=-1;d.deck=d.deck.concat(row.card);}
   else{row.kind='guess';d.deck=d.deck.filter(id=>id!==row.card);}
  }else if(c.type==='assign')editLog(d,c.index).guesser=c.player;
  else if(c.type==='ballot'){
   d.voted=true;d.votes=[];d.voter=0;phase(d,'vote',now,30000);
  }else{
   d.votes=d.votes.concat({player:d.shared?d.voter++:actor,stop:c.type==='stop'});
   const yes=d.votes.filter(v=>v.stop).length;
   if(yes>p.playerCount/2)finish(p);
   else if(d.votes.length-yes>=Math.ceil(p.playerCount/2))phase(d,'review',now);
  }
  return transition(p,c.type,actor,turnEnded,roundEnded);
 }
 function advance(previous,now){
  if(!previous.data.deadline||now<previous.data.deadline)return null;
  const p=copyPosition(previous),d=p.data;
  while(d.deadline&&now>=d.deadline){
   const at=d.deadline;
   if(d.phase==='countdown')phase(d,'explain',at,d.settings.seconds*1000);
   else if(d.phase==='explain'&&d.settings.extra)phase(d,'overtime',at,d.settings.extra*1000);
   else if(d.phase==='review')phase(d,'review',at);
   else if(d.phase==='vote')phase(d,'review',at);
   else{deferTop(d);review(p,at);}
  }
  return transition(p,'clock',null);
 }
 function project(p,viewer){
  const difficulty=word=>{const level=root.PlayroomWordPool.entry?.(word)?.[1];return level?{difficulty:level}:{};};
  const d=p.data,active=['explain','overtime'].includes(d.phase),card=active?d.stock[d.deck[0]]:null;
  // Only the explainer receives the already shuffled next draw, scoped to this turn.
  const next=viewer===p.turn&&d.phase==='explain'?d.stock[d.deck[1]]:null;
  const prepared=next&&(!d.settings.fixedTheme||inTurnTheme(d,d.deck[1]))?
   {word:next.word,...difficulty(next.word),theme:d.settings.fixedTheme?d.turnTheme:next.theme,afterSkip:d.settings.passes!==-1}:null;
  const publicRow=(row,i)=>({index:i,kind:row.kind,revealedAt:row.revealedAt??0,until:row.until??0,protested:Object.values(row.decisions||{}).includes('protest'),word:d.stock[row.card].word,...difficulty(d.stock[row.card].word),theme:row.theme??d.stock[row.card].theme,speaker:row.speaker,guesser:row.guesser,round:row.round,turn:row.turn});
  const start=d.phase==='finished'?0:d.phase==='review'?d.reviewStart:d.turnStart;
  const visibleTheme=d.settings.fixedTheme?d.turnTheme:card?.theme;
  const count=ids=>d.settings.fixedTheme?ids.reduce((n,id)=>n+Number(inTurnTheme(d,id)),0):ids.length;
  const deckCount=count(d.deck);
  return {...(d.teamNames?{teamNames:d.teamNames}:{}),personalScores:d.personalScores,singleTeam:d.singleTeam??(d.teams.length===1),prepared,phase:d.phase,round:d.round,turnId:d.turnId,teamIds:d.teamIds??d.teams.map((_,i)=>i),teams:d.teams,team:d.team,scores:d.scores,deadline:d.deadline,startedAt:d.startedAt,stockCount:Math.max(0,deckCount-(card?1:0)),remaining:deckCount+count(d.deferred),log:d.log.slice(start).map((r,i)=>publicRow(r,start+i)),word:card&&viewer===p.turn?card.word:'',...(card&&(viewer===p.turn||d.settings.topic)?difficulty(card.word):{}),cardTheme:card&&(viewer===p.turn||d.settings.topic)?visibleTheme:'',rerolls:d.rerolls??0,theme:d.settings.fixedTheme&&d.phase==='ready'&&(viewer===p.turn||d.settings.topic)?d.turnTheme:card&&d.settings.topic?visibleTheme:'',lengths:card&&d.settings.length?card.word.split(/\s+/).map(s=>s.length):[],assign:d.settings.assign,votes:d.votes,voter:d.shared?d.voter:-1};
 }
 const scores=p=>seats(p.playerCount).map(player=>p.data.scores[p.data.teams.findIndex(team=>team.includes(player))]);
 root.PlayroomPackDefinition={contractVersion:1,id:'shlyapa',rounds:true,minPlayers:2,maxPlayers:12,create,actions,reduce,advance,project,score:scores,
  validate(p){const d=p.data;return !!d&&p.playerCount>=2&&p.playerCount<=12&&d.teams.flat().length===p.playerCount&&d.teams[d.team].includes(p.turn)&&Array.isArray(d.deck)&&d.deck.every(id=>Number.isInteger(id)&&!!d.stock[id])&&['ready','countdown','explain','overtime','review','vote','finished'].includes(d.phase)&&Number.isSafeInteger(d.deadline)&&d.deadline>=0;},
  result(p){const values=scores(p);return {winners:p.winners,places:values.map(s=>1+p.data.scores.filter(v=>v>s).length),metrics:[{id:'points',values,order:'desc'}]};}
 };
})(globalThis);
