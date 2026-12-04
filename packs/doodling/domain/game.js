'use strict';
const gridSizes=[12,16,20,25],MAX_OPERATIONS=160,MAX_POINTS=3072,INK_TAIL_MS=650;
const normal=text=>text.normalize('NFC').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const seats=n=>Array.from({length:n},(_,i)=>i);
const clone=p=>({...p,data:{...p.data}});
const phase=(d,name,now,milliseconds=0)=>{d.phase=name;d.startedAt=now;d.deadline=milliseconds?now+milliseconds:0;};
const command=(d,type,extra)=>({type,roundId:d.roundId,wordRevision:d.index,...extra});
const choice=(command,visibility='private')=>({command,visibility});
const result=(position,type,flags={})=>({position,events:[{type:'doodling.'+type,actor:null,params:{phase:position.data.phase,roundId:position.data.roundId},visibility:{kind:'public'}}],...flags});
function eligibleWords({wordTheme='general',difficulty='easy'}){
 const pool=globalThis.PlayroomWordPool;
 const themes=pool.migrateThemes(wordTheme).split(','),levels=difficulty.split(',');
 // Keep words and phrases made of words, including hyphenated compounds.
 return [...new Set(themes.flatMap(theme=>levels.flatMap(level=>pool.words({theme,difficulty:level})))
  .filter(word=>/^\p{L}+(?:[ -]\p{L}+)*$/u.test(word)))];
}
function wordList(p){
 const words=eligibleWords(p.data.settings);
 if(words.length<p.data.settings.gridSize)throw Error('DOODLING_OPTIONS');
 const take=new Map();let rng=p.rng>>>0;
 for(let i=0;i<p.data.settings.gridSize;i++){
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  const index=i+rng%(words.length-i),value=take.get(index)??index;
  take.set(index,take.get(i)??i);take.set(i,value);
 }
 p.rng=rng;return [...Array(p.data.settings.gridSize)].map((_,i)=>words[take.get(i)]);
}
function shownWord(word,settings){
 const pool=globalThis.PlayroomWordPool,entry=pool.entry?.(word);
 if(!entry)return {word};
 const topics=pool.migrateThemes(settings.wordTheme??'general').split(',');
 const topic=topics.find(theme=>theme!=='general'&&entry[2].includes(theme))||topics.find(theme=>entry[2].includes(theme));
 return {word,...(topic?{topic,difficulty:entry[1]}:{})};
}
function setup(p,artist,now){
 const d=p.data;d.roundId++;d.artist=artist;d.index=0;d.question=0;d.readyPlayers=[];delete d.inkSurface;d.active=-1;d.response=null;d.responseRevision=0;d.verdictAfter=0;delete d.inkEndsAt;
 d.askers=Array.from({length:p.playerCount-1},(_,i)=>(artist+1+i)%p.playerCount);
 d.sheets=wordList(p).map(word=>({word,operations:[],points:0,verdict:null}));p.turn=artist;phase(d,'ready',now);
}
const asker=d=>d.askers[d.question%d.askers.length];
function grade(p,verdict,now){
 const d=p.data,entry=d.sheets[d.active];
 d.sheets=d.sheets.slice();d.sheets[d.active]={...entry,verdict};
 if(verdict!=='timeout'){d.scores=d.scores.slice();d.scores[verdict==='correct'?d.artist:asker(d)]++;}
 phase(d,'result',now,900);
}
function nextQuestion(p,now){
 const d=p.data;if(d.settings.hotseat)p.turn=asker(d);d.question++;d.active=-1;
 if(d.question>=d.askers.length*d.settings.questionRounds){
  phase(d,'review',now);return {};
 }
 p.turn=asker(d);phase(d,'gallery',now);return {turnEnded:true};
}
function reviewReady(p,actor,now){
 const d=p.data,already=d.readyPlayers.includes(actor);
 if(already&&d.settings.hotseat)throw Error('DOODLING_COMMAND');
 d.readyPlayers=already?d.readyPlayers.filter(player=>player!==actor):[...d.readyPlayers,actor];
 if(d.readyPlayers.length<p.playerCount){
  if(d.settings.hotseat){p.turn=seats(p.playerCount).map(i=>(actor+1+i)%p.playerCount).find(i=>!d.readyPlayers.includes(i));return {turnEnded:true};}
  return {};
 }
 const cycles=d.roundId/p.playerCount;
 if(Number.isInteger(cycles)&&(d.stopRequested||d.settings.cycles>0&&cycles>=d.settings.cycles)){
  p.status='finished';p.winners=seats(p.playerCount).filter(i=>d.scores[i]===Math.max(...d.scores));phase(d,'finished',now);
 }else setup(p,(d.artist+1)%p.playerCount,now);
 return {turnEnded:true,roundEnded:true};
}
const drawing=d=>d.phase==='drawing';
// The artist's reliable ink commit may cross a clock revision in transit.
// Keep the outgoing sheet writable only during the slide/next word reveal.
const inkIndex=d=>drawing(d)||d.phase==='slide'?d.index:d.phase==='reveal'?d.index-1:-1;
const inkOpen=(d,now)=>d.inkEndsAt===undefined||drawing(d)||now<d.inkEndsAt+INK_TAIL_MS;
const judging=d=>['question-opening','answer','overtime'].includes(d.phase);
const beginAnswer=(d,now)=>{d.verdictAfter=now+500;phase(d,'answer',now,d.settings.answerSeconds*1000);};
const mayGrade=d=>d.phase==='answer'||d.phase==='overtime';
const canAnswer=(d,actor)=>d.phase==='answer'&&d.artist===actor;
const definition={
 contractVersion:1,id:'doodling',rounds:true,minPlayers:2,maxPlayers:12,
 create(o){
  const raw=o.options??{},settings={hotseat:raw.mode==='pass',tableChoice:raw.drawingTableChoice===true,wordTheme:String(raw.wordTheme??'general'),difficulty:String(raw.difficulty??'easy'),gridSize:Number(raw.gridSize??16),questionRounds:Number(raw.questionRounds??3),cycles:Number(raw.cycles??3),showSeconds:Number(raw.showSeconds??1),drawSeconds:Number(raw.drawSeconds??5),answerSeconds:Number(raw.answerSeconds??10)};
  if(!gridSizes.includes(settings.gridSize)||!int(settings.questionRounds,1,3)||!int(settings.cycles,0,5)||!int(settings.showSeconds*2,1,4)||!int(settings.drawSeconds,2,10)||settings.answerSeconds!==0&&!int(settings.answerSeconds,3,10)||settings.gridSize<(o.playerCount-1)*settings.questionRounds)throw Error('DOODLING_OPTIONS');
  const p={playerCount:o.playerCount,turn:o.firstPlayer,status:'playing',winners:[],rng:o.rng,data:{settings,scores:seats(o.playerCount).map(()=>0),roundId:0,stopRequested:false}};
  setup(p,o.firstPlayer,o.now??0);return p;
 },
 validate(p){const d=p.data;return !!d&&int(p.playerCount,2,12)&&int(p.turn,0,p.playerCount-1)&&int(d.artist,0,p.playerCount-1)&&d.sheets?.length===d.settings?.gridSize&&gridSizes.includes(d.sheets.length)&&d.scores?.length===p.playerCount&&d.scores.every(s=>int(s,0,Number.MAX_SAFE_INTEGER))&&int(d.index,0,d.sheets.length-1)&&int(d.active,-1,d.sheets.length-1)&&['ready','reveal','drawing','slide','gallery','question-opening','answer','overtime','result','review','finished'].includes(d.phase)&&Array.isArray(d.readyPlayers)&&new Set(d.readyPlayers).size===d.readyPlayers.length&&d.readyPlayers.every(actor=>int(actor,0,p.playerCount-1))&&int(d.deadline,0,Number.MAX_SAFE_INTEGER);},
 actions(p,actor){
  const d=p.data;if(p.status!=='playing')return [];
  if(d.phase==='ready'&&actor===d.artist)return d.settings.tableChoice?['player','table'].map(inkSurface=>choice(command(d,'start',{inkSurface}))):[choice(command(d,'start'))];
  if(d.phase==='gallery'&&actor===asker(d))return d.sheets.flatMap((sheet,index)=>sheet.verdict===null?[choice(command(d,'ask',{index}))]:[]);
  if(d.phase==='question-opening'&&actor===d.artist)return [choice(command(d,'question-seen',{index:d.active}))];
  if(d.phase==='review'&&int(actor,0,p.playerCount-1)&&(!d.settings.hotseat||p.turn===actor&&!d.readyPlayers.includes(actor)))return [choice(command(d,'review-ready'))];
  if(mayGrade(d)){
   const out=actor===asker(d)?['correct','incorrect'].map(verdict=>choice(command(d,'grade',{index:d.active,verdict}))):[];
   if(d.settings.hotseat&&actor===p.turn){if(actor===asker(d))out.push(choice(command(d,'pass-to-artist')));else if(actor===d.artist)out.push(choice(command(d,'pass-to-asker')));}
   return out;
  }
  return [];
 },
 inputs(p,actor){const d=p.data;if(p.status!=='playing')return [];
  const index=inkIndex(d),sheet=d.sheets[index];
  if(sheet&&actor===d.artist&&inkOpen(d,p.clock??d.startedAt)&&sheet.operations.length<MAX_OPERATIONS&&sheet.points<MAX_POINTS)
   return [{...choice(command(d,'draw',{wordRevision:index,...(d.inkSurface?{inkSurface:d.inkSurface}:{})}),'public'),fields:{operation:{kind:'ink',batch:true}}}];
  return canAnswer(d,actor)?[{...choice(command(d,'answer',{index:d.active})),fields:{text:{kind:'text',maxLength:80}}}]:[];
 },
 reduce(previous,actor,c,{now}){
  const p=clone(previous),d=p.data;
  if(p.status!=='playing'||c.roundId!==d.roundId||c.wordRevision!==(c.type==='draw'?inkIndex(d):d.index)||d.deadline&&now>=d.deadline)throw Error('DOODLING_STALE');
  if(c.type==='start'&&d.phase==='ready'&&actor===d.artist){if(d.settings.tableChoice){if(!['player','table'].includes(c.inkSurface))throw Error('DOODLING_SURFACE');d.inkSurface=c.inkSurface;}phase(d,'reveal',now,d.settings.showSeconds*1000);}
  else if(c.type==='draw'&&inkOpen(d,now)&&int(c.wordRevision,0,d.sheets.length-1)&&actor===d.artist){
   const sheet=d.sheets[c.wordRevision],incoming=c.operation?.kind==='batch'?c.operation.strokes:[c.operation],ids=new Set(sheet.operations.map(op=>op.id));let points=sheet.points;
   if(!Array.isArray(incoming)||!incoming.length||sheet.operations.length+incoming.length>MAX_OPERATIONS)throw Error('DOODLING_INK');
   for(const op of incoming){if(!op||op.kind!=='stroke'||op.tool!=='brush'||op.width!==3||op.color?.toUpperCase()!=='#20242B'||ids.has(op.id)||!Array.isArray(op.points)||!op.points.length)throw Error('DOODLING_INK');ids.add(op.id);points+=op.points.length;}
   if(points>MAX_POINTS)throw Error('DOODLING_INK_LIMIT');
   d.sheets=d.sheets.slice();d.sheets[c.wordRevision]={...sheet,points,operations:[...sheet.operations,...incoming]};
  }else if(c.type==='ask'&&d.phase==='gallery'&&actor===asker(d)&&int(c.index,0,d.sheets.length-1)&&d.sheets[c.index].verdict===null){
   d.active=c.index;d.response=null;d.responseRevision=0;
   if(d.settings.hotseat)beginAnswer(d,now);else phase(d,'question-opening',now);
  }else if(c.type==='question-seen'&&d.phase==='question-opening'&&actor===d.artist&&c.index===d.active)beginAnswer(d,now);
  else if(c.type==='answer'&&canAnswer(d,actor)&&c.index===d.active&&typeof c.text==='string'&&normal(c.text)&&c.text.length<=80){
   d.response=c.text.trim();d.responseRevision=(d.responseRevision??0)+1;if(normal(c.text)===normal(d.sheets[d.active].word))grade(p,'correct',now);
  }
  else if(d.settings.hotseat&&mayGrade(d)&&actor===p.turn&&((c.type==='pass-to-artist'&&actor===asker(d))||(c.type==='pass-to-asker'&&actor===d.artist))){p.turn=c.type==='pass-to-artist'?d.artist:asker(d);return result(p,'change',{turnEnded:true});}
  else if(c.type==='grade'&&mayGrade(d)&&actor===asker(d)&&c.index===d.active&&now>=d.verdictAfter&&['correct','incorrect'].includes(c.verdict))grade(p,c.verdict,now);
  else if(c.type==='review-ready'&&d.phase==='review'&&(!d.settings.hotseat||actor===p.turn))return result(p,'change',reviewReady(p,actor,now));
  else throw Error('DOODLING_COMMAND');
  return result(p,c.type==='draw'?'ink':'change');
 },
 clockActions(p){return p.status==='playing'&&!p.data.settings.cycles&&!p.data.stopRequested?[command(p.data,'finish-cycle')]:[];},
 advance(previous,now,control){
  const d0=previous.data;if(previous.status!=='playing'||!control&&(!d0.deadline||d0.deadline>now))return null;
  const p=clone(previous),d=p.data;let flags={};
  if(control?.type==='finish-cycle')d.stopRequested=true;
  for(let i=0;i<100&&d.deadline&&d.deadline<=now&&p.status==='playing';i++){
   const at=d.deadline;
   if(d.phase==='reveal')phase(d,'drawing',at,d.settings.drawSeconds*1000);
   else if(d.phase==='drawing'){d.inkEndsAt=at;phase(d,'slide',at,d.index+1===d.sheets.length?INK_TAIL_MS:220);}
   else if(d.phase==='slide'){
    if(d.index+1<d.sheets.length){d.index++;phase(d,'reveal',at,d.settings.showSeconds*1000);}
    else{p.turn=asker(d);phase(d,'gallery',at);flags={turnEnded:true};}
   }else if(d.phase==='answer')phase(d,'overtime',at,2000);
   else if(d.phase==='overtime')grade(p,'timeout',at);
   else if(d.phase==='result')flags=nextQuestion(p,at);
   else break;
  }
  return result(p,'clock',flags);
 },
 project(p,viewer){
  const d=p.data,sheet=d.sheets[d.index],work=['ready','reveal','drawing','slide'].includes(d.phase),current=d.sheets[d.active];
  return {phase:d.phase,startedAt:d.startedAt,deadline:d.deadline,artist:d.artist,asker:asker(d),roundId:d.roundId,index:d.index,total:d.sheets.length,scores:d.scores,question:Math.min(d.question+1,d.askers.length*d.settings.questionRounds),questionCount:d.askers.length*d.settings.questionRounds,
   ...(work?{sheet:{operations:sheet.operations,...(d.phase!=='ready'?shownWord(sheet.word,d.settings):{})}}:{gallery:d.sheets.map((entry,index)=>({index,operations:entry.operations,verdict:entry.verdict,...(entry.verdict!==null||d.phase==='review'||d.phase==='finished'||index===d.active&&viewer===asker(d)&&judging(d)?shownWord(entry.word,d.settings):{})}))}),
   active:d.active,...(d.phase==='review'?{readyPlayers:d.readyPlayers}:{}),verdictAfter:d.verdictAfter,answerSeconds:d.settings.answerSeconds,...(viewer===d.artist&&d.inkSurface==='table'?{personalCard:true}:{}), ...(current&&['answer','overtime','result'].includes(d.phase)&&d.response!==null?{response:d.response,responseRevision:d.responseRevision??0}:{})};
 },
 score(p){return p.data.scores;},
 result(p){const values=p.data.scores;return {winners:p.winners,places:values.map(s=>1+values.filter(v=>v>s).length),metrics:[{id:'points',values,order:'desc'}]};}
};
globalThis.PlayroomPackDefinition=definition;
