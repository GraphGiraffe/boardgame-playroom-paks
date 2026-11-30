type TradeOffer = {id:number;from:number;to:number;give:string[];want:string[]};
type TradeState = {hands:string[][];serial:number;offer:TradeOffer|null};
declare const PlayroomPackDomain:{itemExchange:{
 propose(state:TradeState,actor:number,to:number,give:string[],want:string[]):TradeState;
 answer(state:TradeState,actor:number,id:number,decision:string):TradeState;
 offerFor(state:TradeState,viewer:number):TradeOffer|null;
}};
