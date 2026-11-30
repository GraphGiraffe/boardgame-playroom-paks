// @ts-check
/** @type {import('../sdk/contracts').Presentation} */
const presentation={
 metadata:{name:{key:'meta.name'},presets:[{id:'classic',label:{key:'meta.name'}}],rules:[{key:'meta.description'}]},
 action:command=>SDK.text('act.'+command.type),
 event:event=>({message:SDK.text('event.'+event.type)}),
 scene(p){
  const hands=/** @type {string[][]} */ (p.data.hands),offer=/** @type {TradeOffer|null} */ (p.data.offer);
  /** @type {import('../sdk/contracts').InventoryZone[]} */
  const zones=hands.map((hand,i)=>({id:'mat-'+i,kind:'inventory',role:'player-board',label:SDK.text('mat',{seat:i+1}),
   visibility:'public',count:hand.length}));
  const pair=offer?[offer.give[0],offer.want[0]]:p.actions[0]?.type==='propose'?[String(p.actions[0].give),String(p.actions[0].want)]:null;
  zones.push({id:'exchange',kind:'inventory',role:'exchange',count:0,visibility:'public',label:SDK.text('meta.name'),
   ...(pair?{note:SDK.text('terms.'+pair.join('-'))}:{}),
   controls:p.actions.map(command=>({command,label:SDK.text('act.'+command.type)}))});
  return {contractVersion:1,id:'market',family:'board',geometry:{topology:'fixed'},zones,
   inventoryLayout:{zones:zones.map(zone=>zone.id)},objects:hands.flatMap((hand,i)=>hand.map((id,index)=>({
    ref:{namespace:'token',id},zone:'mat-'+i,index,visual:{kind:'token',value:id==='red'?1:2,label:SDK.text(id)}
   }))),players:hands.map((_,player)=>({player,metrics:[]})),interactions:[]};
 }
};
globalThis.PlayroomPackPresentation=presentation;
