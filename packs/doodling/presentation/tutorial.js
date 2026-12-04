// Lessons are shown only for controls or inputs authorized for this viewer.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;root.PlayroomPackTutorial=factory;})(globalThis,function(tr){
 'use strict';
 const lessons=[['start'],['draw','input'],['ask'],['answer','input'],['grade'],['review-ready']];
 const ids=lessons.map(([id])=>id),text=id=>tr.format({key:'doodling.guide.'+id});
 const tutorial=({state,actions=[]})=>{
  const available=new Set(actions.map(action=>action.type));
  const inputs=new Set((state.inputs||[]).map(input=>input.command.type));
  // Oral transport has no answer input. Keep that objective optional until a
  // text input is actually offered, just like optional actions in Kalyakodil.
  const required=ids.filter(id=>id!=='answer'||inputs.has(id));
  const steps=lessons.filter(([id,binding])=>(binding==='input'?inputs:available).has(id)).map(([id,binding])=>({
   id,text:text(id),actions:[id],...(binding==='input'?{input:id}:{binding:'control'}),
   immediate:['draw','answer','grade'].includes(id)
  }));
  return {concurrent:true,required,steps,complete:!steps.length};
 };
 tutorial.goals=ids.map(id=>({id,revision:1,text:text(id)}));
 return tutorial;
});
