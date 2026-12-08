'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const factory=require('../packs/one-oh-one/domain/game.js');

test('a queen orders the most numerous remaining suit in either deck style',()=>{
 for(const skin of ['elements','playing'])for(const opening of [true,false]){
  const game=factory({shuffle(deck){
   const ranks=opening?['blue-3-0','blue-4-0','green-2-0','red-2-0','red-Q-0']:['red-Q-0','blue-4-0','blue-2-0','red-2-0','green-3-0'];
   const start=ranks.flatMap((id,i)=>opening?[id,'yellow-'+(i+2)+'-0']:[i===4?'red-3-0':'yellow-'+(i+2)+'-0',id]).map(id=>deck.splice(deck.findIndex(c=>c.id===id),1)[0]);
   return [...deck,...start.reverse()];
  }});
  const state=game.create({playerCount:2,firstPlayer:0,rng:10,options:{hand:'5',skin,queen:'suit'}});
  assert(game.validate(state));
  const actor=state.turn,actions=game.actions(state,actor).map(row=>row.command),projection={data:game.project(state,actor)};
  const chosen=game.bot(projection,actor,actions);
  assert.equal(chosen.type,opening?'choose-suit':'play');assert.equal(chosen.color,'blue');
  const reduced=game.reduce(state,actor,chosen).position;
  assert(game.validate(reduced));assert.equal(reduced.data.color,'blue');
  assert(game.botMistakes(projection,actor,actions).every(action=>!action.color||action.color==='blue'));
 }
});
