(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory;
  root.PlayroomPackDefinitionFactory=factory;
})(globalThis,function(ports,G){
  'use strict';
  const event=(name,actor,params={})=>({type:'battleship.'+name,actor,params,visibility:{kind:'public'}});
  function create({playerCount,firstPlayer,preset,rng,options={}}){
    if(playerCount!==2||!G.fleets[preset]||![0,1].includes(firstPlayer))throw Error('BATTLESHIP_OPTIONS_INVALID');
    return {playerCount,turn:firstPlayer,status:'playing',winners:[],rng,preset,
      data:{announceSinking:options.announceSinking!=='off',ships:[[],[]],shots:[[],[]],marks:[[],[]],sunk:[[],[]],
        phase:'setup',starter:firstPlayer,orientation:[false,false],ready:[false,false],setupVersions:[0,0]}};
  }
  function validate(position){
    const d=position.data,sizes=G.fleets[position.preset];
    if(!sizes||!Number.isSafeInteger(position.rng)||position.rng<0||position.rng>4294967295||
       !['setup','battle'].includes(d.phase)||![0,1].includes(d.starter)||
       d.setupVersions!==undefined&&(!Array.isArray(d.setupVersions)||d.setupVersions.length!==2||!d.setupVersions.every(v=>Number.isSafeInteger(v)&&v>=0))||
       !Array.isArray(d.orientation)||d.orientation.length!==2||!d.orientation.every(v=>typeof v==='boolean')||
       !Array.isArray(d.ready)||d.ready.length!==2||!d.ready.every(v=>typeof v==='boolean')||
       !Array.isArray(d.ships)||d.ships.length!==2||!Array.isArray(d.shots)||d.shots.length!==2)return false;
    for(let p=0;p<2;p++){
      if(!G.validFleet(d.ships[p],sizes,d.ready[p])||
         !Array.isArray(d.shots[p])||new Set(d.shots[p].map(x=>x.cell)).size!==d.shots[p].length||
         !d.shots[p].every(x=>x&&Number.isInteger(x.cell)&&x.cell>=0&&x.cell<100&&typeof x.hit==='boolean'))return false;
    }
    return (d.phase==='setup'||d.ready.every(Boolean))&&typeof d.announceSinking==='boolean'&&
      Array.isArray(d.marks)&&d.marks.length===2&&d.marks.every(row=>Array.isArray(row)&&row.every(cell=>Number.isInteger(cell)&&cell>=0&&cell<100))&&
      Array.isArray(d.sunk)&&d.sunk.length===2;
  }
  function actions(position,actor,visibleOnly=false){
    if(position.status!=='playing'||![0,1].includes(actor)||position.data.phase!=='setup'&&position.turn!==actor)return [];
    const d=position.data;
    if(d.phase==='battle'){
      const unavailable=new Set(d.marks[actor]),choices=[];
      for(const shot of d.shots[actor])unavailable.add(shot.cell);
      for(let cell=0;cell<100;cell++)if(!unavailable.has(cell))choices.push({command:{type:'fire',cell},visibility:'public'});
      return choices;
    }
    if(d.ready[actor])return [];
    const existing=d.ships[actor],remaining=G.fleets[position.preset].slice();
    for(const ship of existing)remaining.splice(remaining.indexOf(ship.length),1);
    const pending=visibleOnly?d.fleetPending??null:null;
    const commands=pending===null?[{type:'auto'},{type:'orient'}]:[];
    if(!remaining.length&&pending===null&&(!visibleOnly||G.validFleet(existing,G.fleets[position.preset],true)))commands.push({type:'ready'});
    if(remaining.length&&pending===null){
      const blocked=visibleOnly?new Uint8Array(100):G.blockedCells(existing,true);
      for(const size of new Set(remaining))G.visitPlacements(blocked,size,(start,vertical)=>{
        commands.push({type:'place',size,start,vertical});
      },visibleOnly?(size>1&&d.orientation[actor]):undefined);
    }
    for(let ship=0;ship<existing.length;ship++){
      if(pending!==null&&ship!==pending)continue;
      commands.push({type:'remove',ship});
      const current=existing[ship],verticalNow=current.length>1&&current[1]-current[0]===10;
      const others=existing.filter((_,index)=>index!==ship);
      const blocked=visibleOnly?new Uint8Array(100):G.blockedCells(others,true);
      // Only the local draft can retain a rotated footprint that conflicts.
      if(visibleOnly&&current.length>1)commands.push({type:'move',ship,...G.rotateShip(current)});
      G.visitPlacements(blocked,current.length,(start,vertical)=>{
        if(start!==current[0]||vertical!==verticalNow)commands.push({type:'move',ship,start,vertical});
      },visibleOnly?verticalNow:undefined);
    }
    // Neither fleet setup choices nor their availability are public information.
    return commands.map(command=>({command,visibility:'private'}));
  }
  // Cells are grouped by decreasing ship size in the preset's canonical order.
  // The owner's setup version lets the other player confirm independently.
  function inputs(position,actor){
    const d=position.data;
    if(d.phase!=='setup'||d.ready[actor])return [];
    const length=G.fleets[position.preset].reduce((total,size)=>total+size,0);
    return [{visibility:'private',command:{type:'confirm-fleet',version:d.setupVersions?.[actor]??0},
      fields:{cells:{kind:'integer-list',min:0,max:99,length}}}];
  }
  function draft(p){
    if(p.status!=='playing'||p.data.phase!=='setup'||p.actor!==p.viewer||p.viewer<0||p.data.ready[p.actor])return null;
    return {mode:'layout',select:['place','move','remove','auto','orient'],commit:['ready']};
  }
  function editDraft(p,previous,action,seed){
    if(!draft(p))throw Error('FLEET_DRAFT_UNAVAILABLE');
    const actor=p.actor,sizes=G.fleets[p.preset],d=p.data;
    let ships=previous?previous.ships:d.ships[actor],vertical=previous?previous.vertical:d.orientation[actor];
    let pending=previous?.pending??null;
    const validDraft=()=>G.validFleet(ships,sizes,false,{noTouch:false,overlapIndex:pending});
    if(typeof vertical!=='boolean'||pending!==null&&(!Number.isInteger(pending)||pending<0||pending>=ships?.length)||!validDraft())throw Error('FLEET_LAYOUT_INVALID');
    if(action){
      if(pending!==null&&(!['move','remove'].includes(action.type)||action.ship!==pending))throw Error('FLEET_LAYOUT_INVALID');
      if(action.type==='auto')ships=G.autoPlace({rng:seed},[],sizes,true,ports.random);
      else if(action.type==='orient')vertical=!vertical;
      else if(action.type!=='ready'){
        const index=action.ship;
        if(action.type!=='place'&&(!Number.isInteger(index)||!ships[index]))throw Error('FLEET_SHIP_INVALID');
        ships=ships.slice();
        if(action.type==='remove'){
          ships.splice(index,1);pending=null;
        }else{
          const size=action.type==='place'?action.size:ships[index].length;
          if(!['place','move'].includes(action.type)||!sizes.includes(size)||!Number.isInteger(action.start)||action.start<0||action.start>=100||typeof action.vertical!=='boolean')throw Error('FLEET_PLACEMENT_INVALID');
          const footprint=G.cells(action.start,size,action.vertical);
          const others=ships.filter((_,i)=>i!==index);
          const rotates=action.type==='move'&&size>1&&G.rotateShip(ships[index]).vertical===action.vertical;
          if(!footprint||rotates&&G.rotateShip(ships[index]).start!==action.start)throw Error('FLEET_PLACEMENT_INVALID');
          const destination=action.type==='place'?ships.length:index;
          ships[destination]=footprint;
          // Overlap holds exactly one ship. Neighbouring footprints are
          // editable conflicts and can be resolved from either ship.
          pending=G.valid(others,footprint,false)?null:destination;
        }
      }
      if(!validDraft()||action.type==='ready'&&!G.validFleet(ships,sizes,true))throw Error('FLEET_LAYOUT_INVALID');
    }
    // Opponent readiness can change while this private layout remains open.
    // Always combine the local selection with the latest authorized facts.
    const data={...d,ships:d.ships.slice(),orientation:d.orientation.slice(),fleetCounts:d.fleetCounts.slice(),fleetPending:pending,fleetConflicts:[...G.conflicts(ships)]};
    data.ships[actor]=ships;data.orientation[actor]=vertical;
    data.fleetCounts[actor]=[...new Set(sizes)].map(size=>({size,count:sizes.filter(n=>n===size).length-ships.filter(s=>s.length===size).length}));
    const result={selection:{ships,vertical,...(pending!==null?{pending}:{})},data};
    if(action?.type==='ready')result.command={type:'confirm-fleet',version:d.setupVersions?.[actor]??0,cells:ships.slice().sort((a,b)=>b.length-a.length).flat()};
    return result;
  }
  function reduce(position,actor,a){
    // The model lends an immutable position. Copy only the branches we write.
    const d={...position.data},next={...position,data:d},events=[];
    if(d.phase==='setup'){
      d.setupVersions=d.setupVersions?.slice()||[0,0];d.setupVersions[actor]++;
      if(a.type==='orient'){
        d.orientation=d.orientation.slice();d.orientation[actor]=!d.orientation[actor];
      }
      else if(a.type==='ready'||a.type==='confirm-fleet'){
        if(a.type==='confirm-fleet'){
          let offset=0;
          const ships=G.fleets[position.preset].map(size=>{
            const ship=a.cells.slice(offset,offset+size);offset+=size;return ship;
          });
          // The model validates the resulting ready fleet before committing.
          d.ships=d.ships.slice();d.ships[actor]=ships;
        }
        d.ready=d.ready.slice();d.ready[actor]=true;events.push(event('ready',actor));
        if(d.ready.every(Boolean)){d.phase='battle';next.turn=d.starter;events.push(event('started',null));}
        else next.turn=1-actor;
      }else{
        d.ships=d.ships.slice();
        if(a.type==='auto')d.ships[actor]=G.autoPlace(next,[],G.fleets[next.preset],true,ports.random);
        else{
          const ships=d.ships[actor]=d.ships[actor].slice();
          if(a.type==='place')ships.push(G.cells(a.start,a.size,a.vertical));
          if(a.type==='move')ships[a.ship]=G.cells(a.start,ships[a.ship].length,a.vertical);
          if(a.type==='remove')ships.splice(a.ship,1);
        }
        events.push(event('arranged',actor,{operation:a.type}));
      }
    }else{
      const opponent=1-actor,ship=d.ships[opponent].find(ship=>ship.includes(a.cell)),hit=!!ship;
      d.shots=d.shots.slice();
      const shots=d.shots[actor]=[...d.shots[actor],{cell:a.cell,hit}];
      ports.random(next);
      const byCell=hit?new Map(shots.map(shot=>[shot.cell,shot])):null;
      const sunk=hit&&ship.every(cell=>byCell.get(cell)?.hit);
      if(sunk){
        d.sunk=d.sunk.slice();d.sunk[actor]=[...d.sunk[actor],ship];
        if(d.announceSinking){
          d.marks=d.marks.slice();
          d.marks[actor]=[...new Set([...d.marks[actor],...G.halo(ship).filter(cell=>!byCell.has(cell))])];
        }
      }
      events.push(event('fired',actor,{cell:a.cell,hit,sunk:!!(sunk&&d.announceSinking)}));
      if(hit&&d.ships[opponent].every(ship=>ship.every(cell=>byCell.has(cell)))){
        next.status='finished';next.winners=[actor];events.push(event('won',actor));
      }else if(next.preset==='classic'||!hit)next.turn=opponent;
    }
    return {position:next,events,turnEnded:position.data.phase==='battle',roundEnded:position.data.phase==='battle'&&next.turn!==actor&&next.turn===d.starter};
  }
  function project(position,viewer){
    const d={...position.data},setup=d.phase==='setup',sizes=G.fleets[position.preset];
    d.fleetCounts=d.ships.map((ships,player)=>{
      // Fleet composition is public; reserve its indicators before hidden placement.
      if(setup&&player!==viewer)return [...new Set(sizes)].map(size=>({size,count:sizes.filter(n=>n===size).length}));
      if(!setup&&position.status!=='finished'&&!d.announceSinking&&player!==viewer)return null;
      return [...new Set(sizes)].map(size=>({size,count:sizes.filter(n=>n===size).length-
        (setup?ships.filter(ship=>ship.length===size).length:d.sunk[1-player].filter(ship=>ship.length===size).length)}));
    });
    if(position.status!=='finished'){
      d.ships=d.ships.map((ships,player)=>player===viewer?ships:setup?[]:ships.map(ship=>ship.map(()=>null)));
      if(!d.announceSinking)d.sunk=d.sunk.map((ships,player)=>player===1-viewer?ships:[]);
    }
    return d;
  }
  function bot(projection,actor,commands,memory,context={}){
    const ready=commands.find(a=>a.type==='ready'),auto=commands.find(a=>a.type==='auto');
    if(ready||auto)return ready||auto;
    const d=projection.data,shots=d.shots[actor],knownSunk=d.announceSinking?d.sunk[actor]:[];
    const sunkCells=new Set(knownSunk.flat()),hits=shots.filter(shot=>shot.hit&&!sunkCells.has(shot.cell)).map(shot=>shot.cell);
    const available=new Set(commands.map(command=>command.cell)),score=new Map();
    if(hits.length&&(context.depth??2)===1){
      for(const hit of hits)for(const cell of [hit-10,hit+10,...(hit%10?[hit-1]:[]),...(hit%10<9?[hit+1]:[])])if(available.has(cell))score.set(cell,1);
    }else if(hits.length){
      const blocked=new Set([...shots.filter(shot=>!shot.hit).map(shot=>shot.cell),...d.marks[actor],...sunkCells]);
      const counts=new Map();
      for(const size of G.fleets[projection.preset])counts.set(size,(counts.get(size)||0)+1);
      for(const ship of knownSunk)counts.set(ship.length,Math.max(0,(counts.get(ship.length)||0)-1));
      const hitSet=new Set(hits);
      for(const [length,count] of counts){
        if(!count)continue;
        const visited=new Set();
        // Only lines containing a hit can score. Visit each such placement once
        // per orientation, and weight it by the number of unsunk ships of its size.
        for(const hit of hits)for(const vertical of [false,true]){
          const stride=vertical?10:1,offsetLimit=vertical?Math.floor(hit/10):hit%10;
          for(let offset=0;offset<length&&offset<=offsetLimit;offset++){
            const start=hit-offset*stride,key=2*start+Number(vertical);
            if(visited.has(key))continue;
            visited.add(key);
            const line=G.cells(start,length,vertical);
            if(!line||line.some(cell=>blocked.has(cell)))continue;
            if(G.halo(line).some(cell=>hitSet.has(cell)&&!line.includes(cell)))continue;
            const matched=line.filter(cell=>hitSet.has(cell)).length,weight=count*matched*matched;
            for(const cell of line)if(available.has(cell))score.set(cell,(score.get(cell)||0)+weight);
          }
        }
      }
    }
    const best=Math.max(0,...score.values()),choices=best?commands.filter(a=>score.get(a.cell)===best):commands;
    const randomState={rng:context.rng??1};
    return choices[Math.floor(ports.random(randomState)*choices.length)];
  }
  function result(position){
    const values=[0,1].map(player=>position.winners.includes(player)?1:0);
    return {winners:position.winners,lastPlayers:position.winners.length===1?[1-position.winners[0]]:[],places:values.map(value=>value?1:2),metrics:[{id:'wins',values},
      {id:'hits',values:position.data.shots.map(shots=>shots.filter(shot=>shot.hit).length)}]};
  }
  function localChoices(p){if(p.actor<0||p.status!=='playing'||p.data.phase==='setup'&&p.actor!==p.viewer)return [];return actions(p,p.actor,true);}
 return Object.freeze({contractVersion:1,id:'fleet-grid',minPlayers:2,maxPlayers:2,rounds:true,draft,editDraft,inputs,structuredCommandTypes:['confirm-fleet'],preparing:position=>position.data.phase==='setup',botContext:position=>({rng:position.rng}),decisionWindow:position=>position.status==='playing'&&position.data.phase==='setup'?{id:'fleet-setup',participants:[0,1],ready:[0,1].filter(i=>position.data.ready[i]),versions:{0:position.data.setupVersions?.[0]||0,1:position.data.setupVersions?.[1]||0}}:null,create,validate,actions,localChoices,reduce,project,bot,result});
});
