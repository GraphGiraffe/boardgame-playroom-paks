(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;root.PlayroomPackTutorial=factory;})(globalThis,function(tr){
 'use strict';
 const required=['ready','guess','skip'];
 const text=id=>tr.format({key:'hat.lesson.'+id});
 const tutorial=()=>({required,steps:required.map(id=>({id,text:text(id),actions:[id],binding:'control'}))});
 tutorial.goals=required.map(id=>({id,revision:1,text:text(id)}));
 return tutorial;
});
