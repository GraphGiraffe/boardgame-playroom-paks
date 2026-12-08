(function(root){
 'use strict';
 const text=key=>SDK.text(key);
 const figure=id=>({id,role:'card',caption:text('book.art.'+id)});
 const section=(id,keys,figures=[])=>({
  title:text('book.'+id),paragraphs:keys.map(key=>text('book.'+id+'.'+key)),
  layout:'row',figures:figures.map(figure)
 });
 const sections=[
  section('setup',['team','deck','theme']),
  section('turn',['ready','clock','clue'],['face','back']),
  section('verdict',['guess','skip'],['skip','guess']),
  section('time',['extra','timeout']),
  section('review',['protest','correct','assign']),
  section('score',['team','personal']),
  section('finish',['round','stop','win'])
 ];
 const brief={sections:[
  section('quick',['goal']),
  {title:text('book.quick.turn'),blocks:[{type:'list',ordered:true,items:['start','clue','mark'].map(id=>text('book.quick.'+id))}],figures:[figure('face')]},
  {title:text('book.quick.finish'),paragraphs:[text('book.quick.end'),text('book.quick.win')],figures:[figure('guess')]}
 ]};
 const rules=sections.map(s=>[s.title,...s.paragraphs].join('\n'));
 const event=()=>({message:text('changed'),sound:null});
 const changed=event();
 const eventDescriptions=Object.fromEntries([
  'ready','reroll','guess','skip','end','next','correct','assign','ballot','stop','keep','clock'
 ].map(type=>['hat.'+type,changed]));
 const teamNames=['water','fire','air','earth','light','dark','order','chaos'];
 const teamColors=['#407da5','#bb5847','#428159','#ad821e','#c76920','#8055a2','#87c85f','#ef5365'];
 const teamIndex=(data,player)=>data.teams.findIndex(row=>row.includes(player));
 const teamId=(data,team)=>data.teamIds?.[team]??team;
 function teamBadge(data,team){
  if(data.singleTeam)return {};
  const index=teamId(data,team),id=teamNames[index];
  return {team:{id,label:data.teamNames?.[id]||text('team.'+id),color:teamColors[index],colorRole:'team.'+id}};
 }
 root.PlayroomPackPresentation={
  metadata:{eventDescriptions,cover:{kind:'asset',id:'assets/cover.webp'},scoreLabel:text('points'),name:text('hat.name'),description:text('hat.description'),presets:[{id:'classic',label:text('mode.classic')},{id:'all',label:text('mode.all')}],rules,rulebook:{intro:{"sections":[{"paragraphs":[{"key":"book.intro.flavor"}],"figures":[{"id":"table-overview","role":"diagram","caption":{"key":"book.intro.table"}}]}]},brief,sections}},
  action(c){return text(c.type==='ballot'?'stop':c.type);},
  event,
  metric(){return text('points');},
  saveProgress(p){
   const d=p.data;
   // The live scene has no top-level round. Keep the host's timeline fallback.
   return {round:null,players:d.singleTeam?[]:Array.from({length:p.playerCount},(_,player)=>({player,...teamBadge(d,teamIndex(d,player))}))};
  },
  scene(p){
   const d=p.data;
   const options=p.actions.map(command=>({command,label:command.type==='reroll'?text('reroll')+' · '+(d.rerolls<0?'∞':d.rerolls):text(command.type==='ballot'?'stop':command.type)}));
   const secondary=row=>row.command.type==='end';
   const menuActions=options.filter(secondary);
   return {contractVersion:1,menuActions,id:'word-cards',family:'word-cards',players:Array.from({length:p.playerCount},(_,player)=>{
    const team=teamIndex(d,player),color=d.singleTeam?'#428159':teamColors[teamId(d,team)];
    const metrics=[{id:'points',kind:'points',value:d.scores[team],label:text('teamPoints'),color,resultUsage:true}];
    if(d.assign)metrics.push({id:'personal',kind:'points',value:d.personalScores[player],label:text('personalPoints'),resultUsage:true});
    return {player,...teamBadge(d,team),metrics};
   }),clock:{deadline:d.deadline,startedAt:d.startedAt,phase:d.phase,label:text(d.phase),purpose:d.phase==='explain'?'gameplay':d.phase==='overtime'?'overtime':'reaction',progress:'phase',gameplay:d.phase==='explain',player:p.turn},
   wordCards:{...(d.difficulty?{difficulty:d.difficulty}:{}),prepared:d.prepared?{word:d.prepared.word,topic:text('settings.wordTheme.'+d.prepared.theme),afterSkip:d.prepared.afterSkip,...(d.prepared.difficulty?{difficulty:d.prepared.difficulty}:{})}:null,observing:p.viewer!==p.turn,phase:d.phase,phaseLabel:text(d.phase),word:d.word,back:text('closed'),topic:d.theme?text('settings.wordTheme.'+d.theme):'',lengths:d.lengths,cardTopic:d.cardTheme?text('settings.wordTheme.'+d.cardTheme):'',plays:d.log.map(row=>({...row,topic:row.theme?text('settings.wordTheme.'+row.theme):''})),round:d.round,turn:d.turnId,stockCount:d.stockCount,remaining:d.remaining,team:d.team,teams:d.teams,scores:d.scores,assign:d.assign,voter:d.voter,votes:d.votes,options:options.filter(row=>!secondary(row))}};
  }
 };
})(globalThis);
