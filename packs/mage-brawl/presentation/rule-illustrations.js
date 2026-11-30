// Pure public artwork shared by gameplay and rulebooks. No DOM or session data.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomPackRuleIllustrations=api;})(globalThis,function(root){
 'use strict';const source=typeof require==='function'&&!root.PlayroomPack,H=root.PlayroomViews.helpers,C=root.PlayroomShared,tr=H.translator(source?{ru:require('../lang/ru.json')}:root.PlayroomPackResources.locales),text=(key,params={})=>tr.format({key:'mage-brawl.'+key,params}),esc=H.esc;
const colors={air:'#6b9f89',earth:'#aa844b',water:'#508fa9',fire:'#cb7054'};
const ink={air:'<path d="M23 39h37c16 0 16-19 4-19-7 0-10 5-10 8M17 51h58c16 0 16 20 4 20-7 0-10-5-10-8M29 64h21c12 0 12 16 2 16" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>',earth:'<path d="m18 68 16-34 21-8 25 21 4 24-42 8Z" fill="currentColor"/><path d="m34 34 11 24 35-11M45 58l-3 21" fill="none" stroke="#fffbed" stroke-width="4"/>',water:'<path d="M50 17C41 31 25 47 25 62a25 25 0 0 0 50 0C75 47 59 31 50 17Z" fill="currentColor"/><path d="M36 58q-2 13 10 17" fill="none" stroke="#fffbed" stroke-width="5" stroke-linecap="round"/>',fire:'<path d="M52 15c6 24 25 28 25 47a27 27 0 0 1-54 0c0-10 5-21 14-29-1 12 1 18 7 21 8-11 9-22 8-39Z" fill="currentColor"/><path d="M52 51c0 12-10 17-10 24a10 10 0 0 0 20 0c0-8-8-15-10-24Z" fill="#fffbed"/>'};
const paving=['M3 3H35L33 30H3Z','M39 3H73L75 30H37Z','M77 3H97V30H79Z','M3 34H20L22 64H3Z','M24 34H62L60 64H26Z','M66 34H97V64H64Z','M3 68H42L40 97H3Z','M46 68H76L78 97H44Z','M80 68H97V97H82Z'];
const stoneFloor=(missing=[])=>'<rect width="100" height="100" fill="'+(missing.length?'#474c42':'#aca98e')+'"/>'+paving.map((d,i)=>missing.includes(i)?'':`<path d="${d}" fill="${['#ddd9c1','#cbc9b0','#e6dfc8'][i%3]}" stroke="#efead6" stroke-width="1.5" stroke-linejoin="round"/>`).join('');
const stakes=[[26,29],[73,29],[26,75],[73,75]].map(([x,y])=>`<g transform="translate(${x} ${y})"><ellipse cy="6" rx="13" ry="10" fill="#625a46"/><path d="M-9 9 1-17 11 9Z" fill="#9b714b" stroke="#725337" stroke-width="1.5" stroke-linejoin="round"/><path d="M1-17 2 9H-9Z" fill="#d8ba84"/><path d="m1-17-3 8h6Z" fill="#f3dfb3"/></g>`).join('');
const terrain={
  ground:stoneFloor(),
  base:stoneFloor()+'<circle cx="50" cy="50" r="42" fill="#c2c0a7" stroke="#8c907b" stroke-width="3"/><circle cx="50" cy="50" r="37" fill="none" stroke="#eeead5" stroke-width="2"/><path d="M50 8V20M50 80V92M8 50H20M80 50H92M20 20l9 9m42 42 9 9M20 80l9-9m42-42 9-9" stroke="#8c907b" stroke-width="2"/><circle cx="50" cy="50" r="29" data-base-color fill="color-mix(in srgb,var(--mage-base-color,#b6b99a) 45%,#ccc9b4)" stroke="#8c907b" stroke-width="2"/><circle cx="50" cy="50" r="13" fill="#fffef8"/>',
  wall:stoneFloor()+'<path d="M14 14H98V98H14Z" fill="#53685d" opacity=".3"/><path d="M7 7H90V90H7Z" fill="#53685d"/><path d="M7 7H90L81 19H19Z" fill="#8b9d80"/><path d="M7 7 19 19V81L7 90Z" fill="#536b55"/><path d="M90 7V90L81 81V19Z" fill="#53685d"/><path d="M7 90 19 81H81L90 90Z" fill="#3b5145"/><path d="M19 19H81V81H19Z" fill="#526756"/><g stroke-linejoin="round" stroke-linecap="round"><path d="M19 19H29L24 26H19ZM71 19H81V28L75 25ZM19 47 27 54 24 65 19 68ZM19 74 27 81H19ZM74 75 81 70V81H70Z" fill="#344d3e"/><path d="M27 29 36 36 34 45m2-9 8-3 M26 55 34 52 41 56 M75 75 67 68 65 60m2 8-8 3 M72 26 66 33 68 40" fill="none" stroke="#293f35" stroke-width="1.45"/><path d="M32 25H66M29 32V43M34 75H66" fill="none" stroke="#8b9d80" stroke-width="1.4"/></g><path d="M7 7H90V90H7Z M19 19H81V81H19Z M7 7 19 19M90 7 81 19M90 90 81 81M7 90 19 81" fill="none" stroke="#293f35" stroke-width="1.8" stroke-linejoin="round"/>',
  spikes:stoneFloor()+stakes,
  falling_floor:stoneFloor([1,4,7])+'<path d="m39 4 7 6-4 14-4 5m22 7-5 10 4 8-6 9m-7 6 6 9-4 18" fill="none" stroke="#8b8c73" stroke-width="2"/><path d="m47 17 8 3-5 7Zm-4 32 7 5-6 4m14 24 9 5-5 7Z" fill="#aaa88c"/>',
  puddle:'<path d="M9 51Q6 25 33 30T78 27Q99 36 85 53T75 83Q42 95 18 77T9 51" fill="#79afb8"/><path d="M17 49Q15 35 36 39T78 36Q88 39 78 51T68 74Q41 83 24 70T17 49" fill="#a6d4d4"/><path d="M27 53q18-8 39-4M35 66q11 4 23 0" fill="none" stroke="#e5f3e6" stroke-width="3" stroke-linecap="round"/><path d="m12 62-2-18m5 15 7-20m59 30 5-16" stroke="#6c916e" stroke-width="3"/>',
  desert:'<circle cx="75" cy="25" r="11" fill="#f1c875"/><path d="M0 71Q26 27 60 52T100 44V100H0Z" fill="#d7b978"/><path d="M0 89Q29 56 58 65T100 54V100H0Z" fill="#eace91"/><path d="M3 89Q36 70 62 75M51 55q14 3 22 0" fill="none" stroke="#b89a64" stroke-width="2"/>',
  air_island:'<path d="M9 68q-9-15 10-17 1-16 18-10 13-15 26 0 16-10 23 5 20 1 12 18Z" fill="#f7f9ec"/><path d="m23 53 27 38 27-38Z" fill="#849d88"/><path d="m50 91 0-38h27Z" fill="#617f70"/><ellipse cx="50" cy="50" rx="30" ry="11" fill="#bed0a9"/><path d="M11 76q15 6 28 0m30-45q14-5 25 0" fill="none" stroke="#b2d2c9" stroke-width="3" stroke-linecap="round"/>',
  forest:'<ellipse cx="50" cy="84" rx="42" ry="10" fill="#9eb58a"/><path d="M27 46v40M71 42v42M49 59v31" stroke="#8c7655" stroke-width="5"/><path d="m27 17-17 30h9L7 65h40L35 47h10Zm44-6L55 39h8L50 63h42L80 39h8Z" fill="#648b69"/><path d="m49 34-20 34h10L26 85h46L58 68h11Z" fill="#7fa278"/><path d="m27 17 0 43-15 5m59-54v46l-17 6M49 34v42L31 85" fill="#9fbc8b"/>'
 };
const svg=(body,cls='')=>`<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${body}</svg>`;
const terrainBadgeColors={fire:H.playerColor(1),earth:H.playerColor(5),water:H.playerColor(2),air:H.playerColor(6)};
const terrainBonuses={puddle:['water','fire'],desert:['earth','water'],air_island:['air','earth'],forest:['fire','air']};
const terrainArt=t=>{
  const bonus=terrainBonuses[t],badges=bonus?`<g class="mage-terrain-bonuses" stroke-linejoin="round"><g transform="translate(5.625 19.375) scale(.75)"><rect x=".5" y="72.5" width="50" height="27" rx="5" fill="#fffbed" fill-opacity=".91"/><g fill="${terrainBadgeColors[bonus[0]]}" stroke="${terrainBadgeColors[bonus[0]]}"><path d="m9 88 11-11 4-1-1 4-11 11Zm-3-4 10 10m-9-1 3-3" stroke-width="2.5"/><text x="26" y="92" stroke="none" font-size="17" font-weight="800">+1</text></g></g><g transform="translate(19.375 19.375) scale(.75)"><rect x="71.5" y="72.5" width="28" height="27" rx="5" fill="#fffbed" fill-opacity=".91"/><path d="M78 79Q86 76 94 79V85Q93 91 86 95 79 91 78 85Z" fill="${terrainBadgeColors[bonus[1]]}" stroke="${terrainBadgeColors[bonus[1]]}" stroke-width="1.5"/></g></g>`:'';
  const art=terrain[t]||'';
  const backgrounds={puddle:'#d8e9ec',desert:'#eee2be',air_island:'#dceee0',forest:'#efddcf'};
  const frame=bonus?`<rect x="1.5" y="1.5" width="97" height="97" rx="0" fill="${backgrounds[t]}"/>`:'';
  const rim=bonus?`<rect x="1.5" y="1.5" width="97" height="97" rx="0" fill="none" stroke="${colors[bonus[0]]}" stroke-width="2.25"/>`:'';
  return svg(frame+(bonus?`<g transform="translate(${t==='puddle'?3:0} -6)">${art}</g>`:art)+badges+rim,'mage-terrain');
 };
const elementArt=e=>svg(ink[e]);
const arrow=(x,y,dx,dy)=>{
  const paths=`<path d="M${x} ${y}l${dx} ${dy}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="m${x+dx-5} ${y+dy+6} 5-6 5 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" transform="rotate(${Math.atan2(dy,dx)*180/Math.PI+90} ${x+dx} ${y+dy})"/>`;
  return `<g class="mage-diagram-arrow"><g class="mage-diagram-arrow-halo">${paths}</g>${paths}</g>`;
 };
function actionArt(e,action,direction=0){
  const cell=(x,y,value='')=>`<rect x="${x-10}" y="${y-10}" width="20" height="20" rx="3" fill="currentColor" fill-opacity=".13" stroke="currentColor" stroke-width="2"/>${value?`<text transform="rotate(${-direction*90} ${x} ${y})" x="${x}" y="${y+4}" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">${value}</text>`:''}`;
  const actor='<circle cx="50" cy="73" r="9" fill="currentColor"/><path d="m46 71 4-4 4 4" fill="none" stroke="#fffbed" stroke-width="2"/>';
  if(action==='movement'){
   if(e==='earth')return actor+'<path d="M23 52Q50 12 77 52L72 60Q50 28 28 60Z" fill="currentColor"/>'+arrow(50,27,0,18)+arrow(20,37,12,12)+arrow(80,37,-12,12);
   if(e==='air')return actor+cell(76,47)+arrow(55,67,16,-16);
   if(e==='water')return actor+cell(50,45)+arrow(50,67,0,-14)+'<circle cx="50" cy="45" r="5" fill="currentColor"/>'+arrow(50,38,0,-20);
   return actor+cell(50,46)+cell(50,20)+'<path d="M38 72Q15 44 39 21" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'+arrow(33,25,8,-5);
  }
  if(e==='air'){
   if(action==='ultimate')return actor.replaceAll('73','50').replaceAll('71','48').replaceAll('67','44')+[[25,25,-10,-10],[75,25,10,-10],[25,75,-10,10],[75,75,10,10]].map(([x,y,dx,dy])=>cell(x,y)+arrow(x,y,dx,dy)).join('');
   return actor+[[24,70],[50,45],[76,70]].map(([x,y])=>cell(x,y)+arrow(x,y-4,0,-18)).join('');
  }
  if(e==='earth')return actor+cell(50,action==='ultimate'?22:40,'2')+(action==='ultimate'?'<path d="M50 59V34" stroke="currentColor" stroke-width="4" stroke-dasharray="4 4"/>':arrow(50,61,0,-10));
  if(e==='water')return actor+cell(50,44,'1')+cell(50,19,'1')+arrow(50,61,0,-6)+(action==='ultimate'?'<path d="M75 65v16M67 73h16" stroke="currentColor" stroke-width="5"/>':'');
  if(action==='ultimate')return `<g transform="translate(0 10)">${actor}</g>`+[[50,36],[27,36],[73,36],[50,13],[50,59]].map(([x,y])=>cell(x,y,'1')).join('')+'<path d="M50 72V70" stroke="currentColor" stroke-width="4"/>';
  return actor+cell(50,24,'1')+'<path d="M50 59V37" stroke="currentColor" stroke-width="4" stroke-dasharray="4 4"/>'+(action==='ultimate'?[[25,24],[75,24],[50,49]].map(([x,y])=>cell(x,y,'1')).join(''):'');
 }
function illustration(e,action){
  const shield='<path d="M18 46Q50 17 82 46L75 71Q50 89 25 71Z" fill="#9a8357"/><path d="M18 46Q50 17 82 46L73 52Q50 32 27 52Z" fill="#e6c88a"/><path d="M27 52 33 68 46 74V44Zm46 0-6 16-13 6V44Z" fill="#bc9d65"/>';
  const fist='<path d="M27 76V45Q27 36 35 36H40V26Q40 19 48 19H55Q62 19 62 27V30H69Q77 30 77 38V43H82Q90 43 90 51V70L72 84H43Z" fill="#ab895b"/><path d="M40 36V56M62 30V54M77 43V61M28 60h17l13 12" fill="none" stroke="#6e6248" stroke-width="3"/><path d="M43 26h12v10H43Zm-12 17h6v9h-6m34-16h7v9h-7" fill="#e5cc91"/>';
  const tornado=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-23-25Q8-42 26-25T-17-9Q20-22 22-7T-12 8Q15 0 11 13T-3 29" fill="#8fbcb4" stroke="#5e8f8a" stroke-width="2"/><path d="M-18-24Q4-32 22-25M-14-8Q3-14 18-8M-8 8q6-3 15 0" fill="none" stroke="#e7f2e7" stroke-width="4" stroke-linecap="round"/></g>`;
  if(e==='earth')return action==='movement'?shield:`<path d="m25 85-8-11 10-2-8-10m51-44 6-8 3 9m10 14 8-2-4 9" fill="none" stroke="#d5b779" stroke-width="3"/>${action==='ultimate'?'<path d="M47 82V9m-12 9L47 7l13 12" stroke="#d8c28c" stroke-width="8" fill="none" stroke-linecap="round"/>':''}<g transform="translate(-6 -2)">${fist}</g>`;
  if(e==='air')return action==='movement'?'<path d="M11 83Q27 44 74 19L69 35Q45 46 39 60Q65 47 87 50Q65 61 49 76Q27 84 11 83Z" fill="#88b8b1"/><path d="M17 76Q32 50 73 27M33 74q22-18 43-18" fill="none" stroke="#e6f4ed" stroke-width="4" stroke-linecap="round"/><path d="M52 39Q63 8 82 17T81 40Q71 43 73 34" fill="none" stroke="#5e9695" stroke-width="3" stroke-linecap="round"/>':(action==='ultimate'?tornado(25,35,.6)+tornado(76,35,.6)+tornado(26,78,.6)+tornado(76,78,.6):tornado(24,55,.58)+tornado(76,55,.58)+tornado(50,44,.9));
  if(e==='water')return action==='movement'?'<path d="M9 79Q31 66 42 32 57 7 76 23 87 37 74 48 63 51 64 39 62 30 56 38 53 61 91 72L87 84Z" fill="#649fae"/><path d="M17 78q30-10 38-42 6-13 15-6M39 79q18-20 37-9" fill="none" stroke="#d7efeb" stroke-width="5" stroke-linecap="round"/><path d="M27 64q-16-4-13-14m66 8q12-11 10-19" fill="none" stroke="#91c5cd" stroke-width="3"/>':'<path d="M29 91Q54 53 39 27L31 9Q56 22 59 44 71 23 75 16 82 52 61 88Z" fill="#5698b0"/><path d="M40 86Q62 54 48 24M54 85Q76 46 73 29" fill="none" stroke="#c8ebe9" stroke-width="5" stroke-linecap="round"/><path d="m28 19-8-9m47 2 3-8m12 25 10-4" stroke="#8cc4d0" stroke-width="4" stroke-linecap="round"/>'+(action==='ultimate'?'<circle cx="24" cy="66" r="12" fill="#b9d6af"/><path d="M24 59v14m-7-7h14" stroke="#fffbed" stroke-width="3"/>':'');
  // The rounded head leads north; long forked tails stay behind it.
  const fireball='<path d="M32 40 23 91 43 72 51 96 64 68 82 86 70 39Z" fill="#e6a44e"/><path d="M39 43 33 80 49 64 53 83 63 54Z" fill="#cc6c48"/><circle cx="51" cy="32" r="24" fill="#cb6042"/><path d="M40 17Q55 8 67 26 75 44 57 49 39 53 33 37 28 25 40 17Z" fill="#efad58"/><path d="M44 19Q61 13 65 28 67 40 52 43 39 42 38 31 36 24 44 19Z" fill="#fff0b1"/><path d="M21 67 17 83m66-27 4 19" stroke="#dfa254" stroke-width="3" stroke-linecap="round"/>';
  if(action==='movement')return '<path d="M27 87Q5 59 18 33 24 20 36 17" fill="none" stroke="#e4b36b" stroke-width="5" stroke-linecap="round"/><path d="M23 87 17 69 30 76 27 57Q46 68 42 81L49 91 34 85 30 94Z" fill="#e7a347"/><path d="m27 82-2-10 10 9-3 6Z" fill="#fff0b1"/><path d="m49 48-5 17 12 15 7-5-10-15 11-13m1-7 5 14 14 5-3 8-21-7-8-17" fill="#9c674e"/><path d="M47 31Q59 27 68 38L61 54Q47 57 33 65L40 45 31 43 38 35Z" fill="#cb6042"/><path d="m47 34-6 18 15-9 7-9Z" fill="#efad58"/><circle cx="59" cy="21" r="10" fill="#9c674e"/><path d="M51 17q8-8 16 2l-2 5H53Z" fill="#f3d89a"/><path d="m64 36 12-10-2-12" fill="none" stroke="#9c674e" stroke-width="7" stroke-linecap="round"/>';
  return (action==='ultimate'?'<path d="m17 28-9-3m76 2 9-4M18 48l-9 6m75-8 9 6" fill="none" stroke="#e4a756" stroke-width="4" stroke-linecap="round"/>':'')+fireball;
 }
const card=(e,action)=>root.PlayroomGameComponents.cardFrame(svg(`<rect x="1.5" y="1.5" width="97" height="97" rx="10" fill="#fff9e9" stroke="${colors[e]}" stroke-width="3"/><circle cx="50" cy="53" r="42" fill="${colors[e]}" opacity=".11"/><g class="mage-spell-paint">${illustration(e,action)}</g>`,'mage-spell-art'),{shape:'square'});
const ultimateToken=()=>root.PlayroomGameComponents.pieceTypes.badge.render({id:'ultimate',kind:'points',value:1,label:text('ui.ultimate'),display:{icon:'crown',capacity:1}});
const footprints=()=>svg('<g fill="currentColor"><path d="M23 58c-8-6-7-21-2-31 4-9 12-12 17-7 7 6 5 16 0 26l-6 14Z"/><path d="m21 64 11 3-2 12c-1 8-13 8-14 0Z"/><path d="M62 37c-7-5-7-18-2-27 4-8 11-10 16-5 6 6 4 15 0 23l-5 12Z"/><path d="m60 44 12 3-2 12c-2 8-13 8-14 0Z"/></g>','mage-movement-icon');
const actionIcon=value=>value==='ultimate'?ultimateToken():value==='movement'?footprints():H.icon('sword');
const rotateIcon=delta=>svg(`<g ${delta<0?'transform="translate(100 0) scale(-1 1)"':''} fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><rect x="27" y="37" width="38" height="49" rx="6"/><path d="M19 27Q48 1 79 30M79 12v19H60"/></g>`);
// Four public examples on one schematic arena, with no match-derived state.
 function arenaOverview(){
  const V=root.PlayroomGameComponents.vector;
  const tiles=['ground','forest','ground','air_island','ground',
   'ground','ground','ground','ground','wall',
   'base','ground','ground','ground','base',
   'ground','desert','ground','ground','ground',
   'ground','ground','puddle','ground','ground'];
  const board=tiles.map((tile,i)=>V.place(terrainArt(tile),{x:5+i%5*38,y:5+Math.floor(i/5)*38,width:38,height:38})).join('');
  const pawn=(color,x,y)=>{
   const art=C.roundTokenArt({profile:'pawn'});
   return `<g style="--round-token-fill:${colors[color]};--round-token-side:${colors[color]};--round-token-mark:#fffbed">${V.place(art,{x:x-16,y:y-16,width:32,height:32})}</g>`;
  };
  // Snapshot the live arena effects at a visible point in the animation.
  const air='<path d="M100 62L138 24" fill="none" stroke="'+colors.air+'" stroke-width="6.84" stroke-linecap="round" opacity=".48"/>';
  const jet=y=>{
   const mid=(138+y)/2;
   return `<path d="M100 138Q104.56 ${mid-4.56} 100 ${y}" stroke="${colors.water}" stroke-width="7.6"/><path d="M100 138Q97.34 ${mid+2.66} 100 ${y}" stroke="#c5f1f6" stroke-width="2.28"/>`;
  };
  const fire='<g transform="translate(132 100) scale(.38)"><path d="M-6-17Q-32-22-54-6L-29-3-58 15Q-29 12-6 20Z" fill="#efab55"/><circle r="23" fill="#cb563b"/><path d="M9-15Q25 10 3 17Q-13 17-11 4L-2-2 0 8Q9 2 9-15Z" fill="#ffe8a0"/></g>';
  const shield='<g transform="translate(176 100) rotate(-90) scale(.47) translate(-50 -50)"><path d="M12 38Q50 0 88 38" fill="none" stroke="#fffbed" stroke-width="9" stroke-linecap="round"/></g>';
  return V.viewport({width:200,height:200,content:board+air+
   '<g fill="none" stroke-linecap="round">'+jet(62)+jet(100)+'</g>'+fire+
   pawn('fire',62,100)+pawn('earth',176,100)+pawn('water',100,138)+pawn('air',138,24)+shield});
 }
const illustrations=id=>{
  const elements=['air','earth','water','fire'];
  if(id==='table-overview')return arenaOverview();
  if(id==='plan-example'){
   const art=C.rulebookArt();
   return art.scene(art.row(card('air','movement'),art.arrow(),card('fire','attack')));
  }
  // Public parameter examples reuse the exact scene cards and action glyphs.
  if(id==='setting-card-fire-attack')return card('fire','attack');
  if(id==='setting-card-water-movement')return card('water','movement');
  if(id==='setting-type-attack')return actionIcon('attack');
  if(id==='setting-type-movement')return actionIcon('movement');
  if(id==='setting-shrink-lives'||id==='setting-shrink-players'){
   const V=root.PlayroomGameComponents.vector,lives=id==='setting-shrink-lives',red='var(--color-side-red,#d75245)';
   const cause=V.place(lives?C.tokenStrip({value:1,capacity:1,icon:'meeple'}):H.icon('player'),{x:5,y:23,width:24,height:26});
   return V.viewport({width:120,height:72,attrs:`data-art-role="parameter-diagram" data-mage-shrink-preview="${lives?'lives':'players'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`,content:
    `<g data-shrink-cause>${cause}<path d="M7 49 28 23" stroke="${red}"/></g><path d="M35 36H49M43 30 49 36 43 42"/>`+
    `<rect data-shrinking-edge x="58" y="8" width="56" height="56" rx="6" fill="${red}" fill-opacity=".08" stroke="${red}" stroke-dasharray="4 4"/>`+
    '<g data-remaining-field><rect x="70" y="20" width="32" height="32" rx="3" fill="currentColor" fill-opacity=".1"/><path d="M86 20V52M70 36H102"/></g>'});
  }

  if(id.startsWith('tile-'))return terrainArt(id.slice(5));
  if(id==='type-control'){
   // Fit the trusted icon to the button rather than assuming its SVG units.
   const V=root.PlayroomGameComponents.vector,movement=V.place(footprints(),{x:46,y:7,width:30,height:30}),attack=V.place(H.icon('sword'),{x:164,y:10,width:24,height:24});
   return `<svg viewBox="0 0 240 44"><rect x="1" y="1" width="238" height="42" rx="18" fill="var(--color-surface-panel,#e4e9da)" stroke="#a6b59d"/><rect x="4" y="4" width="115" height="36" rx="15" fill="var(--color-surface-selected,#d0dcc4)"/>${movement}${attack}</svg>`;
  }
  if(id==='order')return `<svg viewBox="0 0 240 140"><title>${esc(text('book.order'))}</title>${['movement','attack'].map((a,j)=>`<text x="120" y="${j*68+13}" text-anchor="middle" font-size="12" fill="currentColor">${esc(text('book.order-'+a))}</text><g transform="translate(30 ${j*68+21})">${elements.map((e,i)=>`<g transform="translate(${i*49} 4) scale(.38)" style="color:${colors[e]}">${ink[e]}</g>${i<3?`<text x="${i*49+39}" y="30" font-size="16" fill="#8a957e">→</text>`:''}`).join('')}</g>`).join('')}</svg>`;
  const [e,a]=id.split('-');if(!elements.includes(e)||!['movement','attack','ultimate'].includes(a))return '';
  return `<svg class="mage-action-diagram" viewBox="0 0 220 110"><g transform="translate(3 5) scale(1)"><rect x="1.5" y="1.5" width="97" height="97" rx="10" fill="#fff9e9" stroke="${colors[e]}" stroke-width="3"/>${illustration(e,a)}</g><g transform="translate(115 4)" style="color:${colors[e]}">${actionArt(e,a)}</g></svg>`;
 };
 const graphics=()=>Object.fromEntries([
  ...['air','earth','water','fire'].flatMap(element=>['movement','attack','ultimate'].map(action=>['card-'+element+'-'+action,card(element,action)])),
  ...['air','earth','water','fire'].map(element=>['element-'+element,svg(ink[element])]),
  ...['movement','attack','ultimate'].map(action=>['action-'+action,actionIcon(action)]),
  ...Object.keys(terrain).map(tile=>['terrain-'+tile,terrainArt(tile)]),
  ['terrain-void',terrainArt('void')],['player-pawn',C.roundTokenArt({profile:'pawn'})]
 ]);
 return Object.freeze({graphics,colors,ink,paving,stoneFloor,stakes,terrain,svg,terrainBadgeColors,terrainBonuses,terrainArt,elementArt,arrow,actionArt,illustration,card,ultimateToken,footprints,actionIcon,rotateIcon,create:()=>illustrations});
});
