// @ts-check
/** @typedef {import('../sdk/contracts').Position} Position */
/** @typedef {import('../sdk/contracts').JSONValue} JSONValue */
/** @typedef {{id:string,text:string,actor:number,first?:boolean}} Guess */
/** @typedef {{mode:string,answerMode:string,sharedDevice?:boolean,tableChoice?:boolean,singleDeviceVoting?:boolean,difficulty:string,wordTheme:string,wordChanges:number,themeChanges:number,topicHint:boolean,confirmWhileDrawing:boolean,durationSeconds:number,preparationSeconds?:number,overtimeSeconds?:number,roundLimit:number,cycles:number,hostPlayer:number,stopQuorum:number,noErase:boolean,strokeBudget:number,firstBonus:boolean,lengthHint:boolean,guessLimit:number}} Settings */
/** @typedef {{recentWordIds?:number[],drawnWordIds?:number[],trainedArtists?:number[],phase:string,inkSurface?:'player'|'table',deadline:number,drawingStart:number,roundId:number,cycle:number,artist:number,remaining:number[],answer:string,answerTheme?:string,promptVisible?:boolean,wordRevision?:number,themeChangesUsed?:number,operations:JSONValue[],guesses:Guess[],attempts?:number[],teams?:number[],teamOrder?:number[],lastArtists?:number[],scores:number[],winner:number,accepted:string,manual:boolean,award:number,ready?:number[],voteClosed?:boolean,acceptedGuessId?:string,alternateVotes?:{player:number,guessId:string}[],alternateWinner?:number,protests:number[],protested:boolean,stopVotes:number[],stopAgainst:number[],voteDeadline:number,stopRequested:boolean,settings:Settings}} Data */
/** @typedef {Position & {data:Data}} State */
const preparationSeconds=15;
const drawingCountdownMs=3000;
const overtimeSeconds=30;
/** @param {number} value @param {number} maximum */
function validTimer(value,maximum){return Number.isInteger(value)&&value>=0&&value<=maximum&&value%5===0;}
/** @param {Data} d @param {number} now @param {number} seconds */
function phaseDeadline(d,now,seconds){return d.settings.tableChoice&&d.phase==='prepare'||oral(d)||seconds===0?0:now+seconds*1000;}
const wordPool=(/** @type {typeof globalThis & {
 PlayroomWordPool:{entry?(word:string):readonly [string,'easy'|'medium'|'hard',readonly string[]]|undefined,migrateThemes(value:string):string,words(filters:{theme:string,difficulty:string}):readonly string[]}
}} */(globalThis)).PlayroomWordPool;
/** @param {Position} p @returns {State} */
function state(p){return /** @type {State} */ (p);}
/** @param {number} count */
function quorum(count){return SDK.voteThreshold(count);}
/** @param {string} text */
function normal(text){return text.normalize('NFC').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
/** @param {State} p @param {number} length */
function random(p,length){p.rng=(Math.imul(p.rng||0,1664525)+1013904223)>>>0;return p.rng%length;}
/** @param {State} p @param {number[]} pool */
function pick(p,pool){return pool[random(p,pool.length)];}
/** @param {Settings} settings */
function wordChoices(settings,themeOnly=''){
 const themes=themeOnly?[themeOnly]:(settings.wordTheme??'general').split(',');
 const difficulties=(settings.difficulty??'easy').split(',');
 // A shared entry gets one chance in the draw even if several chosen themes include it.
 const words=new Map();
 for(const theme of [...themes.filter(theme=>theme!=='general'),...themes.filter(theme=>theme==='general')]){
  for(const difficulty of difficulties)for(const word of wordPool.words({theme,difficulty})){
   if(!words.has(word))words.set(word,theme);
  }
 }
 return Array.from(words);
}
/** @param {Settings} settings */
function validWordOptions(settings){
 const themes=settings.wordTheme.split(','),levels=settings.difficulty.split(',');
 return [settings.wordChanges,settings.themeChanges].every(limit=>[-1,0,1,3,5,10].includes(limit))&&new Set(themes).size===themes.length&&
  new Set(levels).size===levels.length&&themes.every(theme=>levels.every(difficulty=>wordPool.words({theme,difficulty}).length>=2));
}
/** @param {State} p @param {string} [theme] */
function assignWord(p,theme){
 const d=p.data,list=wordChoices(d.settings,theme).filter(([word])=>!theme||word.toUpperCase()!==d.answer);
 const seen=new Set([...(d.recentWordIds||[]),...(d.drawnWordIds||[])]);
 const index=globalThis.PlayroomRecentDraw.pick(()=>random(p,list.length),i=>list[i][0],seen);
 const [word,category]=list[index];
 d.drawnWordIds=[...(d.drawnWordIds||[]).slice(-127),globalThis.PlayroomRecentDraw.id(word)];
 d.answer=word.toUpperCase();d.answerTheme=category;
}
/** @param {Data} d */
function otherThemes(d){
 return (d.settings.wordTheme??'general').split(',').filter(theme=>theme!==(d.answerTheme??'general'));
}
// Undefined means the option is off. -1 is unlimited and zero is an exhausted limit.
/** @param {Data} d @param {boolean} [theme] */
function promptChangesRemaining(d,theme=false){
 const cap=(theme?d.settings.themeChanges:d.settings.wordChanges)??0;
 if(!cap||theme&&!otherThemes(d).length)return undefined;
 const themeUses=d.themeChangesUsed??0;
 const used=theme?themeUses:(d.wordRevision??0)-themeUses;
 return cap<0?-1:Math.max(0,cap-used);
}
/** @param {Data} d @param {number} actor */
function canChangePrompt(d,actor,theme=false){
 return actor===d.artist&&d.phase==='prepare'&&!!promptChangesRemaining(d,theme);
}
/** @param {number} n */
function players(n){return Array.from({length:n},(_,i)=>i);}
/** @param {State} p @param {number} artist @param {number} now */
function startRound(p,artist,now){const d=p.data;if(d.teams){d.lastArtists=(d.lastArtists||[]).slice();d.lastArtists[d.teams[artist]]=artist;}d.roundId++;delete d.inkSurface;d.artist=artist;p.turn=artist;d.remaining=d.remaining.filter(v=>v!==artist);d.phase=d.trainedArtists?.includes(artist)?'prepare':'tools';d.deadline=d.phase==='tools'?0:phaseDeadline(d,now,d.settings.preparationSeconds??preparationSeconds);d.drawingStart=d.deadline;d.wordRevision=0;d.themeChangesUsed=0;d.promptVisible=false;assignWord(p);d.operations=[];d.guesses=[];d.attempts=players(p.playerCount).map(()=>0);d.winner=-1;d.accepted='';d.manual=false;d.award=0;d.ready=[];d.voteClosed=false;d.acceptedGuessId='';d.alternateVotes=[];d.alternateWinner=-1;d.protests=[];d.protested=false;}
/** @param {Data} d */
function alternateTallies(d){
 const votes=new Map();
 for(const vote of d.alternateVotes||[])votes.set(vote.guessId,(votes.get(vote.guessId)||0)+1);
 const noAnswer=d.protests.length-(d.alternateVotes?.length||0);
 if(noAnswer>0)votes.set('',noAnswer);
 return votes;
}
/** @param {State} p @param {number} now */
function closeRoundVote(p,now){
 const d=p.data;
 d.ready=roundVoters(p).filter(player=>!d.protests.includes(player));
 if(d.protested){
  const votes=alternateTallies(d);
  const choice=d.guesses.find(guess=>(votes.get(guess.id)||0)>roundVoters(p).length/2);
  if(choice){
   d.alternateWinner=choice.actor;
   d.accepted=choice.text;
   d.scores=d.scores.slice();
   d.scores[choice.actor]++;
   if(d.winner<0)d.scores[d.artist]--;
  }else if(d.winner<0){
   d.protested=false;
  }
 }
 d.voteClosed=true;
 d.deadline=now+3000;
}
/** @param {State} p @param {number} winner @param {string} accepted @param {boolean} manual @param {number} now */
function endRound(p,winner,accepted,manual,now,guessId=''){
 const d=p.data;
 d.phase='result';d.deadline=now+12000;d.winner=winner;d.accepted=accepted;d.manual=manual;d.acceptedGuessId=guessId;
 d.award=winner<0?0:1+(d.settings.firstBonus&&guessId&&d.guesses.some(g=>g.id===guessId&&g.first)?1:0);
 if(winner>=0){d.scores=d.scores.slice();d.scores[winner]+=d.award;d.scores[d.artist]++;}
 if(!manual||roundVoters(p).length===0)closeRoundVote(p,now);
}
/** @param {Data} d */
function teamScores(d){return d.teams?d.teams.map(team=>d.scores.reduce((sum,n,i)=>sum+(d.teams?.[i]===team?n:0),0)):d.scores;}
/** @param {State} p */
function finish(p){p.status='finished';p.data.phase='finished';const values=teamScores(p.data),best=Math.max(...values);p.winners=players(p.playerCount).filter(i=>values[i]===best);}
/** @param {State} p @param {number} now */
function nextRound(p,now){const d=p.data,s=d.settings;if(s.mode==='turns'){
 if(!d.remaining.length){if(d.stopRequested||d.cycle>=s.cycles){finish(p);return;}d.cycle++;d.remaining=players(p.playerCount);}
 if(d.teams){
  const order=d.teamOrder||[...new Set(d.teams)],previous=order.indexOf(d.teams[d.artist]);
  for(let step=1;step<=order.length;step++){
   const team=order[(previous+step)%order.length],members=d.remaining.filter(i=>d.teams?.[i]===team);
   if(members.length){startRound(p,members[0],now);return;}
  }
 }
 const artist=d.protested&&(d.alternateWinner??-1)<0?pick(p,d.remaining):d.remaining[0];startRound(p,artist,now);
 }else{if(d.stopRequested||(s.roundLimit>0&&d.roundId>=s.roundLimit)){finish(p);return;}const pool=players(p.playerCount).filter(i=>i!==d.artist);const winner=d.protested?d.alternateWinner??-1:d.winner;if(d.teams){
  const others=[...new Set(pool.map(i=>d.teams[i]))].filter(id=>id!==d.teams[d.artist]);
  const team=winner>=0?d.teams[winner]:others.length?pick(p,others):d.teams[d.artist];
  const members=players(p.playerCount).filter(i=>d.teams[i]===team),last=d.lastArtists?.[team]??-1;
  startRound(p,members[(members.indexOf(last)+1)%members.length],now);
 }else startRound(p,winner>=0?winner:pick(p,pool),now);}}
/** @param {Data} d */
function oral(d){return d.settings.answerMode==='oral';}
/** @param {Data} d @param {number} now */
function beginDrawing(d,now){d.phase='drawing';d.drawingStart=now;d.deadline=now+d.settings.durationSeconds*1000;}
/** @param {Data} d @param {number} actor */
function canGiveUp(d,actor){return actor===d.artist&&(d.phase==='guessing'||oral(d)&&d.phase==='drawing');}
/** @param {State} p @param {number} winner @param {number} now */
function completeOralRound(p,winner,now){
 endRound(p,winner,winner>=0?'Устный ответ':'',false,now);
 // The artist advances after everyone has had time to read the shared result.
 p.data.deadline=0;
}
/** @param {Data} d @param {number} actor */
function canConfirm(d,actor){return actor===d.artist&&(d.phase==='guessing'||d.phase==='drawing'&&(oral(d)||d.settings.confirmWhileDrawing===true));}
/** @param {Data} d @param {number} actor */
function canAward(d,actor){return canConfirm(d,actor);}
/** @param {Data} d @param {number} actor */
function canGuess(d,actor){return d.settings.answerMode!=='oral'&&(!d.settings.guessLimit||(d.attempts?.[actor]??0)<d.settings.guessLimit);}
/** @param {State} p @param {number} actor */
function eligible(p,actor){return actor!==p.data.artist&&actor!==p.data.winner;}
/** @param {State} p */
function roundVoters(p){return players(p.playerCount).filter(player=>eligible(p,player));}
/** @param {State} p @param {number} actor @param {string} type */
function command(p,actor,type){const {roundId,wordRevision}=p.data;return {type,roundId,...(wordRevision?{wordRevision}:{})};}
/** @type {import('../sdk/contracts').Definition} */
const definition={
 contractVersion:1,rounds:true,id:'kalyakodil',minPlayers:2,maxPlayers:12,
 create(o){const raw=/** @type {{[key:string]:JSONValue}} */(o.options||{}),s={mode:String(raw.endMode??raw.roundMode??'rounds'),answerMode:raw.mode==='pass'?'oral':String(raw.answerMode||'named'),sharedDevice:raw.mode==='pass',tableChoice:raw.drawingTableChoice===true,singleDeviceVoting:raw.mode==='pass'||raw.singleDeviceVoting===true,difficulty:String(raw.difficulty??'easy,medium'),wordTheme:wordPool.migrateThemes(String(raw.wordTheme??'general')),wordChanges:Number(raw.wordChanges??5),themeChanges:Number(raw.themeChanges??5),topicHint:String(raw.topicHint??true)==='true',confirmWhileDrawing:String(raw.confirmWhileDrawing??true)==='true',durationSeconds:Number(raw.durationSeconds??60),preparationSeconds:Number(raw.preparationSeconds??preparationSeconds),overtimeSeconds:Number(raw.overtimeSeconds??0),roundLimit:Number(raw.roundLimit??0),cycles:Number(raw.cycles??2),hostPlayer:Number(raw.hostPlayer??o.hostPlayer??0),stopQuorum:quorum(o.playerCount),noErase:raw.noErase===true||raw.noErase==='true',strokeBudget:Number(raw.strokeBudget??0),firstBonus:String(raw.firstBonus??true)==='true',lengthHint:String(raw.lengthHint??true)==='true',guessLimit:Number(raw.guessLimit??0)};
 if(s.answerMode==='oral')Object.assign(s,{confirmWhileDrawing:true,preparationSeconds:0,overtimeSeconds:0,guessLimit:0,firstBonus:false});
 if(s.wordTheme.split(',').length===1)s.themeChanges=0;
 if(!['anonymous','named','oral'].includes(s.answerMode)||!['rounds','turns'].includes(s.mode)||!validWordOptions(s)||!validTimer(s.preparationSeconds,30)||!validTimer(s.overtimeSeconds,60)||!Number.isInteger(s.durationSeconds)||s.durationSeconds<30||s.durationSeconds>180||s.durationSeconds%10!==0||![0,3,5,10].includes(s.guessLimit)||![0,10,20,30].includes(s.roundLimit)||!Number.isInteger(s.cycles)||s.cycles<2||s.cycles>5||!Number.isInteger(s.hostPlayer)||s.hostPlayer< -1||s.hostPlayer>=o.playerCount||!Number.isInteger(s.stopQuorum)||s.stopQuorum<1||s.stopQuorum>o.playerCount||![0,10,20,30].includes(s.strokeBudget))throw Error('KALY_OPTIONS');
 const now=Number(raw.now??o.now??0);if(!Number.isSafeInteger(now)||now<0)throw Error('KALY_TIME');
 const p=/** @type {State} */({playerCount:o.playerCount,turn:o.firstPlayer,status:'playing',winners:[],rng:o.rng,data:{recentWordIds:Array.isArray(raw.recentWordIds)?raw.recentWordIds:[],phase:'prepare',deadline:0,drawingStart:0,roundId:0,cycle:1,artist:o.firstPlayer,remaining:players(o.playerCount),answer:'',operations:[],guesses:[],scores:players(o.playerCount).map(()=>0),winner:-1,accepted:'',manual:false,award:0,protests:[],protested:false,stopVotes:[],stopAgainst:[],voteDeadline:0,stopRequested:false,settings:s}});
 if(o.preset==='teams'){
  if(raw.teamNames)p.data.teamNames=raw.teamNames;
  const assigned=raw.teamIndices,seats=raw.seatIndices;
  p.data.teams=players(o.playerCount).map(i=>Array.isArray(assigned)?Number(assigned[i]):Number(Array.isArray(seats)?seats[i]:i)%2);
  const present=[...new Set(p.data.teams)];
  p.data.teamOrder=[...new Set([...(Array.isArray(raw.teamOrder)?raw.teamOrder:[]),...present])].filter(id=>present.includes(id));
  p.data.lastArtists=Array(8).fill(-1);
  if(p.data.teams.some(id=>!Number.isInteger(id)||id<0||id>7))throw Error('KALY_TEAMS');
 }
 startRound(p,o.firstPlayer,now);return p;},
 validate(p){const d=state(p).data;return (!d.stopAgainst||Array.isArray(d.stopAgainst)&&new Set(d.stopAgainst).size===d.stopAgainst.length&&d.stopAgainst.every(i=>Number.isInteger(i)&&i>=0&&i<p.playerCount&&!d.stopVotes.includes(i)))&&p.playerCount>=2&&p.playerCount<=12&&!!d&&['tools','prepare','countdown','drawing','guessing','result','finished'].includes(d.phase)&&Number.isSafeInteger(d.deadline)&&d.deadline>=0&&Number.isInteger(d.artist)&&d.artist>=0&&d.artist<p.playerCount&&d.artist===p.turn&&typeof d.answer==='string'&&d.answer.length>0&&Array.isArray(d.scores)&&d.scores.length===p.playerCount&&d.scores.every(Number.isInteger)&&Array.isArray(d.operations)&&d.operations.length<=4096&&Array.isArray(d.guesses)&&d.guesses.length<=200&&d.guesses.every(g=>typeof g.text==='string'&&g.text.length<=80&&g.actor>=0&&g.actor<p.playerCount)&&Array.isArray(d.remaining)&&new Set(d.remaining).size===d.remaining.length&&d.remaining.every(i=>Number.isInteger(i)&&i>=0&&i<p.playerCount)&&Array.isArray(d.stopVotes)&&new Set(d.stopVotes).size===d.stopVotes.length&&d.stopVotes.every(i=>i>=0&&i<p.playerCount)&&Array.isArray(d.protests)&&new Set(d.protests).size===d.protests.length&&d.protests.every(i=>i>=0&&i<p.playerCount&&eligible(state(p),i))&&!!d.settings&&Number.isInteger(d.roundId)&&d.roundId>=1&&d.settings.stopQuorum>=1&&d.settings.stopQuorum<=p.playerCount&&d.winner>=-1&&d.winner<p.playerCount;},
 actions(position,actor){const p=state(position),d=p.data;if(p.status!=='playing')return [];const out=[];
 if(!(d.settings.singleDeviceVoting??d.settings.sharedDevice)&&!d.stopRequested&&!d.stopVotes.includes(actor))out.push({command:command(p,actor,'stop'),visibility:/** @type {'public'} */('public')});
 if(!(d.settings.singleDeviceVoting??d.settings.sharedDevice)&&!d.stopRequested&&d.voteDeadline>0&&!(d.stopAgainst||[]).includes(actor))out.push({command:command(p,actor,'vote-no'),visibility:/** @type {'public'} */('public')});
 if(canChangePrompt(d,actor))out.push({command:command(p,actor,'change-word'),visibility:/** @type {'private'} */('private')});
 if(canChangePrompt(d,actor,true))out.push({command:command(p,actor,'change-theme'),visibility:/** @type {'private'} */('private')});
 if(d.phase==='tools'&&actor===d.artist)for(const type of ['finish-tools','defer-tools'])out.push({command:command(p,actor,type),visibility:/** @type {'private'} */('private')});
 if(d.phase==='prepare'&&actor===d.artist)for(const surface of d.settings.tableChoice?['player','table']:[null])out.push({command:{...command(p,actor,'begin-drawing'),...(surface?{inkSurface:surface}:{})},visibility:/** @type {'private'} */('private')});
 if(oral(d)&&d.phase==='drawing'&&actor===d.artist)out.push({command:command(p,actor,d.promptVisible?'hide-word':'peek-word'),visibility:/** @type {'private'} */('private')});
 if(canGiveUp(d,actor))out.push({command:command(p,actor,'give-up'),visibility:/** @type {'private'} */('private')});
 if(canAward(d,actor))for(const player of players(p.playerCount).filter(i=>i!==d.artist))out.push({command:{...command(p,actor,'award'),player},visibility:/** @type {'public'} */('public')});
 if(canConfirm(d,actor)&&d.settings.answerMode!=='oral')for(const g of d.guesses)out.push({command:{...command(p,actor,'confirm'),guessId:g.id},visibility:/** @type {'private'} */('private')});
 if(oral(d)&&d.phase==='result'&&actor===d.artist)out.push({command:command(p,actor,'round-ready'),visibility:/** @type {'private'} */('private')});
 if(d.phase==='result'&&!d.voteClosed&&actor>=0&&eligible(p,actor))out.push({command:command(p,actor,'round-ready'),visibility:/** @type {'public'} */('public')});
 if(d.phase==='result'&&!d.voteClosed&&d.manual&&actor>=0&&eligible(p,actor)){
  out.push({command:command(p,actor,'protest'),visibility:/** @type {'public'} */('public')});
  const alternatives=d.guesses.filter(guess=>guess.id!==d.acceptedGuessId&&guess.actor!==actor);
  for(const guess of alternatives)out.push({command:{...command(p,actor,'round-protest-choice'),guessId:guess.id},visibility:/** @type {'private'} */('private')});
  if(d.alternateVotes?.some(vote=>vote.player===actor))out.push({command:{...command(p,actor,'round-protest-choice'),guessId:''},visibility:/** @type {'private'} */('private')});
 }
 return out;},
 inputs(position,actor){const p=state(position),d=p.data;if(p.status!=='playing')return [];
 if(d.phase==='drawing'&&actor===d.artist&&d.operations.length<4096)return [{command:{...command(p,actor,'draw'),...(d.inkSurface?{inkSurface:d.inkSurface}:{})},visibility:'public',fields:{operation:{kind:'ink',batch:true}}}];
 if(d.phase==='drawing'&&actor!==d.artist&&canGuess(d,actor))return [{command:command(p,actor,'guess'),visibility:'private',fields:{text:{kind:'text',maxLength:80}}}];return [];},
 reduce(position,actor,c,context){
 // The SDK can retain prior positions for history. Copy only collections that
 // this command writes; committed ink operations and guesses are immutable.
 const previous=state(position),p={...previous,data:{...previous.data}},d=p.data,now=context.now;
 let turnEnded=false,roundEnded=false;
 if(c.roundId!==d.roundId||(c.wordRevision??0)!==(d.wordRevision??0))throw Error('KALY_STALE');
 if((d.settings.singleDeviceVoting??d.settings.sharedDevice)&&(c.type==='vote-no'||c.type==='stop'))throw Error('KALY_VOTE');
 if(c.type==='vote-no'){if(d.stopRequested||!d.voteDeadline||(d.stopAgainst||[]).includes(actor))throw Error('KALY_VOTE');d.stopVotes=d.stopVotes.filter(v=>v!==actor);d.stopAgainst=[...(d.stopAgainst||[]),actor];}
 else if(c.type==='stop'){if(d.stopRequested||d.stopVotes.includes(actor))throw Error('KALY_DUPLICATE');if(d.voteDeadline===0){d.voteDeadline=now+30000;d.stopAgainst=[];}d.stopAgainst=(d.stopAgainst||[]).filter(v=>v!==actor);d.stopVotes=[...d.stopVotes,actor];d.stopRequested=d.stopVotes.length>=d.settings.stopQuorum;}
 else if(c.type==='change-word'||c.type==='change-theme'){
  const changesTheme=c.type==='change-theme';
  if(!canChangePrompt(d,actor,changesTheme))throw Error('KALY_CHANGE_WORD');
  const themes=changesTheme?otherThemes(d):[];
  assignWord(p,changesTheme?themes[random(p,themes.length)]:d.answerTheme??'general');
  if(changesTheme)d.themeChangesUsed=(d.themeChangesUsed??0)+1;
  d.wordRevision=(d.wordRevision??0)+1;
  d.phase='prepare';d.deadline=phaseDeadline(d,now,d.settings.preparationSeconds??preparationSeconds);d.drawingStart=d.deadline;
  d.operations=[];d.guesses=[];d.attempts=players(p.playerCount).map(()=>0);
 }
 else if(c.type==='finish-tools'||c.type==='defer-tools'){
  if(d.phase!=='tools'||actor!==d.artist)throw Error('KALY_ARTIST');
  if(c.type==='finish-tools')d.trainedArtists=[...(d.trainedArtists||[]),actor];
  d.phase='prepare';d.deadline=phaseDeadline(d,now,d.settings.preparationSeconds??preparationSeconds);
  d.drawingStart=d.deadline;
 }
 else if(c.type==='begin-drawing'){
  if(d.phase!=='prepare'||actor!==d.artist)throw Error('KALY_ARTIST');
  if(d.settings.tableChoice){if(c.inkSurface!=='player'&&c.inkSurface!=='table')throw Error('KALY_SURFACE');d.inkSurface=c.inkSurface;}
  if(oral(d)){
   d.phase='countdown';
   d.deadline=now+drawingCountdownMs;
   d.drawingStart=d.deadline;
  }else beginDrawing(d,now);
 }
 else if(c.type==='peek-word'||c.type==='hide-word'){
  if(!oral(d)||d.phase!=='drawing'||actor!==d.artist||!!d.promptVisible!==(c.type==='hide-word'))throw Error('KALY_ARTIST');
  d.promptVisible=c.type==='peek-word';
 }
 else if(c.type==='give-up'){
  if(!canGiveUp(d,actor))throw Error('KALY_ARTIST');
  if(oral(d))completeOralRound(p,-1,now);else endRound(p,-1,'',true,now);
 }
 else if(c.type==='draw'){if(d.phase!=='drawing'||actor!==d.artist)throw Error('KALY_DRAW');const operation=c.operation;
  if(!operation||typeof operation!=='object'||Array.isArray(operation))throw Error('KALY_INK');
  const operations=operation.kind==='batch'?operation.strokes:[operation];
  if(!Array.isArray(operations)||!operations.length||operations.length>8||d.operations.length+operations.length>4096)throw Error('KALY_INK');
  const ids=new Set(d.operations.map(o=>o&&typeof o==='object'&&!Array.isArray(o)?o.id:null));
  let strokeCount=0;
  for(const ink of operations){
   if(!ink||typeof ink!=='object'||Array.isArray(ink)||operation.kind==='batch'&&ink.kind!=='stroke')throw Error('KALY_INK');
   if(ink.kind==='stroke')strokeCount++;
   if(d.settings.noErase&&ink.kind==='clear')throw Error('KALY_NO_ERASE');
   if(ids.has(ink.id))throw Error('KALY_DUPLICATE_INK');ids.add(ink.id);
  }
  if(strokeCount&&d.settings.strokeBudget>0&&d.operations.filter(o=>o&&typeof o==='object'&&!Array.isArray(o)&&o.kind==='stroke').length+strokeCount>d.settings.strokeBudget)throw Error('KALY_STROKE_BUDGET');
  d.operations=[...d.operations,...operations];}
 else if(c.type==='guess'){if(d.phase!=='drawing'||actor===d.artist||!canGuess(d,actor)||typeof c.text!=='string'||!normal(c.text))throw Error('KALY_GUESS');// Track attempts independently of the bounded public transcript.
 const attempts=d.attempts=d.attempts?.slice()??players(p.playerCount).map(i=>d.guesses.filter(g=>g.actor===i).length);
 const sequence=attempts.reduce((sum,n)=>sum+n,0),number=++attempts[actor];
 const guess={id:'g'+d.roundId+(d.wordRevision?'-w'+d.wordRevision:'')+'-'+sequence,text:c.text.trim().toUpperCase(),actor,first:number===1};d.guesses=[...d.guesses.slice(-199),guess];if(normal(c.text)===normal(d.answer))endRound(p,actor,guess.text,false,now,guess.id);}
 else if(c.type==='award'){if(!canAward(d,actor)||!Number.isInteger(c.player)||Number(c.player)<0||Number(c.player)>=p.playerCount||c.player===d.artist)throw Error('KALY_AWARD');if(oral(d))completeOralRound(p,Number(c.player),now);else endRound(p,Number(c.player),'Устный ответ',true,now);}
 else if(c.type==='confirm'){if(!canConfirm(d,actor)||d.settings.answerMode==='oral')throw Error('KALY_CONFIRM');const g=d.guesses.find(g=>g.id===c.guessId);if(!g)throw Error('KALY_GUESS_ID');endRound(p,g.actor,g.text,true,now,g.id);}
 else if(c.type==='round-ready'&&oral(d)){
  if(d.phase!=='result'||actor!==d.artist)throw Error('KALY_ROUND_VOTE');
  turnEnded=true;
  roundEnded=d.settings.mode==='rounds'||d.remaining.length===0;
  nextRound(p,now);
 }
 else if(c.type==='protest'||c.type==='round-ready'||c.type==='round-protest-choice'){
  if(d.phase!=='result'||d.voteClosed||!eligible(p,actor))throw Error('KALY_ROUND_VOTE');
  const ready=d.ready||[];
  const alternates=(d.alternateVotes||[]).filter(vote=>vote.player!==actor);
  if(c.type==='round-ready'){
   d.ready=ready.includes(actor)?ready.filter(player=>player!==actor):[...ready,actor];
   d.protests=d.protests.filter(player=>player!==actor);
  }else{
   if(!d.manual||!eligible(p,actor))throw Error('KALY_PROTEST');
   const voting=d.protests.includes(actor);
   if(c.type==='protest'){
    d.protests=voting?d.protests.filter(player=>player!==actor):[...d.protests,actor];
   }else{
    if(c.guessId===''){
     if(!voting)throw Error('KALY_PROTEST_CHOICE');
    }else{
     const guess=d.guesses.find(candidate=>candidate.id===c.guessId&&candidate.id!==d.acceptedGuessId&&candidate.actor!==actor);
     if(!guess)throw Error('KALY_PROTEST_CHOICE');
     alternates.push({player:actor,guessId:guess.id});
     if(!voting)d.protests=[...d.protests,actor];
    }
   }
   d.ready=ready.filter(player=>player!==actor);
  }
  d.alternateVotes=alternates;
  const voters=roundVoters(p);
  const overturned=d.protests.length>=quorum(voters.length);
  if(overturned!==d.protested){
   const restore=overturned?-1:1;
   if(d.winner>=0){
    d.scores=d.scores.slice();
    d.scores[d.winner]+=restore*d.award;
    d.scores[d.artist]+=2*restore;
   }
   d.protested=overturned;
  }
  if(voters.every(player=>d.ready?.includes(player))||voters.every(player=>d.protests.includes(player)))closeRoundVote(p,now);
 }
 else throw Error('KALY_COMMAND');
 return {position:p,events:[{type:c.type==='change-word'||c.type==='change-theme'?'kaly.prompt-changed':c.type==='draw'?'kaly.ink':c.type==='peek-word'||c.type==='hide-word'?'kaly.prompt-visibility':'kaly.changed',actor:null,params:{phase:d.phase,roundId:d.roundId},visibility:{kind:'public'}}],turnEnded,roundEnded};},
 advance(position,now){
 const previous=state(position),current=previous.data;
 if(previous.status==='finished')return null;
 const voteExpired=current.voteDeadline>0&&!current.stopRequested&&now>=current.voteDeadline;
 if((current.deadline===0||now<current.deadline)&&!voteExpired)return null;
 const p={...previous,data:{...current}},d=p.data;
 if(voteExpired){d.stopVotes=[];d.stopAgainst=[];d.voteDeadline=0;}
 let transitions=0,turnEnded=false,roundEnded=false;
 while(p.status==='playing'&&d.deadline>0&&now>=d.deadline){const at=d.deadline;if(++transitions>10000)throw Error('KALY_CLOCK_LIMIT');if(d.phase==='prepare'||d.phase==='countdown'){beginDrawing(d,at);}else if(d.phase==='drawing'){d.phase='guessing';d.promptVisible=false;d.deadline=phaseDeadline(d,at,d.settings.overtimeSeconds??overtimeSeconds);}else if(d.phase==='guessing')endRound(p,-1,'',false,at);else if(!d.voteClosed)closeRoundVote(p,at);else{turnEnded=true;roundEnded=d.settings.mode==='rounds'||d.remaining.length===0;nextRound(p,at);break;}}
 return {position:p,events:[{type:'kaly.clock',actor:null,params:{phase:d.phase,roundId:d.roundId},visibility:{kind:'public'}}],turnEnded,roundEnded};},
 project(position,viewer){const p=state(position),d=p.data;
 const maySeeHints=viewer===d.artist||['drawing','guessing','result'].includes(d.phase);
 const wordChanges=promptChangesRemaining(d),themeChanges=promptChangesRemaining(d,true);
 const topicHint=(viewer===d.artist&&(!oral(d)||d.phase==='prepare')||maySeeHints&&d.settings.topicHint)?d.answerTheme??'general':'';
 const topicDifficulty=topicHint?wordPool.entry?.(d.answer)?.[1]:undefined;
 return {phase:d.phase,...(viewer===d.artist&&d.inkSurface==='table'&&d.phase==='drawing'?{personalDrawingWord:d.answer}:{}),deadline:d.deadline,phaseStartedAt:Math.max(0,d.deadline-(d.phase==='countdown'?drawingCountdownMs:d.phase==='prepare'?(d.settings.preparationSeconds??preparationSeconds)*1000:d.phase==='drawing'?d.settings.durationSeconds*1000:d.phase==='guessing'?(d.settings.overtimeSeconds??overtimeSeconds)*1000:d.voteClosed?3000:12000)),roundId:d.roundId,wordRevision:d.wordRevision??0,...(viewer===d.artist&&d.phase==='prepare'?{
 rerolls:{...(wordChanges===undefined?{}:{word:wordChanges}),...(themeChanges===undefined?{}:{theme:themeChanges})}
 }:{}),topicHint,...(topicDifficulty?{topicDifficulty}:{}),cycle:d.cycle,artist:d.artist,wordLength:maySeeHints&&d.settings.lengthHint?(d.answer.match(/[а-яё0-9]/gi)||[]).length:0,wordLengths:maySeeHints&&d.settings.lengthHint?normal(d.answer).split(' ').filter(Boolean).map(word=>Array.from(word).length):[],answer:viewer===d.artist&&(!oral(d)||d.phase==='prepare'||d.phase==='drawing'&&d.promptVisible)||d.phase==='result'||p.status==='finished'&&!d.settings.sharedDevice?d.answer:'',operations:d.operations,strokeRemaining:d.settings.strokeBudget===0?null:Math.max(0,d.settings.strokeBudget-d.operations.filter(o=>o&&typeof o==='object'&&!Array.isArray(o)&&o.kind==='stroke').length),guesses:d.guesses.map(g=>{const entry=/** @type {{[key:string]:JSONValue}} */({id:g.id,text:g.text});if(d.settings.answerMode==='named')entry.player=g.actor;return entry;}),scores:teamScores(d),...(d.teams?{...(d.teamNames?{teamNames:d.teamNames}:{}),teams:d.teams}:{}),winner:d.phase==='result'||p.status==='finished'?d.voteClosed&&d.protested?(d.alternateWinner??-1):d.winner:-1,accepted:d.voteClosed&&d.protested&&(d.alternateWinner??-1)<0?'':d.accepted,manual:d.manual,ready:d.ready||[],alternateGuess:d.alternateVotes?.find(vote=>vote.player===viewer)?.guessId||'',alternateTallies:Array.from(alternateTallies(d),([id,count])=>({id,count})),voterCount:roundVoters(p).length,voteClosed:!!d.voteClosed,scoreChanges:d.voteClosed?(d.protested?[{player:d.artist,value:-1},...((d.alternateWinner??-1)>=0?[{player:d.alternateWinner,value:1}]:[])]:d.winner>=0?[{player:d.artist,value:1},{player:d.winner,value:d.award}]:[]):[],protests:d.protests,protested:d.protested,protestRequired:quorum(roundVoters(p).length),stopVotes:d.stopVotes,stopAgainst:d.stopAgainst||[],voteDeadline:d.voteDeadline,stopRequested:d.stopRequested,settings:d.settings,remaining:d.remaining};},
 score(position){return state(position).data.scores;},
 result(position){const d=state(position).data,values=teamScores(d),ranking=d.teams?values.filter((_,i)=>d.teams?.indexOf(d.teams[i])===i):values;return {winners:position.winners,places:values.map(score=>1+ranking.filter(v=>v>score).length),metrics:[{id:'points',values,order:'desc'}]};}
};
globalThis.PlayroomPackDefinition=definition;
