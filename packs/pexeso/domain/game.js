// Pure memory game. Bot knowledge contains only publicly revealed card IDs.
(function(root,factory){
  const visibility=root.PlayroomPackDomain?.tileVisibility||(typeof require==='function'?require('../../../shared/domain/tile-visibility.js'):null);
  const memory=root.PlayroomCardMemory||(typeof require==='function'?require('../../../shared/domain/card-memory.js'):null);
  const create=(ports,deck)=>factory(ports,deck,visibility,memory);
  if(typeof module==='object'&&module.exports)module.exports=create;
  root.PlayroomPackDefinitionFactory=create;
})(globalThis,function(ports,Deck,visibility,CardMemory){
  'use strict';
  const characters=['crescent','triangle','square','circle','star','rectangle','diamond','hexagon'];
  const botLevels={easy:{memory:4,error:.45},medium:{memory:8,error:.30},hard:{memory:12,error:.15}};
  const colors=['red','orange','yellow','green','blue','purple'];
  const cartoonCards=()=>characters.flatMap(shape=>colors.flatMap(color=>['a','b'].map(copy=>({id:shape+'-'+color+'-'+copy,character:shape+'-'+color,shape,color}))));
  const cardsFor=size=>size===96?cartoonCards():Deck.create(size);
  // Each catalog belongs to a deck design. Positions only reveal a subset.
  const catalogs=new Map();
  function catalog(size){
    if(!catalogs.has(size))catalogs.set(size,new Map(cardsFor(size).map(card=>[card.id,card])));
    return catalogs.get(size);
  }
  const signatures=new WeakMap();
  function signature(card){
    if(!signatures.has(card))signatures.set(card,JSON.stringify(card));
    return signatures.get(card);
  }
  function cartoonPairs(position){
    const shapes=ports.shuffle([...characters],position),palette=ports.shuffle([...colors],position);
    // Visit every shape before repeating one; each round gives it a new color.
    return palette.flatMap((_,round)=>shapes.map((shape,index)=>shape+'-'+palette[(index+round)%palette.length]));
  }
  const pair=card=>card?.character|| (card.joker?'joker':`${card.rank}-${['♥','♦'].includes(card.suit)?'red':'black'}`);
  const pairCount=(preset,total)=>({easy:8,medium:12,hard:18,full:total})[preset];
  function prepareLobby({preset,options,rng}){
    if(options.deck!=null&&options.deck!=='cartoon')return null;
    const pairs=cartoonPairs({rng}),count=pairCount(preset,pairs.length);
    if(!count)throw Error('PEXESO_PRESET_INVALID');
    // Share an unordered inventory. The match uses independent shuffle entropy.
    return {kind:'character-face',items:pairs.slice(0,count)};
  }
  const fact=(name,actor,params={})=>({type:'pexeso.'+name,actor,params,visibility:{kind:'public'}});
  function create({playerCount,firstPlayer,preset,rng,options={}}){
    const size=options.deck==null||options.deck==='cartoon'?96:[36,52,54].includes(Number(options.deck))?Number(options.deck):52;
    const position={playerCount,turn:firstPlayer,status:'playing',winners:[],rng,preset,data:{}};
    const groups={};for(const card of cardsFor(size))(groups[pair(card)]??=[]).push(card);
    // Standard decks keep their accepted subset; cartoon pairs vary with the seed.
    const prepared=options.lobbySetup;
    const keys=size===96?(prepared?.items??cartoonPairs(position)):Object.keys(groups);
    const count=pairCount(preset,size===96?characters.length*colors.length:keys.length);
    if(!count)throw Error('PEXESO_PRESET_INVALID');
    if(prepared&&(size!==96||prepared.kind!=='character-face'||!Array.isArray(keys)||keys.length!==count||
      new Set(keys).size!==count||keys.some(key=>!Object.hasOwn(groups,key))))throw Error('PEXESO_LOBBY_SETUP_INVALID');
    position.data={deckSize:size,board:ports.shuffle(keys.slice(0,Math.min(count,keys.length)).flatMap(key=>groups[key]),position),
      matched:[],flipped:[],phase:'first',scores:Array(playerCount).fill(0),seen:{},seenOrder:[]};
    return position;
  }
  function validate({data:d,playerCount,rng}){
    if(!Number.isSafeInteger(rng)||rng<0||rng>4294967295||![36,52,54,96].includes(d.deckSize)||
      !Array.isArray(d.board)||d.board.length%2||d.board.length<16||d.board.length>d.deckSize)return false;
    const cards=catalog(d.deckSize);
    if(new Set(d.board.map(card=>card.id)).size!==d.board.length||!d.board.every(card=>cards.has(card.id)&&signature(cards.get(card.id))===JSON.stringify(card)))return false;
    const groups=new Map();for(const card of d.board)groups.set(pair(card),(groups.get(pair(card))||0)+1);if([...groups.values()].some(count=>count!==2))return false;
    const indices=list=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(index=>Number.isInteger(index)&&index>=0&&index<d.board.length);
    return indices(d.matched)&&indices(d.flipped)&&d.flipped.every(index=>!d.matched.includes(index))&&
      ['first','second','reveal'].includes(d.phase)&&d.flipped.length==={first:0,second:1,reveal:2}[d.phase]&&
      Array.isArray(d.scores)&&d.scores.length===playerCount&&d.scores.every(value=>Number.isInteger(value)&&value>=0)&&
      d.scores.reduce((a,b)=>a+b,0)*2===d.matched.length&&d.seen&&typeof d.seen==='object'&&
      CardMemory.validOrder(d.seen,d.seenOrder)&&Object.entries(d.seen).every(([index,id])=>d.board[index]?.id===id);
  }
  function actions(position,actor){
    if(position.status!=='playing'||actor!==position.turn)return [];
    const d=position.data;
    const unavailable=new Set(d.matched);
    if(d.phase!=='reveal')for(const index of d.flipped)unavailable.add(index);
    return d.board.flatMap((_,index)=>!unavailable.has(index)?
      [{command:{type:'flip',index},visibility:'public'}]:[]);
  }
  function reduce(position,actor,action){
    const previous=position.data;
    // Cards keep their identity and order while a flip updates the two slots
    // and the public memory. Copy scoring only when the pair actually matches.
    const d={...previous,flipped:previous.phase==='reveal'?[]:previous.flipped.slice(),seen:{...previous.seen}};
    const next={...position,data:d},events=[];
    d.flipped.push(action.index);
    d.seenOrder=CardMemory.remember(d.seen,d.seenOrder,action.index);
    d.seen[action.index]=d.board[action.index].id;
    events.push(fact('flipped',actor,{index:action.index}));
    if(d.flipped.length===1)d.phase='second';
    else{
      const [i,j]=d.flipped;
      if(pair(d.board[i])===pair(d.board[j])){
        d.matched=[...d.matched,i,j];d.scores=d.scores.slice();d.scores[actor]++;d.flipped=[];d.phase='first';events.push(fact('matched',actor));
        if(d.matched.length===d.board.length){
          const high=Math.max(...d.scores),winners=d.scores.flatMap((value,index)=>value===high?[index]:[]);
          next.status='finished';next.winners=winners.length===position.playerCount?[]:winners;
          events.push(fact('finished',null));
        }
      }else{
        d.phase='reveal';next.turn=(actor+1)%position.playerCount;
        events[0].params.closeAfter=600;events.push(fact('mismatch',actor));
      }
    }
    return {position:next,events,turnEnded:action.type==='flip'&&position.data.phase==='second'};
  }
  function project(position){
    const {seen,seenOrder,board,...visible}=position.data;
    return {...visible,board:visibility.revealIndices(board,visible.matched,visible.flipped)};
  }
  function observe(position){return {seen:{...position.data.seen},order:position.data.seenOrder??null};}
  function bot(projection,actor,commands,memory,context={}){
    const d=projection.data,cards=catalog(d.deckSize);
    const random=context.random||(()=>.5),difficulty=context.difficulty||'medium',level=botLevels[difficulty];
    const remembered=CardMemory.recall(memory.seen,memory.order,level.memory,d.matched);
    const knownCard=index=>cards.get(remembered[index]);
    const known=commands.filter(action=>knownCard(action.index)),unseen=commands.filter(action=>!knownCard(action.index));
    const pick=pool=>pool[Math.floor(random()*pool.length)];
    const explore=pool=>pick(pool?.length?pool:difficulty==='easy'?commands:unseen.length?unseen:commands);
    const gap=Math.max(...d.scores.filter((_,seat)=>seat!==actor))-d.scores[actor];
    const remainingPairs=(d.board.length-d.matched.length)/2;
    // Taking a known pair secures the lead even if a rival gets every remaining pair.
    const securesWin=gap<2-remainingPairs;
    const mistake=random()<level.error&&gap>=0&&!securesWin;
    if(d.phase==='second'){
      const wanted=pair(d.board[d.flipped[0]]??knownCard(d.flipped[0])),match=known.find(action=>pair(knownCard(action.index))===wanted);
      const alternatives=commands.filter(action=>!knownCard(action.index)||pair(knownCard(action.index))!==wanted);
      return match&&(!mistake||!alternatives.length)?match:explore(alternatives);
    }
    const pairs=known.filter(action=>known.some(other=>other.index!==action.index&&pair(knownCard(action.index))===pair(knownCard(other.index))));
    // A sure pair keeps the turn. Explore mainly when trailing and there is room to recover.
    const curiosity=remainingPairs>=3?(gap>1?.24:gap>0?.12:0):0;
    if(pairs.length&&!mistake){
      if(unseen.length&&random()<curiosity)return pick(unseen);
      return pick(pairs);
    }
    return explore();
  }
  function result(position){const values=position.data.scores;return {winners:position.winners,
    places:values.map(value=>1+new Set(values.filter(other=>other>value)).size),metrics:[{id:'pairs',values}]};}
  function localChoices(p){if(p.actor<0||p.status!=='playing')return [];return actions(p,p.actor);}
 return Object.freeze({contractVersion:1,id:'pexeso',localViewEvents:'none',minPlayers:2,maxPlayers:4,botHandlesDifficulty:true,prepareLobby,create,validate,actions,localChoices,reduce,project,observe,bot,result});
});
