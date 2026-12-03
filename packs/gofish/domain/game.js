(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;root.PlayroomPackDefinitionFactory=factory;})(globalThis,function(ports,Deck){
  'use strict';
  const fact=(name,actor,params={})=>({type:'gofish.'+name,actor,params,visibility:{kind:'public'}});
  function book(position,player,events){
    const d=position.data,hand=d.hands[player];
    for(const rank of new Set(hand.map(card=>card.rank))){
      const cards=hand.filter(card=>card.rank===rank),need=rank===15?2:4;
      if(cards.length===need){d.hands[player]=d.hands[player].filter(card=>card.rank!==rank);d.books[player].push(rank);d.bookCards[player].push(cards[0]);events.push(fact('booked',player,{rank,count:need,cards}));}
    }
  }
  function finish(position,events){
    const d=position.data;
    if(d.books.flat().length===Math.ceil(d.deckSize/4)||!d.drawPile.length&&d.hands.every(hand=>!hand.length)){
      const scores=d.books.map(row=>row.length),top=Math.max(...scores),winners=scores.flatMap((value,index)=>value===top?[index]:[]);
      position.status='finished';position.winners=winners.length===position.playerCount?[]:winners;events.push(fact('finished',null));return true;
    }
    return false;
  }
  function takeFromStock(d,player,events){
    const card=d.drawPile.pop();
    d.hands[player].push(card);
    // A hidden arrival can invalidate any public absence for this seat.
    d.absentRanks[player]=0;
    events.push(fact('drawn',player));
    return card;
  }
  function advance(position,from,events){
    const d=position.data;if(finish(position,events))return;
    for(let step=1;step<=position.playerCount;step++){
      const player=(from+step)%position.playerCount;
      if(!d.hands[player].length&&d.drawPile.length){takeFromStock(d,player,events);book(position,player,events);}
      if(d.hands[player].length){position.turn=player;return;}
    }
    finish(position,events);
  }
  function create({playerCount,firstPlayer,preset,rng,openHands,options={}}){
    const size=[36,52,54].includes(Number(options.deck))?Number(options.deck):52;
    const position={playerCount,turn:firstPlayer,status:'playing',winners:[],rng,preset,openHands:!!openHands,data:{}};
    const cards=ports.shuffle(Deck.create(size),position),hands=Array.from({length:playerCount},()=>[]),count=playerCount===2?7:5;
    for(let index=0;index<count;index++)for(const hand of hands)if(cards.length)hand.push(cards.pop());
    position.data={firstPlayer,deckSize:size,hands,drawPile:cards,books:Array.from({length:playerCount},()=>[]),bookCards:Array.from({length:playerCount},()=>[]),attempts:Array(playerCount).fill(0),absentRanks:Array(playerCount).fill(0)};
    const events=[];for(let player=0;player<playerCount;player++)book(position,player,events);
    if(!hands[firstPlayer].length)advance(position,firstPlayer,events);
    return {position,events};
  }
  function validate(position){
    const d=position.data,n=position.playerCount;
    if(![36,52,54].includes(d.deckSize)||!Array.isArray(d.hands)||d.hands.length!==n||!d.hands.every(Array.isArray)||!Array.isArray(d.books)||d.books.length!==n||!d.books.every(Array.isArray)||!Array.isArray(d.drawPile))return false;
    if(!Array.isArray(d.bookCards)||d.bookCards.length!==n||d.bookCards.some((row,p)=>!Array.isArray(row)||row.length!==d.books[p].length||row.some((card,i)=>!card||card.rank!==d.books[p][i]||!Deck.create(d.deckSize).some(c=>c.id===card.id&&c.suit===card.suit&&c.rank===card.rank))))return false;
    const deck=Deck.create(d.deckSize),known=new Set(deck.map(card=>card.id)),all=[...d.hands.flat(),...d.drawPile,...d.books.flat().flatMap(rank=>deck.filter(card=>card.rank===rank))];
    return Number.isSafeInteger(position.rng)&&position.rng>=0&&position.rng<=4294967295&&
      all.length===d.deckSize&&new Set(all.map(card=>card.id)).size===all.length&&all.every(card=>known.has(card.id))&&
      d.books.every(row=>row.every(rank=>Number.isInteger(rank)&&rank>=(d.deckSize===36?6:2)&&rank<=(d.deckSize===54?15:14)))&&
      new Set(d.books.flat()).size===d.books.flat().length&&Array.isArray(d.attempts)&&d.attempts.length===n&&d.attempts.every(value=>Number.isInteger(value)&&value>=0)&&
      Array.isArray(d.absentRanks)&&d.absentRanks.length===n&&d.absentRanks.every(mask=>Number.isInteger(mask)&&mask>=0&&mask<=0xffff);
  }
  function actions(position,actor){
    if(position.status!=='playing'||actor!==position.turn)return [];
    const d=position.data,ranks=[...new Set(d.hands[actor].map(card=>card.rank))],targets=d.hands.flatMap((hand,player)=>player!==actor&&hand.length?[player]:[]);
    const commands=!ranks.length||!targets.length?(d.drawPile.length?[{type:'draw'}]:[]):d.hands[actor].flatMap(card=>targets.map(target=>({type:'ask',rank:card.rank,target,cardId:card.id})));
    // Even the set of available ranks reveals the actor's private hand.
    return commands.map(command=>({command,visibility:'private'}));
  }
  function reduce(position,actor,action){
    const next=JSON.parse(JSON.stringify(position)),d=next.data,events=[];
    if(action.type==='draw'){
      takeFromStock(d,actor,events);book(next,actor,events);advance(next,actor,events);
      return {position:next,events,roundEnded:next.turn!==actor&&((next.turn-d.firstPlayer+position.playerCount)%position.playerCount)<=((actor-d.firstPlayer+position.playerCount)%position.playerCount),turnEnded:next.turn!==actor||next.status==='finished'};
    }
    d.attempts[actor]++;
    const given=d.hands[action.target].filter(card=>card.rank===action.rank);
    events.push(fact('asked',actor,{target:action.target,rank:action.rank,card:{...d.hands[actor].find(card=>card.id===action.cardId)}}));
    // The table saw the request: all matching cards were handed over,
    // or the recipient of the request had none.
    const rankMask=1<<action.rank;
    d.absentRanks[action.target]|=rankMask;
    if(given.length){
      d.absentRanks[actor]&=~rankMask;
      d.hands[action.target]=d.hands[action.target].filter(card=>card.rank!==action.rank);d.hands[actor].push(...given);
      events.push(fact('given',action.target,{target:actor,count:given.length}));book(next,actor,events);
      if(!finish(next,events)&&!d.hands[actor].length)advance(next,actor,events);
    }else{
      events.push(fact('absent',action.target,{target:actor,rank:action.rank}));
      if(d.drawPile.length){
        const booksBefore=d.books[actor].length,card=takeFromStock(d,actor,events);book(next,actor,events);
        if(card.rank===action.rank&&d.books[actor].length===booksBefore&&d.hands[actor].length){events.push(fact('repeat',actor));finish(next,events);return {position:next,events,roundEnded:next.turn!==actor&&((next.turn-d.firstPlayer+position.playerCount)%position.playerCount)<=((actor-d.firstPlayer+position.playerCount)%position.playerCount),turnEnded:next.turn!==actor||next.status==='finished'};}
      }
      advance(next,actor,events);
    }
    return {position:next,events,roundEnded:next.turn!==actor&&((next.turn-d.firstPlayer+position.playerCount)%position.playerCount)<=((actor-d.firstPlayer+position.playerCount)%position.playerCount),turnEnded:next.turn!==actor||next.status==='finished'};
  }
  function project(position,viewer){const d=JSON.parse(JSON.stringify(position.data));
    d.hands=d.hands.map((hand,player)=>position.openHands||player===viewer?hand:hand.map(()=>({hidden:true})));
    d.drawPile=d.drawPile.map(()=>({hidden:true}));return d;
  }
  const bot=(projection,actor,commands,memory,context={})=>{
    const d=projection.data,seen=new Set(),ranks=new Map();
    for(const card of d.hands[actor])ranks.set(card.rank,(ranks.get(card.rank)||0)+1);
    let best=-Infinity,pool=[];
    for(const c of commands){
      if(c.type!=='ask')return c;
      const key=c.target+':'+c.rank;if(seen.has(key))continue;seen.add(key);
      const hand=d.hands[c.target],visible=hand.filter(card=>!card.hidden&&card.rank===c.rank).length;
      const absent=Boolean(d.absentRanks[c.target]&(1<<c.rank))&&!visible;
      const score=visible*10+(context.depth===1?0:ranks.get(c.rank))+(context.depth===3?hand.length/10:0)-(absent?20:0);
      if(score>best){pool=[];best=score;}
      if(score===best)pool.push(c);
    }
    return pool[Math.floor((context.random?.()??0)*pool.length)];
  };
  function result(position){const values=position.data.books.map(row=>row.length);return {winners:position.winners,
    places:values.map(value=>1+new Set(values.filter(other=>other>value)).size),metrics:[{id:'books',values}]};}
  function localChoices(p){if(p.actor<0||p.status!=='playing'||p.audience==='public')return [];return actions(p,p.actor);}
 return Object.freeze({contractVersion:1,rounds:true,id:'gofish',localViewEvents:'none',turnOrder:p=>({players:p.data.hands.flatMap((h,i)=>h.length||p.data.drawPile.length?[i]:[])}),derivedFields:{ask:['rank']},minPlayers:2,maxPlayers:6,create,validate,actions,localChoices,reduce,project,bot,result});
});
