// Battleship geometry belongs to the pack, including its ten-column rules.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.PlayroomBattleshipGeometry=api;
})(globalThis,function(){
  'use strict';const fleets={russian:[4,3,3,2,2,2,1,1,1,1],classic:[5,4,3,3,2]};
 const cells=(start,length,vertical)=>{const r=Math.floor(start/10),c=start%10;if(vertical?r+length>10:c+length>10)return null;return Array.from({length},(_,i)=>start+(vertical?10*i:i));};
 function halo(ship){const out=new Set();for(const n of ship){const r=Math.floor(n/10),c=n%10;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(r+dr>=0&&r+dr<10&&c+dc>=0&&c+dc<10)out.add((r+dr)*10+c+dc);}return [...out];}
 function valid(existing,ship,noTouch){const occupied=new Set(existing.flatMap(x=>x));if(ship.some(n=>occupied.has(n)))return false;if(noTouch)for(const n of ship){const r=Math.floor(n/10),c=n%10;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if(r+dr>=0&&r+dr<10&&c+dc>=0&&c+dc<10&&occupied.has((r+dr)*10+c+dc))return false;}return true;}
 // A bitmap belongs to one fleet layout. All remaining ship sizes can visit
 // that same layout without allocating a coordinate array for every candidate.
 function blockedCells(existing,noTouch){
   const blocked=new Uint8Array(100);
   for(const ship of existing)for(const cell of noTouch?halo(ship):ship)blocked[cell]=1;
   return blocked;
 }
 // Check only the submitted footprint. The same rule accepts partial player
 // layouts and requires the full inventory when the fleet is confirmed.
 function validFleet(ships,sizes,complete,{noTouch=true,overlapIndex=null}={}){
   if(!Array.isArray(ships)||ships.length>sizes.length||complete&&ships.length!==sizes.length)return false;
   const remaining=sizes.slice(),blocked=new Uint8Array(100);
   for(const [shipIndex,ship] of ships.entries()){
     if(!Array.isArray(ship)||!ship.length)return false;
     const index=remaining.indexOf(ship.length);
     if(index<0)return false;
     const start=ship[0],stride=ship.length>1?ship[1]-start:1;
     if(stride!==1&&stride!==10||stride===1&&start%10+ship.length>10)return false;
     for(let i=0;i<ship.length;i++){
       const cell=ship[i];
       if(!Number.isInteger(cell)||cell<0||cell>=100||cell!==start+i*stride||shipIndex!==overlapIndex&&blocked[cell])return false;
     }
     remaining.splice(index,1);
     if(shipIndex!==overlapIndex)for(const cell of noTouch?halo(ship):ship)blocked[cell]=1;
   }
   return true;
 }
 function rotateShip(ship){
   const vertical=ship[1]-ship[0]!==10;
   const row=Math.floor(ship[0]/10),column=ship[0]%10,limit=10-ship.length;
   return {start:vertical?Math.min(row,limit)*10+column:row*10+Math.min(column,limit),vertical};
 }
 function conflicts(ships){
   const result=new Set();
   for(const [index,ship] of ships.entries()){
     const neighbours=new Set(halo(ship));
     for(let other=index+1;other<ships.length;other++)if(ships[other].some(cell=>neighbours.has(cell))){
       result.add(index);result.add(other);
     }
   }
   return result;
 }
 function visitPlacements(blocked,length,visit,orientation){
   // Start cell, then horizontal before vertical, is part of seeded auto-placement.
   for(let start=0;start<100;start++){
     if(blocked[start])continue;
     const horizontal=start%10+length<=10,vertical=length>1&&Math.floor(start/10)+length<=10;
     for(let direction=orientation===true?1:0;direction<(orientation===false?1:2);direction++){
       if(!(direction?vertical:horizontal))continue;
       const stride=direction?10:1;
       let i=1;
       while(i<length&&!blocked[start+i*stride])i++;
       if(i===length)visit(start,!!direction);
     }
   }
 }
 function placements(existing,length,noTouch){
   const out=[];
   visitPlacements(blockedCells(existing,noTouch),length,(start,vertical)=>{
     out.push({start,vertical,ship:cells(start,length,vertical)});
   });
   return out;
 }
 function autoPlace(state,existing,sizes,noTouch,random){
   // At most two orientations per cell. Resolve only the selected footprint,
   // consuming exactly one random draw after a nonempty candidate set.
   const candidates=new Uint8Array(200);
   for(let attempt=0;attempt<200;attempt++){
     const ships=existing.map(ship=>ship.slice());
     const blocked=blockedCells(ships,noTouch);
     for(const length of sizes.slice(ships.length)){
       let count=0;
       visitPlacements(blocked,length,(start,vertical)=>{candidates[count++]=2*start+Number(vertical);});
       if(!count)break;
       const choice=candidates[Math.floor(random(state)*count)];
       const ship=cells(choice>>1,length,(choice&1)===1);
       ships.push(ship);
       for(const cell of noTouch?halo(ship):ship)blocked[cell]=1;
     }
     if(ships.length===sizes.length)return ships;
   }
   throw Error('FLEET_PLACEMENT_FAILED');
 }
  return Object.freeze({fleets,cells,halo,valid,validFleet,rotateShip,conflicts,blockedCells,visitPlacements,placements,autoPlace,columns:10});
});
