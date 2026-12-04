const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../packs/doodling/domain/game.js'),'utf8');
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
test('only artist can submit on shared device and all viewers see final answer',()=>{
 let p=position(true);assert.equal(game.inputs(p,1).length,0);assert.equal(game.inputs(p,0)[0].command.type,'answer');
 p=answer(p,0,'елка дом');assert.equal(p.data.scores[0],1);assert.equal(p.data.phase,'result');
 assert.equal(game.project(p,1).response,'елка дом');assert.equal(game.project(p,null).responseRevision,1);
});
test('network asker cannot submit and punctuation-only text is rejected',()=>{
 const p=position();assert.equal(game.inputs(p,1).length,0);
 assert.throws(()=>answer(p,1,'елка дом'));assert.throws(()=>answer(p,0,'!!!'));
});
test('hotseat handoff is optional, actor-bound and preserves deadline',()=>{
 let p=position(true);const deadline=p.data.deadline;
 const pass=game.actions(p,1).find(x=>x.command.type==='pass-to-artist').command;
 assert.throws(()=>game.reduce(p,0,pass,{now:700}));
 let r=game.reduce(p,1,pass,{now:700});p=r.position;
 assert.equal(r.turnEnded,true);assert.equal(p.turn,0);assert.equal(p.data.deadline,deadline);
 p=answer(p,0,'попытка');assert.equal(p.data.phase,'answer');
 const back=game.actions(p,0).find(x=>x.command.type==='pass-to-asker').command;
 p=game.reduce(p,0,back,{now:800}).position;
 assert.equal(p.turn,1);assert.equal(p.data.deadline,deadline);
 assert.equal(game.actions(p,1).filter(x=>x.command.type==='grade').length,2);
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
