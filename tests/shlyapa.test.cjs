'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');
const root=resolve(__dirname,'../packs/shlyapa');
const load=(file,globals)=>{runInNewContext(readFileSync(resolve(root,file),'utf8'),globals);return globals;};
const detached=value=>JSON.parse(JSON.stringify(value));
function freeze(value){
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.freeze(value);Object.values(value).forEach(freeze);}
 return value;
}
const wordPool={defaultThemes:'general,food,sports',entries:()=>Array.from({length:90},(_,i)=>['word '+i,'easy',['general',i%2?'food':'sports']]),migrateThemes:value=>value};
const rules=()=>load('domain/game.js',{PlayroomWordPool:wordPool}).PlayroomPackDefinition;
const presenter=()=>load('presentation/scene.js',{SDK:{text:key=>key}}).PlayroomPackPresentation;
const create=(rules,options={},preset='classic')=>rules.create({firstPlayer:0,playerCount:4,rng:1,preset,options});

test('Shlyapa describes every emitted event with facts and keeps the generic fallback',()=>{
 const ruleset=rules(),view=presenter(),descriptions=view.metadata.eventDescriptions;
 const known=['ready','reroll','guess','skip','end','next','correct','assign','ballot','stop','keep','clock'].map(name=>'hat.'+name);
 assert.deepEqual(Object.keys(descriptions),known);
 for(const type of [...known,'hat.archived'])assert.deepEqual(detached(descriptions[type]||view.event({type,params:{round:12}})),{message:'changed',sound:null});
 const state=create(ruleset),ready=ruleset.actions(state,0)[0].command;
 for(const event of ruleset.reduce(freeze(state),0,ready,{now:0}).events)assert(Object.hasOwn(descriptions,event.type));
 assert.equal(JSON.parse(readFileSync(resolve(root,'sdk/project.json'))).eventInputs,'facts');
});

test('Shlyapa save progress returns only the same public badges and the existing timeline fallback',()=>{
 const model=rules(),view=presenter();
 for(const [preset,options] of [['classic',{teamIndices:[4,4,5,5],attribution:true}],['all',{}]]){
  const state=create(model,options,preset),d=model.project(state,-1);
  const scene=view.scene({data:d,playerCount:4,viewer:-1,turn:0,actions:[]});
  // Any attempt to construct the playable scene would need other fields.
  const progress=view.saveProgress({playerCount:4,data:{singleTeam:d.singleTeam,teamIds:d.teamIds,teams:d.teams}});
  assert.equal(progress.round,null);
  assert.equal(scene.round,undefined,'the original scene had no authored archive round');
  assert.deepEqual(detached(progress.players),detached(scene.players.filter(p=>p.team).map(({player,team})=>({player,team}))));
  assert(progress.players.every(p=>Object.keys(p).length===2));
 }
});

test('Shlyapa reducer retains immutable stock and copies mutable turn, decision and score records',()=>{
 const model=rules();
 let p=create(model,{attribution:true}),stock=freeze(p.data.stock);
 function step(type,now,actor=p.turn,fields={}){
  const before=freeze(p),command=model.actions(before,actor).find(x=>x.command.type===type&&Object.entries(fields).every(([key,value])=>x.command[key]===value)).command;
  p=model.reduce(before,actor,command,{now}).position;
  assert.equal(p.data.stock,stock);assert(model.validate(p));return before;
 }
 function advance(now){
  p=model.advance(freeze(p),now).position;
  assert.equal(p.data.stock,stock);assert(model.validate(p));
 }
 step('ready',0);advance(3000);
 const beforeGuess=step('guess',3100);
 assert.equal(beforeGuess.data.log.length,0);assert.equal(beforeGuess.data.deck.length,p.data.deck.length+1);
 const beforeProtest=step('protest',3200,1,{index:0});
 assert.deepEqual(detached(beforeProtest.data.log[0].decisions),{});
 step('accept',3220,2,{index:0});
 assert.deepEqual(detached(p.data.log[0].decisions),{1:'protest',2:'accept'});
 step('skip',3240);step('end',3260);
 const beforeCorrection=step('correct',3280,0,{index:0});
 assert.equal(beforeCorrection.data.log[0].kind,'guess');
 step('correct',3290,0,{index:0});
 const beforeAssign=step('assign',3300,0,{index:0,player:2});
 assert.equal(beforeAssign.data.log[0].guesser,-1);
 advance(8100);
 const beforeNext=step('next',8120);
 assert.equal(beforeNext.data.personalScores[2],0);assert.equal(p.data.personalScores[2],1);
 assert.equal(beforeNext.data.rotations[0],0);assert.equal(p.data.rotations[0],1);
 assert.equal(p.turn,1);
 p=create(model,{cardsPerPlayer:0,themeMode:'turn',themeChanges:3});
 stock=p.data.stock;
 const firstTheme=p.data.turnTheme;
 step('reroll',0);
 assert.notEqual(p.data.turnTheme,firstTheme);assert.equal(p.data.rerolls,2);
});
test('replacement team retains its turn and scoreboard position',()=>{
 const model=rules(),state=create(model,{teamIndices:[4,1,4,1],teamOrder:[4,1]});
 const view=model.project(state,-1);
 assert.deepEqual(detached(view.teamIds),[4,1]);
 assert.deepEqual(detached(view.teams),[[0,2],[1,3]]);
});

test('network room with device players uses shared turns',()=>{
 const overrides=JSON.parse(readFileSync(resolve(root,'manifest.json'))).capabilities.devicePlayerOptions;
 assert.equal(create(rules(),{mode:'network',...overrides},'all').data.shared,true);
 assert.equal(create(rules(),{mode:'network'},'all').data.shared,false);
});
