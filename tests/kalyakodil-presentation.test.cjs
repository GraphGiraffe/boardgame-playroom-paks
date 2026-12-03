'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../packs/kalyakodil');
const source=fs.readFileSync(path.join(root,'presentation/scene.js'),'utf8');
const detached=x=>JSON.parse(JSON.stringify(x));
test('Kalyakodil formats every public event without reading its payload',()=>{
 const globals={SDK:{text:key=>key}};
 vm.runInNewContext(source,globals);
 const p=globals.PlayroomPackPresentation,descriptions=detached(p.metadata.eventDescriptions);
 const generic={message:'presentation.53791e5fb72b'};
 const expected={'kaly.ink':{...generic,sound:null},'kaly.prompt-visibility':{...generic,sound:null},
  'kaly.prompt-changed':{message:'kaly.promptChanged',sound:{id:'notify'}},
  'kaly.changed':generic,'kaly.clock':generic};
 assert.deepEqual(descriptions,expected);
 for(const [type,value] of Object.entries(expected)){
  const fact={type,get params(){throw Error('Reading payload');},get actor(){throw Error('Reading actor');}};
  assert.deepEqual(detached(p.event(fact)),value);
 }
 assert.deepEqual(detached(p.event({type:'kaly.archived-event'})),generic);
});

test('the canvas can borrow ink while all other scene fields stay identical',()=>{
 const g={SDK:{text:key=>key}};vm.runInNewContext(source,g);
 const view=g.PlayroomPackPresentation;
 assert.equal(view.metadata.canvasOperations,'projection');
 for(const viewer of [-1,0,1])for(const phase of ['tools','prepare','drawing','guessing','result']){
  const data={phase,roundId:1,deadline:60000,phaseStartedAt:0,artist:0,settings:{},
   guesses:[],scores:[0,0],answer:viewer===0?'Ведущий знает слово':'',operations:[{id:'sample',kind:'stroke',tool:'brush',color:'#243728',width:3,points:[[10,20],[30,50]]}]};
  const frame={data,actions:[],inputs:[],playerCount:2,viewer,status:'playing'};
  const full=view.scene(frame),without=view.scene({...frame,data:{...data,operations:[]}});
  assert.equal(full.canvas.operations,data.operations);
  assert.deepEqual(detached({...without,canvas:{...without.canvas,operations:data.operations}}),detached(full));
 }
});
