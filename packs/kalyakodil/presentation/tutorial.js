/* Lessons follow the viewer's input permissions, including guesses outside the artist's turn. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;root.PlayroomPackTutorial=factory;})(globalThis,function(tr){
 'use strict';
 const required=['guess'];
 const rerolls=['change-word','change-theme'];
 const text=id=>tr.format({key:'kaly.tutorial.'+id});
 const tutorial=({state,actions=[]})=>{
  const active=new Set((state.inputs||[]).map(input=>input.command.type));
  const available=rerolls.filter(id=>actions.some(action=>action.type===id));
  const steps=required.filter(id=>active.has(id)).map(id=>({id,input:id,actions:[id],text:text(id)}));
  steps.unshift(...available.map(id=>({id,text:text(id),actions:[id],binding:'control'})));
  return {concurrent:true,required:[...required,...available],steps,complete:!steps.length};
 };
 tutorial.goals=[{id:'ink-tools',revision:1,text:tr.format({key:'kaly.tools'})},...[...required,...rerolls].map(id=>({id,revision:1,text:text(id)}))];
 return tutorial;
});
