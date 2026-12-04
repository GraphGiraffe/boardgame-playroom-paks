'use strict';
const presentation={
 metadata:{canvasOperations:'projection',saveProgressCadence:'turn',cover:{kind:'asset',id:'assets/cover.svg'},name:{key:'doodling.name'},description:SDK.text('doodling.tagline'),rules:[SDK.text('doodling.rule1'),SDK.text('doodling.rule2'),SDK.text('doodling.rule3')]},
 action(c){return SDK.text('doodling.'+(c.type==='grade'?c.verdict:c.type));},
 scene(p){
  const d=p.data,draw=p.inputs?.find(i=>i.command.type==='draw'),answer=p.inputs?.find(i=>i.command.type==='answer');
  const actions=p.actions||[],picks=actions.filter(c=>c.type==='ask'),grades=actions.filter(c=>c.type==='grade');
  const label=SDK.text('doodling.phase.'+d.phase),starts=actions.filter(c=>c.type==='start'),reviewReady=actions.find(c=>c.type==='review-ready'),questionSeen=actions.find(c=>c.type==='question-seen');
  return {contractVersion:1,id:'doodling',family:'drawing',players:d.scores.map((value,player)=>({player,metrics:[{id:'points',kind:'points',value,label:SDK.text('doodling.points'),resultUsage:true}]})),
   clock:{phase:d.phase,startedAt:d.deadline?d.startedAt:0,deadline:d.deadline,player:['gallery','question-opening','answer','overtime','result'].includes(d.phase)?d.asker:d.artist,label,purpose:d.phase==='overtime'?'overtime':['drawing','answer'].includes(d.phase)?'gameplay':'animation',progress:'phase',cues:d.phase==='drawing'?'countdown':'none'},
   ...(d.sheet?{canvas:{id:'doodle-'+d.roundId+'-'+d.index,previewKey:d.roundId+':'+d.index,operations:d.sheet.operations,enabled:!!draw,toolbar:false,fixedBrush:{color:'#20242B',width:3},allowedTools:['brush'],clearEnabled:false,...(draw?{command:draw.command}:{})}}:{}),
   doodling:{id:'round-'+d.roundId,phase:d.phase,artist:d.artist,asker:d.asker,index:d.index,total:d.total,question:d.question,questionCount:d.questionCount,active:d.active,answerMode:d.answerMode,answerSeconds:d.answerSeconds,verdictAfter:d.verdictAfter,label,...(d.readyPlayers?{readyPlayers:d.readyPlayers}:{}),...(reviewReady?{reviewReady}:{}),...(questionSeen?{questionSeen}:{}),
    ...(d.sheet?.word?{word:d.sheet.word}:{}),...(d.gallery?{gallery:d.gallery}:{}),...(d.response!==undefined?{response:d.response}:{}),
    ...(starts.length?{starts}:{}),...(d.personalCard?{personalCard:true}:{}),...(picks.length?{picks}:{}),...(grades.length?{grades}:{}),...(answer?{answer:answer.command}:{})},
   actions:[]};
 }
};
globalThis.PlayroomPackPresentation=presentation;
