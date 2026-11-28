/* Pure tutorial definition: public projection and UI selection in, goals out. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;root.PlayroomPackTutorial=factory;})(globalThis,function(tr){
 'use strict';
 const definitions={
  ship:{selector:'[data-select^="new:"]',actions:['place'],interaction:true,binding:'source'},
  place:{selector:".battle-grid [data-action*='\"type\":\"place\"']",actions:['place']},
  select:{selector:'.battle-grid [data-select^="ship:"]',actions:['move','remove'],interaction:true,binding:'source'},
  rotate:{selector:'[data-guide-step="rotate"]',binding:'control'},
  remove:{selector:'[data-guide-step="remove"]',actions:['remove'],binding:'control'},
  move:{selector:".battle-grid [data-action*='\"type\":\"move\"']"},
  ready:{selector:"[data-action*='\"type\":\"ready\"']",actions:['ready'],binding:'control'},
  fire:{selector:"[data-action*='\"type\":\"fire\"']",actions:['fire']}
 };
 definitions.own={selector:'[data-view-key="fleet"][data-view-value="own"][aria-pressed="false"]',interaction:true};
 definitions.enemy={selector:'[data-view-key="fleet"][data-view-value="enemy"][aria-pressed="false"]',interaction:true};
 definitions.follow={selector:'[data-view-preference="followOpponent"]',interaction:true};
 const tutorial=({state,viewer,ui={},guideProgress={seen:[]}})=>{
  const scene=state.scene,ships=scene.fleets[viewer]?.ships||[],seen=new Set(guideProgress.seen);
  const source=ui.source,entity=source?.entity,shipPrefix=viewer+'-';
  const selectedIndex=entity?.namespace==='ship'&&entity.id.startsWith(shipPrefix)?Number(entity.id.slice(shipPrefix.length)):
   !source&&ui.selected?.startsWith('ship:')?Number(ui.selected.slice(5)):-1;
  const selected=ships[selectedIndex];
  const reserve=source?.zone==='inventory-'+viewer?source.index:!source&&ui.selected?.startsWith('new:')?Number(ui.selected.slice(4)):null;
  const previous=guideProgress.checkpoint,observed=[];

  if(previous){if(ships.length>previous.ships.length)observed.push('place');if(ships.length<previous.ships.length)observed.push('remove');if(scene.orientation[viewer]!==previous.orientation)observed.push('rotate');if(ships.length===previous.ships.length)ships.forEach((ship,i)=>{const old=previous.ships[i];if(ship.some((cell,j)=>cell!==old[j]))observed.push((ship.length>1&&ship[1]-ship[0]===10)!==(old.length>1&&old[1]-old[0]===10)?'rotate':'move');});}
  for(const id of observed)seen.add(id);
  let ids;
  if(!scene.setup)ids=['own','enemy','follow','fire'];
  else if(scene.ready?.[viewer])ids=[];
  else if(selected)ids=['rotate','move','remove','ship','ready'];
  else if(ships.length&&['rotate','move','remove'].some(id=>!seen.has(id)))ids=['select','ship','place','ready'];
  else ids=ships.length?['ship','place','ready']:['ship','rotate','place'];
  // The renderer can retain or choose a new default reserve after placement.
  // That transition leaves room for the lesson on editing the placed ship.
  const placed=observed.includes('place');
  const placeNext=reserve!=null&&!placed&&(!ships.length||reserve!==previous?.reserve||previous?.placeNext);
  if(scene.setup&&placeNext)ids=['place','rotate','ship',...ids.filter(id=>!['place','rotate','ship'].includes(id))];
  if(scene.setup&&scene.fleetLayout?.controls.ready.command&&!selected)ids=['ready','select'];
  // Rotation and movement are both authorized move commands. Match each
  // lesson to the selected ship's position and current orientation.
  const vertical=selected?.length>1&&selected[1]-selected[0]===10;
  const matches={
   rotate:a=>selected?a.type==='move'&&a.ship===selectedIndex&&a.vertical!==vertical:a.type==='orient',
   move:a=>a.type==='move'&&a.ship===selectedIndex&&a.start!==selected[0]&&a.vertical===vertical,
   remove:a=>a.type==='remove'&&a.ship===selectedIndex
  };
  const step=id=>({id,...definitions[id],...(matches[id]?{match:matches[id]}:{})});
  const completion=Object.keys(definitions).map(step);
  return {completion,required:['ship','place','select','rotate','move','remove','ready','fire','own','enemy','follow'],steps:ids.map(id=>({...step(id),text:tr.format({key:'battleship.tutorial.'+id,params:{}})})),observed,checkpoint:{ships:ships.map(ship=>ship.slice()),orientation:scene.orientation[viewer],reserve,placeNext:!!placeNext},phase:scene.setup?'setup':'battle',wait:scene.setup,concurrent:scene.setup,restartPhase:true};
 };
 tutorial.revisions={"enemy":2,"remove":2};
 tutorial.goals=["ship","place","select","rotate","move","remove","ready","own","enemy","follow","fire"].map(id=>({id,revision:tutorial.revisions[id]||1,text:tr.format({key:"battleship.tutorial."+id,params:{}})}));
 return tutorial;
});
