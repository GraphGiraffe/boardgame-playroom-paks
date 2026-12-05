'use strict';
const ruleText=id=>SDK.text('doodling.book.'+id);
const figure=(id,key)=>({id,role:'diagram',caption:ruleText(key)});
const section=(id,block,figures)=>({title:ruleText(id+'.title'),blocks:[block],...(figures?{figures}:{})});
const paragraph=id=>({type:'paragraph',text:ruleText(id+'.body')});
const list=(id,items,ordered=false)=>({type:'list',ordered,items:items.map(key=>ruleText(id+'.'+key))});
const drawing=()=>figure('drawing','figure.draw');
const rulebook={
 intro:{sections:[{paragraphs:[ruleText('intro.flavor')],figures:[figure('table-overview','intro.figure')]}]},
 brief:{sections:[
  section('brief.goal',paragraph('brief.goal')),
  section('brief.turn',list('brief.turn',['draw','ask'],true),[drawing()]),
  section('brief.end',paragraph('brief.end'))
 ]},
 sections:[
  section('prepare',list('prepare',['players','grid'])),
  section('draw',list('draw',['ready','word','next'],true),[drawing()]),
  section('ask',list('ask',['select','reply','grade','score'],true),[figure('question','figure.question')]),
  section('finish',list('finish',['gallery','score','archive']))
 ]
};
const eventDescriptions={
 'doodling.ink':{kind:'ink',message:{key:'doodling.event.ink'},sound:null},
 'doodling.clock':{message:{key:'doodling.event.clock'},sound:null},
 'doodling.change':{message:{key:'doodling.event.change'}}
};
const presentation={
 metadata:{eventDescriptions,canvasOperations:'projection',inkCommitGraceMs:650,saveProgressCadence:'turn',cover:{kind:'asset',id:'assets/cover.webp'},name:{key:'doodling.name'},description:SDK.text('doodling.tagline'),rulebook,rules:[SDK.text('doodling.rule1'),SDK.text('doodling.rule2'),SDK.text('doodling.rule3')]},
 action(c){return SDK.text('doodling.'+(c.type==='grade'?c.verdict:c.type));},
 scene(p){
  const d=p.data,draw=d.phase==='drawing'&&p.inputs?.find(i=>i.command.type==='draw'&&i.command.wordRevision===d.index),answer=p.inputs?.find(i=>i.command.type==='answer');
  const actions=p.actions||[],picks=actions.filter(c=>c.type==='ask'),grades=actions.filter(c=>c.type==='grade');
  const wordInfo=entry=>({...(entry.topic?{topic:SDK.text('settings.wordTheme.'+entry.topic),difficulty:entry.difficulty}:{})});
  const label=SDK.text('doodling.phase.'+d.phase),starts=actions.filter(c=>c.type==='start'),reviewReady=actions.find(c=>c.type==='review-ready'),questionSeen=actions.find(c=>c.type==='question-seen');
  return {contractVersion:1,id:'doodling',family:'drawing',players:d.scores.map((value,player)=>({player,metrics:[{id:'points',kind:'points',value,label:SDK.text('doodling.points'),resultUsage:true}]})),
   clock:{phase:d.phase,startedAt:d.deadline?d.startedAt:0,deadline:d.deadline,player:['gallery','question-opening','answer','overtime','result'].includes(d.phase)?d.asker:d.artist,label,purpose:d.phase==='overtime'?'overtime':['drawing','answer'].includes(d.phase)?'gameplay':'animation',progress:'phase',cues:d.phase==='drawing'?'countdown':'none'},
   ...(d.sheet?{canvas:{id:'doodle-'+d.roundId+'-'+d.index,previewKey:d.roundId+':'+d.index,operations:d.sheet.operations,enabled:!!draw,toolbar:false,fixedBrush:{color:'#20242B',width:3},allowedTools:['brush'],clearEnabled:false,...(draw?{command:draw.command}:{})}}:{}),
   doodling:{id:'round-'+d.roundId,phase:d.phase,artist:d.artist,asker:d.asker,index:d.index,total:d.total,question:d.question,questionCount:d.questionCount,active:d.active,answerSeconds:d.answerSeconds,verdictAfter:d.verdictAfter,label,...(d.readyPlayers?{readyPlayers:d.readyPlayers}:{}),...(reviewReady?{reviewReady}:{}),...(questionSeen?{questionSeen}:{}),
    ...(d.sheet?.word?{word:d.sheet.word,...wordInfo(d.sheet)}:{}),...(d.gallery?{gallery:d.gallery.map(entry=>({...entry,...wordInfo(entry)}))}:{}),...(d.response!==undefined?{response:d.response,responseRevision:d.responseRevision}:{}),
    ...(starts.length?{starts}:{}),...(d.personalCard?{personalCard:true}:{}),...(picks.length?{picks}:{}),...(grades.length?{grades}:{}),...(answer?{answer:answer.command}:{})},
   actions:[]};
 }
};
globalThis.PlayroomPackPresentation=presentation;
