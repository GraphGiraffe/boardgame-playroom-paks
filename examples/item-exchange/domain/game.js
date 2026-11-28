// @ts-check
/** @param {import('../sdk/contracts').Position} position */
function exchange(position){return /** @type {TradeState} */ (position.data.exchange);}

/** @type {import('../sdk/contracts').Definition} */
const definition={
 contractVersion:1,id:'item-exchange',minPlayers:2,maxPlayers:2,
 create:({firstPlayer})=>({playerCount:2,turn:firstPlayer,status:'playing',winners:[],
  data:{exchange:{hands:[['red'],['blue']],offer:null,serial:0}}}),
 validate(position){
  const state=exchange(position);
  if(!state||!Array.isArray(state.hands)||state.hands.length!==2||
   !state.hands.every(hand=>Array.isArray(hand)&&hand.length===1)||
   state.hands.flat().sort().join(',')!=='blue,red')return false;
  const offer=state.offer;
  return Number.isSafeInteger(state.serial)&&state.serial>=0&&(offer===null||
   !!offer&&position.status==='playing'&&offer.id===state.serial&&offer.to===position.turn&&offer.from===1-offer.to&&
   offer.give?.length===1&&offer.give[0]===state.hands[offer.from][0]&&offer.want?.length===1&&offer.want[0]===state.hands[offer.to][0]);
 },
 actions(position,actor){
  if(position.status!=='playing'||actor!==position.turn)return [];
  const state=exchange(position);
  return state.offer?['accept','decline'].map(type=>({command:{type,id:state.offer?.id||0},visibility:'private'})):
   [{command:{type:'propose',give:state.hands[actor][0],want:state.hands[1-actor][0]},visibility:'private'}];
 },
 reduce(position,actor,command){
  const state=exchange(position),api=PlayroomPackDomain.itemExchange;
  const next=command.type==='propose'?api.propose(state,actor,1-actor,[String(command.give)],[String(command.want)]):
   api.answer(state,actor,Number(command.id),command.type);
  return {position:{...position,turn:1-actor,status:command.type==='accept'?'finished':'playing',data:{exchange:next}},
   turnEnded:true,events:[{type:command.type,actor,params:{},visibility:{kind:'public'}}]};
 },
 project(position,viewer){
  const state=exchange(position);
  // Both tokens are face up in this game. Pending terms belong to the two seats.
  return {hands:state.hands,offer:PlayroomPackDomain.itemExchange.offerFor(state,viewer)};
 },
 result:position=>({winners:position.winners,places:[1,1],metrics:[{id:'tokens',values:exchange(position).hands.map(hand=>hand.length)}]})
};
globalThis.PlayroomPackDefinition=definition;
