/* Lessons follow the viewer's input permissions, including guesses outside the artist's turn. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;root.PlayroomPackTutorial=factory;})(globalThis,function(tr){
 'use strict';
 const required=['guess'];
 const text=id=>tr.format({key:'kaly.tutorial.'+id});
 const tutorial=({state})=>{
  const active=new Set((state.inputs||[]).map(input=>input.command.type));
  const steps=required.filter(id=>active.has(id)).map(id=>({id,input:id,actions:[id],text:text(id)}));
  return {concurrent:true,required,steps,complete:!steps.length};
 };
 tutorial.goals=[{id:'ink-tools',revision:1,text:tr.format({key:'kaly.tools'})},...required.map(id=>({id,revision:1,text:text(id)}))];
 return tutorial;
});
