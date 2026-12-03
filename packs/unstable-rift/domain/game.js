(function(root){
  'use strict';
  const elements=['fire','water','air','earth'];
  const energy=[...elements,'light','dark'];
  const revealMs=300, resultMs=1200, defaultRecallMs=1500, settleMs=820, cancelMs=1220, tuneMs=460, turnIntroMs=1650;
  const recallOptions=[1000,defaultRecallMs,2500];
  const CardMemory=root.PlayroomCardMemory;
  const botLevels={
    easy:{memory:3,error:.45,bankAt:3,revealLimit:3},
    medium:{memory:6,error:.30,bankAt:5,revealLimit:4},
    hard:{memory:9,error:.15,bankAt:7,revealLimit:5}
  };
  const isCharge=(d,kind)=>d.stable.includes(kind)||kind==='light'||kind==='dark';

  function shuffle(cards,p){
    for(let i=cards.length-1;i>0;i--){
      p.rng=(Math.imul(p.rng,1664525)+1013904223)>>>0;
      const j=Math.floor(p.rng/4294967296*(i+1));
      [cards[i],cards[j]]=[cards[j],cards[i]];
    }
    return cards;
  }
  function reset(p){
    const [stable,unstable,...reserve]=shuffle([...elements],p);
    Object.assign(p.data,{stable:[stable],unstable,reserve,breaks:0,tuning:(p.data.tuning??0)+1});
  }
  function scoreCounts(stable,counts){
    const pairs=Math.min(counts.light,counts.dark);
    const base=stable.reduce((n,kind)=>n+counts[kind],0)+3*(counts.light-pairs);
    const multiplier=1+counts.dark-pairs;
    return {counts,pairs,base,multiplier,total:base*multiplier};
  }
  function score(d){
    const counts=Object.fromEntries(energy.map(kind=>[kind,0]));
    for(const index of d.open)counts[d.board[index]]++;
    return scoreCounts(d.stable,counts);
  }
  function observe(position){
    return {seen:{...position.data.seen},order:position.data.seenOrder??null};
  }
  function bot(projection,actor,commands,memory,context){
    if(!commands.length)return null;
    const d=projection.data,level=botLevels[context.difficulty];
    const bank=commands.find(command=>command.type==='bank');
    const reveals=commands.filter(command=>command.type==='reveal');
    const lead=d.scores[actor]-Math.max(...d.scores.filter((_,seat)=>seat!==actor));
    const afterBank=lead+d.total;
    const charges=d.slots.filter(slot=>isCharge(d,slot.kind)).length;
    const finishes=charges>d.stock;
    if(bank&&finishes&&afterBank>0)return bank;
    const memoryCards=CardMemory.recall(memory.seen,memory.order,level.memory);
    const unknown=[],safe=[],gainful=[];
    for(const action of commands){
      if(action.type!=='reveal')continue;
      const remembered=memoryCards[action.index];
      if(!remembered){unknown.push(action);continue;}
      if(remembered===d.unstable)continue;
      safe.push(action);
      if(!d.stable.includes(remembered)&&remembered!=='light'&&remembered!=='dark')continue;
      const {total}=scoreCounts(d.stable,{...d.counts,[remembered]:d.counts[remembered]+1});
      if(total>d.total)gainful.push({action,total});
    }
    gainful.sort((a,b)=>b.total-a.total);
    const revealed=d.slots.filter(slot=>slot.kind).length;
    // Adjust the target to the gap, the remaining deck and remembered danger.
    const urgency=afterBank<0?(d.stock<=8?2:1):lead>0?-1:0;
    const safeOptions=safe.length+unknown.length;
    const dangerDensity=reveals.length?(reveals.length-safeOptions)/reveals.length:0;
    const pressure=dangerDensity>.25?-1:d.stable.length>1?1:0;
    const threshold=Math.max(1,level.bankAt+urgency*2+pressure);
    const limit=Math.max(1,level.revealLimit+urgency+pressure);
    const needsComeback=finishes&&afterBank<0;
    const wantsToBank=bank&&(!unknown.length||!needsComeback&&d.total>0&&(d.total>=threshold||revealed>=limit));
    const protectLead=afterBank>0&&(lead>0||d.stock<=8);
    if(protectLead&&wantsToBank)return bank;
    if(!protectLead&&reveals.length&&context.random()<level.error)return reveals[Math.floor(context.random()*reveals.length)];
    if(gainful.length)return gainful[0].action;
    if(wantsToBank)return bank;
    const candidates=unknown.length?unknown:safe.length?safe:commands;
    return candidates[Math.floor(context.random()*candidates.length)];
  }
  const {enter:phase,due,follow}=root.PlayroomTurnStages;
  const recallDuration=d=>d.recallMs??defaultRecallMs;
  const turnTransitions={
    tune:{phase:'turn-intro',duration:turnIntroMs},
    'turn-intro':{phase:'play'},
    reveal:{phase:'play'},
    bank:{phase:'bank-recall',duration:recallDuration},
    break:{phase:'break-recall',duration:recallDuration}
  };
  const cue=(name,actor)=>({type:'rift.'+name,actor,params:{},visibility:{kind:'public'}});
  function finishTurn(p,now){
    const d=p.data,actor=p.turn,events=[];
    if(d.phase==='collect'){
      // Only collection replaces hidden stock or changes public scores.
      d.scores=d.scores.slice();
      d.scores[p.turn]+=score(d).total;
      const collected=d.open.filter(index=>isCharge(d,d.board[index]));
      const replenished=collected.length>0&&d.stock.length>0;
      // Retain the last collected face for historical projections and saved games.
      if(collected.length)d.discardTop=d.board[Math.max(...collected)];
      if(collected.length){
        d.board=d.board.slice();d.stock=d.stock.slice();d.seen={...d.seen};
        if(d.seenOrder)d.seenOrder=d.seenOrder.filter(slot=>!collected.includes(slot));
      }
      for(const index of collected){
        d.board[index]=d.stock.shift()??null;
        delete d.seen[index];
      }
      if(replenished)events.push(cue('refill',actor));
      if(d.board.includes(null)){
        p.status='finished';
        p.winners=d.scores.flatMap((value,player)=>value===Math.max(...d.scores)?[player]:[]);
      }
      d.open=[];
      if(p.status==='playing'){
        phase(d,'refill',now,540);
        return {position:p,events};
      }
    }else if(d.phase==='closing'&&d.breaks===0){
      d.stable=[...d.stable,d.reserve[0]];
      d.reserve=d.reserve.slice(1);
      d.breaks=1;
      d.tuning=(d.tuning??0)+1;
    }else reset(p);
    d.open=[];
    phase(d,p.status==='playing'?'tune':'play',now,p.status==='playing'?tuneMs:0);
    if(p.status==='playing'){
      p.turn=(p.turn+1)%p.playerCount;
      events.push(cue('tune',p.turn));
    }
    return {position:p,events,turnEnded:true};
  }

  root.PlayroomPackDefinition={
    contractVersion:1,id:'unstable-rift',minPlayers:2,maxPlayers:8,botHandlesDifficulty:true,observe,bot,
    create({playerCount,firstPlayer,rng,now=0,options={}}){
      const p={playerCount,turn:firstPlayer,status:'playing',winners:[],rng,data:{}};
      const n=playerCount+2;
      const deck=shuffle(energy.flatMap(kind=>Array(n*(elements.includes(kind)?2:1)).fill(kind)),p);
      const recallMs=recallOptions.includes(options.recallMs)?options.recallMs:defaultRecallMs;
      p.data={board:deck.splice(0,16),stock:deck,discardTop:null,open:[],seen:{},seenOrder:[],scores:Array(playerCount).fill(0),recallMs};
      reset(p);
      phase(p.data,'turn-intro',now,turnIntroMs);
      return p;
    },
    validate(p){
      const d=p.data;
      return Number.isInteger(p.rng)&&Array.isArray(d.board)&&d.board.length===16
        &&d.board.every(kind=>energy.includes(kind)||p.status==='finished'&&kind===null)
        &&Array.isArray(d.stock)&&d.stock.every(kind=>energy.includes(kind))
        &&(d.discardTop==null||energy.includes(d.discardTop))
        &&Array.isArray(d.open)&&d.open.every(i=>Number.isInteger(i)&&i>=0&&i<16)&&new Set(d.open).size===d.open.length
        &&(d.seen===undefined||d.seen&&typeof d.seen==='object'&&!Array.isArray(d.seen)&&
          Object.entries(d.seen).every(([index,kind])=>/^(?:[0-9]|1[0-5])$/.test(index)&&energy.includes(kind)&&d.board[index]===kind))
        &&d.scores.length===p.playerCount&&d.scores.every(n=>Number.isSafeInteger(n)&&n>=0)
        &&(d.breaks===0||d.breaks===1)&&d.stable.length===d.breaks+1
        &&[...d.stable,d.unstable,...d.reserve].length===4&&new Set([...d.stable,d.unstable,...d.reserve]).size===4
        &&[...d.stable,d.unstable,...d.reserve].every(kind=>elements.includes(kind))
        &&['play','reveal','bank','break','bank-recall','break-recall','collect','empty','refill','closing','tune','turn-intro'].includes(d.phase)
        &&CardMemory.validOrder(d.seen,d.seenOrder)
        &&(d.recallMs===undefined||recallOptions.includes(d.recallMs))
        &&Number.isSafeInteger(d.deadline)&&d.deadline>=0&&(d.phase==='play')===(d.deadline===0);
    },
    actions(p,actor){
      const d=p.data;
      if(p.status!=='playing'||actor!==p.turn||d.phase!=='play')return [];
      const choices=d.board.flatMap((_,index)=>d.open.includes(index)?[]:[{command:{type:'reveal',index},visibility:'public'}]);
      if(d.open.some(index=>isCharge(d,d.board[index])))choices.push({command:{type:'bank'},visibility:'public'});
      return choices;
    },
    reduce(previous,actor,command,{now}){
      const source=previous.data;
      const p={...previous,data:{...source,seen:source.seen??{}}},d=p.data;
      if(command.type==='bank'){
        phase(d,'bank',now,resultMs);
      }else{
        d.open=[...source.open,command.index];
        d.seen={...source.seen};
        // Remember public reveals only. Replenishment invalidates the old slot memory.
        d.seenOrder=CardMemory.remember(d.seen,d.seenOrder,command.index);
        d.seen[command.index]=d.board[command.index];
        if(d.board[command.index]===d.unstable)phase(d,'break',now,resultMs);
        else if(d.open.length===16&&!d.open.some(index=>isCharge(d,d.board[index])))phase(d,'empty',now,d.recallMs??defaultRecallMs);
        else phase(d,'reveal',now,revealMs);
      }
      const type=d.phase==='break'?'break':command.type;
      const events=[cue(type,actor)];
      if(type==='reveal'&&isCharge(d,d.board[command.index])){
        const kind=d.board[command.index];
        events.push(cue(kind==='light'||kind==='dark'?kind:'charge',actor));
      }
      return {position:p,events};
    },
    advance(previous,now){
      const d=previous.data;
      if(!due(d,now))return null;
      const p={...previous,data:{...d,seen:d.seen??{}}};
      if(follow(p.data,now,turnTransitions))return {position:p,events:[]};
      if(d.phase==='bank-recall'){
        const paired=score(d).pairs>0;
        phase(p.data,'collect',now,paired?cancelMs:settleMs);
        return {position:p,events:paired?[cue('cancel',p.turn)]:[]};
      }
      if(d.phase==='break-recall'){
        p.data.open=[];
        phase(p.data,'closing',now,300);
        return {position:p,events:[]};
      }
      return finishTurn(p,now);
    },
    project(p){
      const d=p.data;
      return {slots:d.board.map((kind,index)=>kind===null?{empty:true}:{kind:d.open.includes(index)?kind:null}),
        stable:d.stable,unstable:d.unstable,stock:d.stock.length,discardTop:d.discardTop??null,scores:d.scores,breaks:d.breaks,tuning:d.tuning??0,phase:d.phase,
        deadline:d.deadline,startedAt:d.startedAt,...score(d)};
    },
    score:p=>p.data.scores,
    result(p){
      const scores=p.data.scores;
      return {winners:p.winners,places:scores.map(n=>1+scores.filter(value=>value>n).length),metrics:[{id:'points',values:scores,order:'desc'}]};
    }
  };
})(globalThis);
