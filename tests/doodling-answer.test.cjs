const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const recent=fs.readFileSync(path.join(__dirname,'../shared/domain/recent-words.js'),'utf8');
const source=recent+'\n'+fs.readFileSync(path.join(__dirname,'../packs/doodling/domain/game.js'),'utf8');
const ctx={PlayroomWordPool:{migrateThemes:value=>value,words:()=>Array.from({length:30},(_,i)=>'слово '+String.fromCharCode(1072+i))}};
vm.runInNewContext(source,ctx);
const game=ctx.PlayroomPackDefinition;
function position(hotseat=false){
 const p=game.create({playerCount:2,firstPlayer:0,rng:1,now:0,options:{mode:hotseat?'pass':'network',gridSize:12,questionRounds:1,cycles:1,showSeconds:1,drawSeconds:3,answerSeconds:5}});
 Object.assign(p.data,{phase:'answer',active:0,startedAt:100,deadline:5100,verdictAfter:600});
 p.data.sheets[0].word='Ёлка, дом';p.turn=1;return p;
}
function answer(p,actor,text,now=700){return game.reduce(p,actor,{type:'answer',roundId:p.data.roundId,wordRevision:p.data.index,index:0,text},{now}).position;}
test('wrong text can be retried and exact normalized answer scores artist',()=>{
 let p=position();assert.equal(game.inputs(p,0)[0].command.type,'answer');
 assert.equal(game.actions(p,1).filter(x=>x.command.type==='grade').length,2);
 p=answer(p,0,'ошибка');assert.equal(p.data.phase,'answer');assert.equal(game.inputs(p,0)[0].command.type,'answer');
 assert.equal(game.project(p,1).response,'ошибка');assert.equal(game.project(p,0).gallery[0].word,undefined);
 p=answer(p,0,'ЕЛКА — ДОМ');assert.equal(p.data.phase,'result');assert.equal(p.data.sheets[0].verdict,'correct');assert.equal(p.data.scores[0],1);
});
test('network asker cannot submit and punctuation-only text is rejected',()=>{
 const p=position();assert.equal(game.inputs(p,1).length,0);
 assert.throws(()=>answer(p,1,'елка дом'));assert.throws(()=>answer(p,0,'!!!'));
});
test('shared device uses spoken answers; only asker grades without leaving the turn',()=>{
 const p=position(true);
 assert.equal(game.inputs(p,1).length,0);
 assert.equal(game.inputs(p,0).length,0);
 assert.throws(()=>answer(p,0,'елка дом'),/DOODLING_COMMAND/);
 assert.deepEqual(Array.from(game.actions(p,1),x=>x.command.type),['grade','grade']);
 assert.equal(game.actions(p,0).length,0);
 const yes=game.actions(p,1).find(x=>x.command.verdict==='correct').command;
 assert.throws(()=>game.reduce(p,0,yes,{now:700}),/DOODLING_COMMAND/);
 assert.throws(()=>game.reduce(p,1,yes,{now:599}),/DOODLING_COMMAND/);
 const result=game.reduce(p,1,yes,{now:700});
 assert.equal(result.turnEnded,undefined);
 assert.equal(result.position.turn,1);
 assert.equal(result.position.data.scores[0],1);
 assert.equal(result.position.data.phase,'result');
 assert.equal(game.project(result.position,null).gallery[0].word,'Ёлка, дом');
});

test('word choices use both settings, filter entries, and avoid duplicates',()=>{
 const medium=Array.from({length:25},(_,i)=>'термин '+String.fromCharCode(1072+i));
 const words=({theme,difficulty})=>difficulty==='medium'&&['science','it'].includes(theme)?
  [...medium,'число 123','Полное предложение!']:['посторонний'];
 const testContext={PlayroomWordPool:{words,migrateThemes:value=>value}};
 vm.runInNewContext(source,testContext);
 const options={wordTheme:'science,it',difficulty:'medium',gridSize:25,questionRounds:1};
 const create=()=>testContext.PlayroomPackDefinition.create({playerCount:2,firstPlayer:0,rng:1,now:0,options});
 const sheets=p=>Array.from(p.data.sheets,sheet=>sheet.word);
 assert.deepEqual(sheets(create()).sort(),medium.toSorted());
 assert.deepEqual(sheets(create()),sheets(create()));
});

function review(hotseat,round=1,turn=2){
 const p=game.create({playerCount:3,firstPlayer:0,rng:1,now:0,options:{mode:hotseat?'pass':'network',gridSize:12,questionRounds:1,cycles:1}});
 Object.assign(p.data,{phase:'review',roundId:round,deadline:0,readyPlayers:[]});
 p.turn=turn;return p;
}
const ready=(p,actor)=>game.reduce(p,actor,{type:'review-ready',roundId:p.data.roundId,wordRevision:p.data.index},{now:1000});
test('current shared-device player confirms for everyone and opens the next round or final result',()=>{
 const p=review(true,1,1);
 assert.equal(game.actions(p,0).length,0);
 assert.throws(()=>ready(p,0),/DOODLING_COMMAND/);
 assert.equal(game.project(p,1).readyPlayers,undefined);
 const advance=ready(p,1);
 assert.equal(advance.turnEnded,true);
 assert.equal(advance.roundEnded,true);
 assert.equal(advance.position.turn,1);
 assert.equal(advance.position.data.artist,1);
 assert.equal(advance.position.data.roundId,2);
 assert.equal(advance.position.data.phase,'ready');
 assert.equal(ready(review(true,3),2).position.status,'finished');
});
test('online review still waits for every player and permits withdrawing readiness',()=>{
 let p=review(false);
 p=ready(p,2).position;
 assert.deepEqual(Array.from(game.project(p,0).readyPlayers),[2]);
 p=ready(p,2).position;
 assert.equal(p.data.readyPlayers.length,0);
 p=ready(ready(p,0).position,1).position;
 assert.equal(p.data.phase,'review');
 assert.equal(ready(p,2).position.data.phase,'ready');
});

test('network room with device players keeps drawing on the shared device',()=>{
 const overrides=require('../packs/doodling/manifest.json').capabilities.devicePlayerOptions;
 const settings=options=>game.create({playerCount:2,firstPlayer:0,rng:1,now:0,options:{
  mode:'network',drawingTableChoice:true,...options
 }}).data.settings;
 assert.equal(settings(overrides).hotseat,true);
 assert.equal(settings(overrides).tableChoice,false);
 assert.equal(settings({}).hotseat,false);
 assert.equal(settings({}).tableChoice,true);
});
