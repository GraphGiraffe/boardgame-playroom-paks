(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;root.PlayroomPackTutorial=factory;})(globalThis,function(tr){
 'use strict';
 const required=['ready','guess','skip'];
 const goals=['reroll',...required];
 const text=id=>tr.format({key:'hat.lesson.'+id});
 const tutorial=({actions=[]})=>({
  required:[...required,...(actions.some(action=>action.type==='reroll')?['reroll']:[])],
  steps:goals.map(id=>({id,text:text(id),actions:[id],binding:'control'}))
 });
 tutorial.goals=goals.map(id=>({id,revision:1,text:text(id)}));
 return tutorial;
});
