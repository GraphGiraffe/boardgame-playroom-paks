(function(root){
 'use strict';
 root.PlayroomPackTutorial=tr=>{
  const goals=[['suit','choose-suit'],['table','play'],['card','play'],['draw','draw'],['mau','declare-mau'],['next','next-deal']];
  const tutorial=({actions,state,viewer})=>({concurrent:!!state?.scene?.declarationOpen?.[viewer],steps:goals.flatMap(([id,type])=>{
   // A queen chosen from the hand and a queen dealt face up both ask
   // for a suit. The host binds this lesson only to a mounted control.
   const match=command=>command.type===type||id==='suit'&&command.type==='play'&&typeof command.color==='string';
   if(id==='mau'&&!state?.scene?.declarationOpen?.[viewer]||!actions.some(match))return [];
   return [{id,match,available:true,text:tr.format({key:'mau.tutorial.'+id}),
    ...(id==='card'?{interaction:true,binding:'source'}:id==='table'?{binding:'destination'}:id==='suit'?{binding:'control'}:id==='mau'?{binding:'control',immediate:true}:{})}];
  })});
  tutorial.goals=goals.map(([id])=>({id,revision:1,text:tr.format({key:'mau.tutorial.'+id})}));
  return tutorial;
 };
})(globalThis);
