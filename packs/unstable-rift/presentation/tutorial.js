(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory;
  root.PlayroomPackTutorial=factory;
})(globalThis,function(tr){
  'use strict';
  const goals=['reveal','bank'].map(id=>({id,revision:1,text:tr.format({key:'tutorial.'+id})}));
  const tutorial=()=>({
    required:goals.map(goal=>goal.id),
    steps:goals.map(goal=>({...goal,actions:[goal.id],binding:'control'}))
  });
  tutorial.goals=goals;
  return tutorial;
});
