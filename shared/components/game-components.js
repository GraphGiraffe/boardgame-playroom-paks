// Canonical scalable Web component geometry. Values, visibility and actions are external.
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomGameComponents=api;})(globalThis,function(root){
 'use strict';
 const V=root.PlayroomVectorArt||(typeof require==='function'?require('./vector-art.js'):null);
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Entity namespaces are semantic kinds; IDs identify physical instances, never faces.
function validateEntityParts(namespace,id){
 if(typeof namespace!=='string'||!/^[a-z][a-z0-9_]{0,31}$/.test(namespace)||typeof id!=='string'||!id||id.length>256)throw Error('ENTITY_REF_INVALID');
}
function entityKeyFromParts(namespace,id){
 validateEntityParts(namespace,id);
 return namespace+'-'+id;
}
function entityRef(namespace,id){
 validateEntityParts(namespace,id);
 return Object.freeze({namespace,id});
}
function entityKey(ref){
 if(!ref||typeof ref!=='object'||Array.isArray(ref))throw Error('ENTITY_REF_INVALID');
 // Lookups also receive mutable projections. Validate the current values
 // directly, without allocating or freezing a second reference per lookup.
 for(const key in ref)if(key!=='namespace'&&key!=='id'&&Object.hasOwn(ref,key))throw Error('ENTITY_REF_INVALID');
 return entityKeyFromParts(ref.namespace,ref.id);
}
// API3's stable five-column path. Sequence order is never reversed: only
// the visual direction folds, keeping the opening piece as the centre anchor.
function foldedChainLayout(count,anchorIndex=0,columns=5){
 if(!Number.isInteger(count)||count<1||count>256||!Number.isInteger(anchorIndex)||anchorIndex<0||anchorIndex>=count||!Number.isInteger(columns)||columns<3||columns>16)throw Error('CHAIN_LAYOUT_INVALID');
 const anchor=anchorIndex+1,start=Math.floor(columns/2)-anchor,minRow=Math.floor(start/columns);
 const positions=Array.from({length:count+2},(_,index)=>{const step=start+index,rawRow=Math.floor(step/columns),slot=((step%columns)+columns)%columns,column=Math.abs(rawRow%2)?columns-1-slot:slot,row=rawRow-minRow;return {row,column,reverse:!!Math.abs(rawRow%2),x:(column+.5)*500/columns,y:row*100+50};});
 const rows=positions.at(-1).row+1,path=positions.reduce((line,p,index)=>{if(!index)return `M${p.x} ${p.y}`;const previous=positions[index-1];if(previous.row===p.row)return `${line} L${p.x} ${p.y}`;const bend=p.column===0?-15:515;return `${line} C${bend} ${previous.y} ${bend} ${p.y} ${p.x} ${p.y}`;},'');
 return {rows,positions,path,anchorRow:positions[anchor].row};
}
function foldedChainOffset(row,rows,height,rowHeight){
 if(!Number.isInteger(row)||row<0||!Number.isInteger(rows)||rows<=row||![height,rowHeight].every(Number.isFinite)||height<0||rowHeight<=0)throw Error('CHAIN_VIEWPORT_INVALID');
 const ideal=height/2-(row+.5)*rowHeight,shift=ideal<0?Math.ceil(-ideal/rowHeight):ideal+rows*rowHeight>height?-Math.ceil((ideal+rows*rowHeight-height)/rowHeight):0;
 return Math.max(0,ideal+shift*rowHeight);
}
function validMetric(value,{requireId=false,requireLabel=false,localized=false}={}){
 const record=item=>item!==null&&typeof item==='object'&&!Array.isArray(item);
 const identifier=id=>typeof id==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(id);
 if(!record(value)||!['points','wins','pieces'].includes(value.kind)||!Number.isSafeInteger(value.value)||(value.kind!=='points'&&value.value<0))return false;
 if(value.id===undefined?requireId:!identifier(value.id))return false;
 if(value.label===undefined?requireLabel:!(typeof value.label==='string'||!localized&&record(value.label)&&typeof value.label.key==='string'))return false;
 const d=value.display;
 return d===undefined||record(d)&&['heart','meeple','crown'].includes(d.icon)&&
  (d.capacity===undefined||Number.isInteger(d.capacity)&&d.capacity>=1&&d.capacity<=64)&&
  (d.overlap===undefined||typeof d.overlap==='boolean');
}
function actionSelector({key,label,choices,value,disabled=false,stable=false,className=''}){
  if(typeof key!=='string'||!key||typeof label!=='string'||!label||!Array.isArray(choices)||!choices.length)throw Error('ACTION_SELECTOR_INVALID');
  const ids=new Set();
  for(const choice of choices){
    if(typeof choice.value!=='string'||!choice.value||ids.has(choice.value)||typeof choice.label!=='string'||!choice.label)throw Error('ACTION_SELECTOR_CHOICE_INVALID');
    ids.add(choice.value);
  }
  const index=choices.findIndex(choice=>choice.value===value);
  if(index<0)throw Error('ACTION_SELECTOR_VALUE_INVALID');
  return `<div class="shared-page-tabs ${esc(className)}" style="--page-count:${choices.length};--page-index:${index}" role="group" aria-label="${esc(label)}">${choices.map(choice=>`<button type="button" ${stable?'data-view-layout="stable" ':''}data-view-key="${esc(key)}" data-view-value="${esc(choice.value)}" aria-pressed="${choice.value===value}" aria-label="${esc(choice.label)}" title="${esc(choice.label)}"${disabled||choice.disabled?' disabled':''}>${choice.html??esc(choice.label)}${choice.marker!=null?`<span class="shared-action-marker" aria-hidden="true">${esc(choice.marker)}</span>`:''}</button>`).join('')}</div>`;
}
function button({icon='',label='',ariaLabel=label,attrs='',variant='primary',className='',disabled=false,active,type='button'}={}, {icon:renderIcon}={}){
    icon=String(icon??'');label=String(label??'');ariaLabel=String(ariaLabel??'');
    if(!icon&&!label)throw Error('Button needs an icon or a label');
    if(icon&&typeof renderIcon!=='function')throw Error('Button needs an icon renderer');
    if(!ariaLabel)throw Error('Button needs an accessible label');
    if(!['primary','secondary','danger','plain','outline','game'].includes(variant))throw Error('Unknown button variant');
    if(!['button','submit','reset'].includes(type))throw Error('Invalid button type');
    const iconOnly=!!icon&&!label,legacy=iconOnly?'icon-btn ui-icon-button':variant==='game'?'scene-button':'btn'+({secondary:' secondary',danger:' coral',plain:' plain',outline:' plain'}[variant]||'');
    return `<button type="${type}" class="ui-button ui-button--${variant} ${iconOnly?'ui-button--icon':'ui-button--label'} ${legacy} ${esc(className)}${active?' active':''}" ${attrs} aria-label="${esc(ariaLabel)}"${iconOnly?` title="${esc(ariaLabel)}"`:''}${typeof active==='boolean'?` aria-pressed="${active}"`:''}${disabled?' disabled':''}>${icon&&renderIcon?renderIcon(icon):''}${label?`<span class="ui-button-label">${esc(label)}</span>`:''}</button>`;
  }
function art({main,compact,width=72,height=103,rotation=0}, variant='main') {
    if (typeof main !== 'string' || !Number.isFinite(width) || !Number.isFinite(height) || width<=0 || height<=0 || width>4096 || height>4096) throw Error('Invalid card artwork');
    if(![0,90,180,270].includes(rotation))throw Error('Invalid artwork rotation');
    const small=variant==='compact' && typeof compact==='string' && compact.length>0,swap=rotation===90||rotation===270;
    const transform=({0:'',90:`translate(${height} 0) rotate(90)`,180:`translate(${width} ${height}) rotate(180)`,270:`translate(0 ${width}) rotate(-90)`})[rotation];
    const markup=small?compact:main;
    if(/^<svg\b/.test(markup))return V.viewport({width:swap?height:width,height:swap?width:height,className:'piece-art',attrs:`aria-hidden="true" focusable="false" data-art-variant="${small?'compact':'main'}"`,content:`<g${transform?` transform="${transform}"`:''}>${V.place(markup,{x:0,y:0,width,height})}</g>`});
    // Compatibility with immutable archived viewApi-3 HTML recipes.
    return `<svg class="piece-art" viewBox="0 0 ${swap?height:width} ${swap?width:height}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" data-art-variant="${small?'compact':'main'}"><g${transform?` transform="${transform}"`:''}><foreignObject width="${width}" height="${height}"><div xmlns="http://www.w3.org/1999/xhtml" class="piece-artboard" style="width:${width}px;height:${height}px">${small?compact:main}</div></foreignObject></g></svg>`;
  }
function publicFrames({plan,frames,source=null,live,livePlayers='',liveProgress='',label,playLabel,skipLabel,speedLabel,controls=true,lazy=false}) {
  const {id,initial,final,groups}=plan||{};
  if(source){
   const f=source.initial;
   if(typeof id!=='string'||!Array.isArray(groups)||groups.length>64||initial!==0||final!==groups.length||typeof source.id!=='string'||!f||typeof f.markup!=='string'||typeof f.label!=='string')throw Error('PUBLIC_PLAN_INVALID');
   return `<section class="public-sequence" data-public-sequence="${esc(id)}" data-public-lazy data-public-frame-source="${esc(source.id)}" data-presentation-plan="${esc(JSON.stringify({id,initial,final,groups}))}"><div class="public-sequence-stage"><div data-public-display data-dom-key="public-display" data-public-frame="0">${f.markup}${f.players?`<template data-sequence-players>${f.players}</template>`:''}</div></div></section>`;
  }
  if(!Array.isArray(groups)||groups.length!==frames?.length||initial!==0||final!==frames?.length)throw Error('PUBLIC_PLAN_INVALID');
  if(typeof id!=='string'||!Array.isArray(frames)||frames.length>64||frames.some(f=>typeof f.markup!=='string'||typeof f.label!=='string'))throw Error('PUBLIC_FRAMES_INVALID');

  if(lazy){
   const records=[...frames,{markup:live,label,players:livePlayers,progress:liveProgress}].map((f,i)=>({...f,duration:groups[i]?.duration||650}));
   const bank=JSON.stringify(records).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
   const f=records[0],players=f.players?`<template data-sequence-players>${f.players}</template>`:'';
   return `<section class="public-sequence" data-public-sequence="${esc(id)}" data-public-lazy data-presentation-plan="${esc(JSON.stringify({id,initial,final,groups}))}"><div class="public-sequence-stage"><div data-public-display data-dom-key="public-display" data-public-frame="0">${f.markup}${players}</div></div><template data-public-frame-bank>${bank}</template></section>`;
  }
  return `<section class="public-sequence" data-public-sequence="${esc(id)}" data-presentation-plan="${esc(JSON.stringify({id,initial,final,groups}))}"><div class="public-sequence-stage">${[...frames,{markup:live,label,players:livePlayers,progress:liveProgress}].map((f,i)=>`<div data-public-frame="${i}" data-frame-label="${esc(f.label)}" data-frame-progress="${esc(f.progress||'')}"${f.sound?` data-frame-sound="${esc(f.sound)}"`:""}${f.pack?` data-frame-pack="${esc(f.pack)}"`:""}${groups[i]?` data-frame-duration="${esc(groups[i].duration)}"`:""}${i?' hidden':''}>${f.markup}${f.players?`<template data-sequence-players>${f.players}</template>`:''}</div>`).join('')}</div>${controls?`<div class="public-sequence-controls"${frames.length?'':' style="visibility:hidden"'}><button type="button" class="scene-button" data-sequence-play aria-label="${esc(playLabel)}">${frames.length?'Ⅱ':'▶'}</button><output data-sequence-label aria-live="polite">${esc(frames[0]?.label||label)}</output><button type="button" class="scene-button" data-sequence-speed aria-label="${esc(speedLabel)}">1×</button><button type="button" class="scene-button" data-sequence-skip>${esc(skipLabel)}</button></div>`:''}</section>`;
}
function countBadge(count,label=globalThis.PlayroomMessages.text("ui.game-components.737f7561bd7f"),{corner=false,hand=false}={}) {
    if(!Number.isSafeInteger(count)||count<0)throw Error('Invalid piece count');
    return `<span class="piece-count${corner?' is-corner':''}${hand?' is-hand':''}${hand&&count>=100?' is-long-count':''}" data-piece-count="${count}" aria-label="${esc(label)}: ${count}">${count}</span>`;
  }
function shipSilhouette(size){const width=16+size*9;return `<svg class="fleet-ship-icon" width="${width}" height="20" viewBox="0 0 ${width} 20" aria-hidden="true"><path d="M2 11H${width-3}l-5 7H8Z" fill="currentColor"/><path d="M5 10H${width-8}" fill="none" stroke="currentColor" stroke-width="2"/>${Array.from({length:size},(_,i)=>`<rect x="${7+i*9}" y="4" width="4" height="6" rx="1" fill="currentColor"/>`).join('')}</svg>`;}
const checkerArt=(king,movable)=>`<svg class="checker-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="56" r="42" fill="var(--checker-shadow)"/><circle class="piece-contour" cx="50" cy="49" r="42" fill="var(--checker-fill)" stroke="var(--checker-edge)" stroke-width="7"/><circle cx="50" cy="49" r="31" fill="none" stroke="var(--checker-ring)" stroke-width="4"/>${king?'<path d="M27 60 23 37 37 47 50 29 63 47 77 37 73 60ZM29 66H71" fill="none" stroke="var(--checker-mark)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>':''}</svg>`;
 const pipPlaces=Object.freeze({1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]});
 function dieArt(value,{frame='flat',faceUrl,faceLabel}={}){if(value!==null&&value!==undefined&&(!Number.isInteger(value)||value<0||value>1000))throw Error('DIE_VALUE_INVALID');
  const raised=frame==='raised',dots=pipPlaces[value]||[];
  // The host resolves a validated pack image to a Blob URL before rendering.
  const image=typeof faceUrl==='string'&&faceUrl.startsWith('blob:');
  const body=raised?'<rect x="3" y="7" width="54" height="50" rx="11" fill="var(--die-side,#c6c9b2)"/><rect class="piece-contour" x="3" y="3" width="54" height="50" rx="11" fill="var(--die-face,#fffbed)" stroke="var(--die-rim,#ede9d4)" stroke-width="2"/>':'<g transform="scale(1.1111111111)"><rect class="piece-contour" x="2" y="2" width="50" height="50" rx="10" fill="var(--die-face,#fffbed)" stroke="var(--die-rim,#c5cebc)" stroke-width="3"/></g>';
  const mark=image?'<image href="'+esc(faceUrl)+'" x="13" y="'+(raised?11:13)+'" width="34" height="34" preserveAspectRatio="xMidYMid meet"/>':value>6?'<text x="30" y="30" text-anchor="middle" dominant-baseline="central" fill="var(--die-mark,currentColor)" font-family="system-ui,sans-serif" font-size="22" font-weight="800">'+value+'</text>':dots.map(i=>'<circle cx="'+((raised?18:14)+i%3*(raised?12:16))+'" cy="'+((raised?17:14)+Math.floor(i/3)*(raised?12:16))+'" r="'+(raised?3.7:4)+'" fill="var(--die-mark,'+(raised?'#456750':'currentColor')+')"/>').join('');
  const label=faceLabel?' data-face-label="'+esc(faceLabel)+'"':'';
  return '<svg class="'+(raised?'shared-die-art is-raised':'shared-die-art')+'" viewBox="0 0 60 60" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"'+label+'>'+body+mark+'</svg>';
 }
 function dominoDeck(){return root.PlayroomDominoDeck||(typeof require==='function'?require('./domino-deck.js'):null);}
 function dominoFace(a,b,rotation=0){return dominoDeck().face(V,a,b,rotation);}
 function boardCells(columns=8,rows=8,flipped=false){if(!Number.isInteger(columns)||columns<1||columns>32||!Number.isInteger(rows)||rows<1||rows>32)throw Error('BOARD_SIZE_INVALID');return Array.from({length:columns*rows},(_,i)=>{const index=flipped?columns*rows-i-1:i,row=Math.floor(index/columns),column=index%columns;return {index,row,column,dark:(row+column)%2===1};});}
 const bubbleClass=({kind='game',result=null}={})=>'game-speech is-'+(kind==='chat'?'chat':'game')+(result==='success'?' is-success':result==='error'?' is-error':'');
 function scoreTable({head,body,foot='',className='',attributes=''}={}){if(typeof head!=='string'||typeof body!=='string'||typeof foot!=='string')throw Error('SCORE_TABLE_INVALID');return '<table class="'+esc(className)+'" '+attributes+'><thead>'+head+'</thead><tbody>'+body+'</tbody>'+(foot?'<tfoot>'+foot+'</tfoot>':'')+'</table>';}
 function statusBadge(value,{icon}={}){
  const badge=typeof value==='string'?{label:value}:value,label=esc(badge.label);
  if(['avatar-bottom','avatar-center'].includes(badge.position))return `<span data-piece-type="badge" class="player-avatar-label${badge.icon?' is-icon':''}${badge.position==='avatar-center'?' is-center':''}${badge.value>1?' has-multiplier':''}"${/^#[0-9a-f]{6}$/i.test(badge.color||'')?` style="background:${badge.color};color:#111"`:''} role="img" aria-label="${label}" title="${label}">${badge.icon?icon(badge.icon):label}${badge.icon&&badge.value>1?`<b>×${badge.value}</b>`:''}</span>`;
  const tone=['success','danger'].includes(badge.tone)?'is-'+badge.tone:'',color=/^#[0-9a-f]{6}$/i.test(badge.color||'')?` style="background:${badge.color};color:#fff;border-color:${badge.color}"`:'';
  return `<span data-piece-type="badge" class="player-status-badge ${tone}"${color}${badge.motion?` data-motion-counter="${esc(badge.motion)}"`:''}>${badge.icon?`<span class="player-status-icon" role="img" aria-label="${label}" title="${label}" tabindex="0" data-tooltip="${label}">${icon(badge.icon)}</span>`:label}</span>`;
 }
 const tokenShapes={heart:'M12 21S2 14 2 8a5 5 0 0 1 10-2A5 5 0 0 1 22 8c0 6-10 13-10 13Z',meeple:'M9 3a3 3 0 1 1 6 0v3l7 6-3 3-4-3 4 10h-6l-1-6-1 6H5l4-10-4 3-3-3 7-6Z',crown:'M3 6l5 5 4-8 4 8 5-5-2 13H5ZM6 22h12'};
 // Structured items separate physical identity/selection from their printed markup.
 function handColumns(items,isRaised,{width='var(--scene-card-width,var(--size-card))',peek='24px'}={}){
  const narrow=`minmax(${peek},${width})`,columns=[];
  let raised=items.length>0&&isRaised(items[0]);
  for(let i=0;i<items.length;i++){
   const last=i===items.length-1,next=!last&&isRaised(items[i+1]);
   columns.push(last||raised||next?width:narrow);
   raised=next;
  }
  return columns.join(' ');
 }
 function handLayout(items,options){
  if(!Array.isArray(items))throw Error('HAND_ITEMS_REQUIRED');
  const ids=new Set();
  for(const item of items){
   if(!item||typeof item.id!=='string'||!item.id||typeof item.html!=='string'||ids.has(item.id)||(item.selected!==undefined&&typeof item.selected!=='boolean')||(item.locked!==undefined&&typeof item.locked!=='boolean'))throw Error('HAND_ITEM_INVALID');
   ids.add(item.id);
  }
  return {html:items.map(item=>item.html).join(''),count:items.length,
   columns:handColumns(items,item=>item.selected===true||item.locked===true,options)};
 }
 function tokenStrip({value,capacity=1,icon}={}){
  if(!Number.isSafeInteger(value)||value<0||!Number.isSafeInteger(capacity)||capacity<0||capacity>64||!Object.hasOwn(tokenShapes,icon))throw Error('TOKEN_STRIP_INVALID');
  const slots=Math.max(capacity,Math.min(value,8));
  return Array.from({length:slots},(_,i)=>V.viewport({x:-2,y:-2,width:28,height:30,className:'counter-token'+(i>=value?' is-empty':''),attrs:`style="z-index:${i<value?slots*2-i:slots-i}" aria-hidden="true"`,content:`<path d="${tokenShapes[icon]}"/>`})).join('')+(value>slots?`<b>×${value}</b>`:'');
 }
 function pieceIndicators({value,capacity,label='',className=''}={}){
  if(!Number.isSafeInteger(value)||!Number.isSafeInteger(capacity)||capacity<1||capacity>64||value<0||value>capacity)throw Error('PIECE_INDICATORS_INVALID');
  return `<svg class="piece-indicators ${esc(className)}" viewBox="0 0 ${capacity*12} 12" role="img" aria-label="${esc(label)}: ${value}">${Array.from({length:capacity},(_,i)=>`<circle class="piece-indicator${i>=value?' is-empty':''}" cx="${6+i*12}" cy="6" r="4.3"/>`).join('')}</svg>`;
 }
 const rotationController=Object.freeze({
  direction(turns,steps=4){if(!Number.isSafeInteger(turns)||!Number.isSafeInteger(steps)||steps<2)throw Error('ROTATION_INVALID');return (turns%steps+steps)%steps;},
  align(turns,direction,steps=4){this.direction(turns,steps);if(!Number.isSafeInteger(direction)||direction<0||direction>=steps)throw Error('ROTATION_INVALID');return turns+((direction-this.direction(turns,steps)+steps+Math.floor(steps/2))%steps-Math.floor(steps/2));}
 });
 function scoreBadge(counter,{roundTokenArt}={}){
  const display=counter.display,tokens=display?tokenStrip({value:counter.value,...display}):'';
  const tone=/^#[0-9a-f]{6}$/i.test(counter.color||'')?` style="--color-counter-face:${counter.color};--color-counter-mark:white"`:'';
  return `<span${tone} class="player-score is-${counter.kind}${display?' is-token-counter token-'+display.icon+(display.overlap?' is-overlapping':''):''}" data-score-kind="${counter.kind}" data-score-id="${esc(counter.id||counter.kind)}" data-motion-counter="${esc(counter.id||counter.kind)}" aria-label="${esc(counter.label)}: ${counter.value}" title="${esc(counter.label)}: ${counter.value}">${display?tokens:counter.kind==='pieces'?roundTokenArt({value:counter.value}):counter.value}</span>`;
 }

 let cardPrintSequence=0;
 // Physical card geometry belongs to the type; a deck supplies only its printing.
 function cardFrame(drawing,{shape='portrait',foreground='',rim='var(--color-material-card-rim,#e5e6d4)'}={}){
  if(!['portrait','square'].includes(shape))throw Error('CARD_SHAPE_INVALID');const height=shape==='square'?100:140;
  if(/data-piece-type="card-deck"/.test(drawing.slice(0,drawing.indexOf('>'))))return V.normalize(drawing);
  const normalized=V.normalize(drawing),header=normalized.slice(0,normalized.indexOf('>')),metadata=(header.match(/data-(?!art-)[\w-]+="[^"]*"/g)||[]).join(' ');
  const printing=V.place(normalized,{x:1.5,y:1.5,width:97,height:height-6,attrs:'data-art-role="print"'});
  const indexInk=foreground?V.place(foreground,{x:1.5,y:1.5,width:97,height:height-6,attrs:'data-art-role="index-ink"'}):'';
  // Reserve the inner half of the rim for antialiasing. Native SVG clipping
  // uses the same plane as the face even in resized and animated artwork.
  const clip='playroom-card-print-'+(++cardPrintSequence);
  return V.viewport({width:100,height,className:'piece-art card-deck-art',attrs:`data-piece-type="card-deck" ${metadata} data-card-shape="${shape}" aria-hidden="true" focusable="false"`,content:
    `<defs><clipPath id="${clip}" clipPathUnits="userSpaceOnUse"><rect x="3" y="3" width="94" height="${height-9}" rx="10"/></clipPath></defs>`+
    `<rect class="card-depth" x=".5" y="2.5" width="99" height="${height-4}" rx="12.5" fill="var(--color-material-card-side,#aebcae)" stroke="var(--card-outline,#94a58f)" stroke-width="1"/>`+
    `<rect class="card-surface" x="1.5" y="1.5" width="97" height="${height-6}" rx="11.5" fill="var(--color-material-card-face,#fffbed)"/>`+
    `<g clip-path="url(#${clip})">${printing}${indexInk}</g>`+
    `<rect class="card-rim piece-contour" x="1.5" y="1.5" width="97" height="${height-6}" rx="11.5" fill="none" stroke="${esc(rim)}" stroke-width="3"/>`+
    `<rect class="card-outline" x=".5" y=".5" width="99" height="${height-4}" rx="12.5" fill="none" stroke="var(--card-outline,#94a58f)" stroke-width="1"/>`});
 }
 function handArc({half,count,enabled=true,maxAngle=9,minAngle=3,countAngle=12,radiusDivisor=10}){
  if(!enabled)return ()=>({angle:0,y:0});
  half=Math.max(1,half);
  const angle=Math.min(maxAngle,minAngle+countAngle/Math.max(1,count)),radius=Math.max(half/Math.sin(angle*Math.PI/180),half*half/radiusDivisor);
  return x=>{
   x=Math.max(-half,Math.min(half,x));
   return {angle:Math.asin(x/radius)*180/Math.PI,y:radius-Math.sqrt(radius*radius-x*x)};
  };
 }
 function cardBack({backUrl='',shape='portrait'}={}){
  return cardFrame(`<svg class="piece-art card-back-art" viewBox="0 0 70 98" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${backUrl?`<image href="${esc(backUrl)}" width="70" height="98" preserveAspectRatio="xMidYMid meet"/>`:'<rect width="70" height="98" rx="12" fill="#fffdf3"/><rect x="5" y="5" width="60" height="88" rx="7" fill="#3d6853"/><rect x="10.5" y="10.5" width="49" height="77" rx="5" fill="none" stroke="#b7c9a9" stroke-opacity=".47"/><path d="M35 30C38 43 41 46 54 49C41 52 38 55 35 68C32 55 29 52 16 49C29 46 32 43 35 30Z" fill="#dce8c8"/>'}</svg>`,{shape});
 }
 // Compact public hands expose a narrow, cropped part of a 24px card.
 // Keep both symbols in one bounded foreground row, above the physical rim.
 const compactIndexZone=Object.freeze({x:.04,y:.02,width:.60,height:.42});
 function cardIndexInk({rank='',suit='',compact=false,inlineIndex=false}={}){
  // Scale the ten explicitly so browsers and SVG exporters fit it in one slot.
  const ten=String(rank)==='10';
  if(compact===true){
   const fit='textLength="18" lengthAdjust="spacingAndGlyphs"';
   const rankFit=ten?'textLength="36" lengthAdjust="spacingAndGlyphs" transform="scale(.5 1)"':fit;
   const index=`<g data-card-index="top" data-card-index-layout="compact" transform="translate(4 4)">${V.text(rank,{x:0,y:18.5,size:30,anchor:'start',attrs:rankFit})}${V.text(suit,{x:21,y:18.5,size:30,anchor:'start',attrs:fit})}</g>`;
   return V.viewport({width:70,height:98,content:index});
  }
  const indexAxis=6;
  const rankAttrs=ten?`transform="translate(${inlineIndex?0:indexAxis} 0) scale(.5 1)"`:
   String(rank).length>1?'textLength="10" lengthAdjust="spacingAndGlyphs"':'';
  const corner=inlineIndex?
   V.text(rank,{x:0,y:8.5,size:14,anchor:'start',attrs:rankAttrs})+V.text(suit,{x:14,y:8.5,size:14,anchor:'start'}):
   V.text(rank,{x:ten?0:indexAxis,y:9,attrs:rankAttrs})+V.text(suit,{x:indexAxis,y:23,size:14});
  const origin=inlineIndex?[4,4]:[4,5],index=`<g data-card-index="top" transform="translate(${origin[0]} ${origin[1]})">${corner}</g>`,inverted=`<g data-card-index="bottom" transform="translate(${70-origin[0]} ${98-origin[1]}) rotate(180)">${corner}</g>`;
  return V.viewport({width:70,height:98,content:index+inverted});
 }
 function jokerFace(color){
   const red=color==='red';
   const ink=red?'var(--color-material-card-red,#b94f40)':'#25262a';
   const corner='<path d="m15 13 1.8 4.2 4.2 1.8-4.2 1.8L15 25l-1.8-4.2L9 19l4.2-1.8Z"/>';
   const print=V.viewport({width:70,height:98,attrs:`fill="${ink}" stroke="none"`,content:`<g data-joker-print="${red?'red':'black'}">
    <path d="M17 61C15 53 11 47 9 41c10-2 17 3 20 10-1-9 0-17 6-25 6 8 7 16 6 25 3-7 10-12 20-10-2 6-6 12-8 20Z"/>
    <path d="M17 65h36l-4 7H21Z"/>
    <circle cx="9" cy="40" r="3.6"/><circle cx="35" cy="24" r="3.6"/><circle cx="61" cy="40" r="3.6"/>
   </g>${corner}<g transform="translate(70 98) rotate(180)">${corner}</g>`});
   return cardFrame(print);
  }
 function cardFace({rank='',suit='',backUrl='',hidden=false,compact=false,inlineIndex=false,suitOnly=false,crown=false,joker=false,color,main:recipe,variant='main',...geometry}={}){
  if(hidden)return cardBack({backUrl,shape:geometry.shape});
  if(joker)return jokerFace(color);
  if(typeof recipe==='string')return cardFrame(art({main:recipe,compact,...geometry},variant));
  const mark=V.text(suit,{x:35,y:49,size:suitOnly?40:34,attrs:'data-art-anchor="center"'});
  if(suitOnly)return V.viewport({width:70,height:70,className:'piece-art suit-only',attrs:'aria-hidden="true" focusable="false"',content:V.text(suit,{x:35,y:35,size:54})});
  // Indices share the left inset and stay in the declared overlap window.
  // Their ink is above the physical rim; only the face illustration is clipped.
  const crownArt=crown?'<svg x="42" y="10" width="23" height="19" viewBox="0 0 40 32" preserveAspectRatio="xMidYMid meet"><path d="m3 10 8 7L20 2l9 15 8-7-5 20H8Z" fill="var(--color-material-card-crown,#c9a44f)"/></svg>':'';
  return cardFrame(V.viewport({width:70,height:98,className:'piece-art standard-card-print'+(inlineIndex?' inline-index-face':''),attrs:'aria-hidden="true" focusable="false"',content:mark+crownArt}),{foreground:cardIndexInk({rank,suit,compact:compact===true,inlineIndex})});
 }
 // The renderer, lobby and author audit share a catalog of logical prints.
 // Canonical paths win over the first matching path in an older bundle.
 function indexCharacterAssets(files){
  const rows=new Map(),styles=['minimal','simple'];
  const canonical=(style,character)=>'assets/shared-packs/characters-'+style+'/runtime/'+character+'.svg';
  for(const file of files?.keys()||[]){
   if(!file.endsWith('.svg'))continue;
   const name=file.slice(file.lastIndexOf('/')+1,-4);
   if(!name)continue;
   for(const style of styles){
    if(!file.includes('/characters-'+style+'/'))continue;
    let row=rows.get(name);
    if(!row){
     row={paths:{minimal:undefined,simple:undefined},legacy:{minimal:[],simple:[]}};
     rows.set(name,row);
    }
    row.legacy[style].push(file);
    if(!row.paths[style]||file===canonical(style,name))row.paths[style]=file;
   }
  }
  for(const {paths} of rows.values())Object.freeze(paths);
  function get(character){
   if(typeof character!=='string'||!character)return null;
   const slash=character.lastIndexOf('/'),row=rows.get(character.slice(slash+1));
   if(!row)return null;
   if(slash<0)return row.paths;
   // Preserve nested identifiers from older bundles without scanning
   // unrelated images or changing their canonical path preference.
   const find=style=>{
    const path=canonical(style,character);
    return files.has(path)?path:row.legacy[style].find(file=>file.endsWith('/'+character+'.svg'));
   };
   const minimal=find('minimal'),simple=find('simple');
   return minimal||simple?{minimal,simple}:null;
  }
  const preferred=(paths,style)=>paths&&(style==='simple'?(paths.simple||paths.minimal):(paths.minimal||paths.simple));
  return {
   get,
   file(character,style){return preferred(get(character),style);},
   *filesForStyle(style){
    for(const {paths} of rows.values())yield preferred(paths,style);
   }
  };
 }
 function characterFace({character='',characterSources={},source='',sourceForStyle}={}, {variant='minimal'}={}){
  const lookup=style=>sourceForStyle?.(style)||characterSources[style];
  let style=variant;
  let uri=lookup(style);
  if(!uri){
   for(const fallback of ['minimal','simple']){
    if(fallback===variant)continue;
    uri=lookup(fallback);
    if(uri){style=fallback;break;}
   }
  }
  uri||=source;
  return cardFrame(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-character-style="${esc(style)}" data-character-id="${esc(character)}"><image href="${esc(uri)}" x="4" y="20" width="92" height="96" preserveAspectRatio="xMidYMid meet"/></svg>`);
 }
 // A type owns geometry/rendering operations. Asset variants and pack rules specialize it.
 const suitOrder=new Map(['♥','♦','♣','♠'].map((suit,index)=>[suit,index]));
 const elementOrder=new Map(['air','earth','water','fire','green','yellow','blue','red'].map((element,index)=>[element,index]));
 const faceRanks=Object.freeze({J:11,Q:12,K:13,A:14});
 const compare=(a,b)=>a===b?0:a<b?-1:1;
 class GameElement {
  constructor(ratio){this.ratio=Object.freeze(ratio);}
  transferFrames(from,to,options){return root.PlayroomMotion.transferFrames(from,to,options);}
 }
 class CardDeck extends GameElement {
  constructor(stacking){super([5,7]);this.stacking=Object.freeze(stacking);}
  orderHand(cards,mode){
   if(mode==='received')return cards;
   const byType=mode==='type';
   const type=card=>{
    if(card.joker)return Infinity;
    const element=card.element||card.color;
    return (element?elementOrder.get(element):suitOrder.get(card.suit))??Infinity;
   };
   const rank=card=>card.joker?15:card.rank??(faceRanks[card.value]||Number(card.value)||Infinity);
   if(cards.length<=7)return cards.slice().sort((a,b)=>byType?compare(type(a),type(b))||compare(rank(a),rank(b)):compare(rank(a),rank(b))||compare(type(a),type(b)));
   // Compute printed keys once. A stable sort preserves receipt order for ties.
   const keyed=cards.map(card=>({card,type:type(card),rank:rank(card)}));
   keyed.sort(byType?(a,b)=>compare(a.type,b.type)||compare(a.rank,b.rank):(a,b)=>compare(a.rank,b.rank)||compare(a.type,b.type));
   return keyed.map(entry=>entry.card);
  }
  handStep(width,count,available,arc,policy,stacking=this.stacking){
   const fit=count>1?(available-2*width-10)/Math.max(1,count-2):0;
   return Math.max(width*stacking[arc?'arc':'horizontal'],Math.min(width*policy.maxDefaultExposure,Math.max(policy.peekBasePx,fit)));
  }
  handArc(params){return handArc(params);}
  pose(params){return handArc(params)(params.x);}
 }
 // Frame functions are also passed to renderers as standalone callbacks.
 CardDeck.prototype.frame=CardDeck.prototype.face=CardDeck.prototype.back=V.render(cardFrame);
 // A new print supplies only artwork and optional index clearance. All decks
 // share sorting, fan geometry, framing and motion through the same prototype.
 const cardStacking=Object.freeze({horizontal:.32,arc:.4,vertical:.23,faceDown:.14});
 class Domino extends GameElement {
  constructor(){super([4,7]);}
  orderHand(tiles,mode){return mode==='rank'?tiles.slice().sort((a,b)=>(a.a+a.b)-(b.a+b.b)):tiles;}
  render(params){return dominoFace(params.a,params.b,params.rotation||0);}
 }
 class Checker extends GameElement {
  constructor(){super([1,1]);}
  render(params){return V.normalize(checkerArt(params.king,params.movable));}
 }
 const pieceTypes=Object.freeze({
  'card-deck':Object.freeze(new CardDeck(cardStacking)),
  'elemental-deck':Object.freeze(Object.assign(new CardDeck(cardStacking),{render:card=>root.PlayroomElementalDeck.face(card)})),
  die:Object.freeze({ratio:Object.freeze([1,1]),render:params=>V.normalize(dieArt(params.value,params))}),
  checker:Object.freeze(new Checker()),
  domino:Object.freeze(new Domino()),
  counter:Object.freeze({render:params=>countBadge(params.value,params.label,params)}),
  badge:Object.freeze({render:scoreBadge,status:statusBadge})
 });
 const defaultRenderers=Object.freeze({'character-face':characterFace,die:pieceTypes.die.render,checker:pieceTypes.checker.render,domino:pieceTypes.domino.render,ship:params=>shipSilhouette(params.size),
  counter:pieceTypes.counter.render,bubble:params=>`<span class="${bubbleClass(params)}">${esc(params.text||'')}</span>`,'score-table':scoreTable,'card-face':cardFace,'card-back':params=>cardFace({...params,hidden:true}),
  board:params=>`<svg viewBox="0 0 ${params.columns||8} ${params.rows||8}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${boardCells(params.columns||8,params.rows||8).map(cell=>`<rect x="${cell.column}" y="${cell.row}" width="1" height="1" fill="var(--color-material-board-${cell.dark?'dark':'light'},${cell.dark?'#84a187':'#e6e5ca'})"/>`).join('')}</svg>`});
 class AssetResolver {
  constructor({catalog={},skins={},palette={},renderers={},skinFor=null}={}){this.skinFor=skinFor;this.catalog=JSON.parse(JSON.stringify(catalog));this.skins={...skins};this.palette={...palette};this.renderers={...defaultRenderers,...renderers};}
  resolve(family,params={}){const spec=Object.hasOwn(this.catalog,family)?this.catalog[family]:null;if(!spec)throw Error('ASSET_FAMILY_UNKNOWN');const requested=(family==='card-face'&&spec.variants.includes(params.faceVariant)?params.faceVariant:null)||this.skinFor?.(family,params.packId)||this.skins[family]||spec.default,variant=spec.variants.includes(requested)?requested:spec.default;return Object.freeze({family,type:spec.type||null,variant,stacking:spec.stacking?.[variant]||pieceTypes[spec.type]?.stacking||null,missing:variant!==requested,ratio:spec.ratio||null,materials:Object.freeze(Object.fromEntries(Object.entries(spec.materials||{}).map(([name,slot])=>[name,this.palette[slot]||null])))});}
  uri(family,uri){if(typeof uri!=='string'||!uri.startsWith('data:image/svg+xml;'))return uri;const index=uri.indexOf(',');let svg=uri.slice(index+1);if(uri.slice(0,index).includes(';base64'))return uri;svg=decodeURIComponent(svg);for(const [source,slot]of Object.entries(this.catalog[family]?.replaceColors||{}))svg=svg.replaceAll(source,this.palette[slot]||source);return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);}
  render(family,params={}){
   if(family==='card-back'&&(params.backUrls||params.backUrlForSet)){
    const face=this.resolve('card-face',params).variant;
    const set=params.assetSet||(['mini-split','mini-split-four-color'].includes(face)?'mini-split-deck':'standard-deck');
    params={...params,backUrl:params.backUrlForSet?.(set)||params.backUrls?.[set]||params.backUrl};
   }
   const resolved=this.resolve(family,params),renderer=this.renderers[family+':'+resolved.variant]||this.renderers[family];
   if(typeof renderer!=='function')throw Error('ASSET_RENDERER_MISSING');
   const standardFace=family==='card-face'&&typeof params.main!=='string'&&!params.hidden&&!params.joker;
   const mini=standardFace&&['mini-split','mini-split-four-color'].includes(resolved.variant)&&globalThis.PlayroomMiniSplitDeck;
   const inline=standardFace&&['compact-index','compact-index-four-color'].includes(resolved.variant);
   let markup=inline?cardFace({...params,inlineIndex:true}):mini?(globalThis.PlayroomMiniSplitDeck.face(params)||cardFace(params)):renderer(params.backUrl?{...params,backUrl:this.uri(family,params.backUrl)}:params,resolved);
   if(standardFace&&['classic-four-color','mini-split-four-color','compact-index-four-color'].includes(resolved.variant)){
    const ink={'♥':'var(--color-material-card-red,#b94f40)','♣':'var(--color-material-card-club,#2d68ab)','♦':'var(--color-material-card-diamond,#ac6711)','♠':'var(--color-material-card-ink,#264e43)'}[params.suit];
    // Keep colour inside the SVG children so live skin changes remove it cleanly.
    if(ink)markup=markup.replace(/^(<svg[^>]*>)/,`$1<g class="four-color-suit" style="color:${ink}">`).replace(/<\/svg>$/,'</g></svg>');
   }
   if(resolved.type==='card-deck'&&!params.suitOnly)markup=pieceTypes['card-deck'].frame(markup);
   if(resolved.type&&resolved.type!=='card-deck')markup=markup.replace(/^(<[^ >]+)/,`$1 data-piece-type="${resolved.type}"`);
   // Authored printing recipes own their exposed ink; generic skins keep their catalogue geometry.
   const recipeStacking=family==='card-face'&&typeof params.main==='string'?params.stacking:null;
   const stacking=recipeStacking||(standardFace&&params.compact===true?{...resolved.stacking,
    protectedZones:[...(resolved.stacking?.protectedZones||[]),compactIndexZone],
    horizontal:Math.max(resolved.stacking?.horizontal||0,.65),vertical:Math.max(resolved.stacking?.vertical||0,.44),arc:Math.max(resolved.stacking?.arc||0,.65)}:resolved.stacking);
   if(family==='card-face'&&stacking)markup=markup.replace(/^(<svg[^>]*)(>)/,`$1 data-card-stacking="${esc(JSON.stringify(stacking))}"$2`);
   return /^<svg\b/.test(markup)?V.normalize(markup):markup;
  }
 }
 const layoutPolicy=(function(){
 'use strict';
 const fields=Object.freeze(['fieldAspect','fieldSizing','actionPlacement','fieldDropZone','actionReserve','showTurn','hidePlayers','layout']);
 const seats=new Set(['north','north-west','north-east','west','east','south-west','south-east','south']);
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 function check(condition,code){if(!condition)throw Object.assign(Error(code),{code});}
 function validate(value,playerCount){
  check(value.fieldAspect===undefined||Number.isFinite(value.fieldAspect)&&value.fieldAspect>0&&value.fieldAspect<=10,'LAYOUT_ASPECT_INVALID');
  check(value.fieldSizing===undefined||['fit','content','scroll'].includes(value.fieldSizing),'LAYOUT_SIZING_INVALID');
  check(!(['content','scroll'].includes(value.fieldSizing)&&value.fieldAspect!==undefined),'LAYOUT_ASPECT_SIZING_CONFLICT');
  check(value.actionPlacement===undefined||value.actionPlacement==='header-landscape','LAYOUT_ACTION_PLACEMENT_INVALID');
  for(const key of ['fieldDropZone','actionReserve','showTurn','hidePlayers'])check(value[key]===undefined||typeof value[key]==='boolean','LAYOUT_FLAG_INVALID');
  check(!value.hidePlayers||playerCount===1,'LAYOUT_SOLO_INVALID');
  const layout=value.layout||{};
  check(record(layout)&&Object.keys(layout).every(key=>['focus','seats','duplicateSelf','wideHand','overrides'].includes(key)),'LAYOUT_POLICY_INVALID');
  check(layout.focus===undefined||['hands','field','balanced'].includes(layout.focus),'LAYOUT_FOCUS_INVALID');
  for(const key of ['duplicateSelf','wideHand'])check(layout[key]===undefined||typeof layout[key]==='boolean','LAYOUT_FLAG_INVALID');
  check(layout.seats===undefined||Array.isArray(layout.seats)&&layout.seats.length===playerCount&&layout.seats.every(seat=>seats.has(seat)),'LAYOUT_SEATS_INVALID');
  const overrides=layout.overrides||{};
  check(record(overrides)&&Object.keys(overrides).every(key=>['fieldColumns','opponentsAlign','playerIndicators','mirrorIndicators'].includes(key)),'LAYOUT_OVERRIDES_INVALID');
  check(overrides.fieldColumns===undefined||overrides.fieldColumns===3,'LAYOUT_COLUMNS_INVALID');
  check(overrides.opponentsAlign===undefined||['start','end'].includes(overrides.opponentsAlign),'LAYOUT_ALIGN_INVALID');
  check(overrides.playerIndicators===undefined||overrides.playerIndicators==='below-avatar','LAYOUT_INDICATORS_INVALID');
  check(overrides.mirrorIndicators===undefined||typeof overrides.mirrorIndicators==='boolean','LAYOUT_MIRROR_INVALID');
  return value;
 }
 function options(scene,playerCount){const value=Object.fromEntries(fields.filter(key=>scene[key]!==undefined).map(key=>[key,scene[key]]));validate(value,playerCount);return value;}
 return Object.freeze({fields,validate,options});
})();
 function dominoBackArt(){return dominoDeck().back(V);}
 // The original raised mark token; shared by ruled grid games and rulebook art.
 function markTokenArt(mark){
  if(mark===null||mark===undefined||mark==='')return '';
  const C=root.PlayroomComponents;if(!C)throw Error('SDK_COMPONENT_UNAVAILABLE');
  const content=mark==='X'?'<path d="M30 25 70 65M70 25 30 65"/>':mark==='O'?'<circle cx="50" cy="45" r="24"/>':V.text(String(mark),{x:50,y:45,size:40,fill:'currentColor',attrs:'stroke="none"'});
  return C.roundTokenArt().replace('class="round-token-art','style="display:block;width:84%;height:84%;--round-token-fill:var(--color-material-card-face,#fff9e6)" class="mark-token-art round-token-art').replace('</svg>','<g fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round">'+content+'</g></svg>');
 }
 function standardCardIdentity(value){
  const hidden=!value||value.hidden;
  const rank=hidden?'':value.joker?globalThis.PlayroomMessages.text("ui.game-components.2f0a8ec85914"):({14:globalThis.PlayroomMessages.text("ui.game-components.7614b90a1064"),13:globalThis.PlayroomMessages.text("ui.game-components.130b874a5c04"),12:globalThis.PlayroomMessages.text("ui.game-components.55cea60d6cce"),11:globalThis.PlayroomMessages.text("ui.game-components.8b7b577aa31e")})[value.rank]||value.rank,suit=hidden?'':value.suit||'';
  const red=!hidden&&(value.color==='red'||suit==='♥'||suit==='♦');
  const label=hidden?globalThis.PlayroomMessages.text("ui.game-components.c13a6680430c"):value.joker?globalThis.PlayroomMessages.text("ui.game-components.232b69813cbf",{p0:String(red?globalThis.PlayroomMessages.text("ui.game-components.21b4d916f326"):globalThis.PlayroomMessages.text("ui.game-components.1ca9b6b05dfc"))}):`${rank} ${suit}`;

  return {hidden,rank,suit,red,label};
 }
 function createHelpers(H,source){
function cardDescriptor(value,attrs='disabled',extra=''){
  const tag=attrs==='disabled'?'span':'button',{hidden,rank,suit,red,label}=standardCardIdentity(value);
  return {tag,className:`shared-card ${hidden?'shared-card-back':''} ${red?'shared-red':''} ${extra}`,attrs:tag==='button'?attrs:'',entity:!hidden&&value.id?entityKeyFromParts('card',value.id):null,label,family:hidden?'card-back':'card-face',params:{rank,suit,hidden,...(!hidden&&value.joker?{joker:true,color:value.color}:{}),...(!hidden&&value?.compact===true?{compact:true}:{}),crown:!!value?.crown,backUrl:hidden?source('card-back',value?.assetSet):'',...(hidden?{assetSet:value?.assetSet,backUrls:Object.fromEntries((value?.assetSet?[value.assetSet]:['standard-deck','mini-split-deck']).map(set=>[set,source('card-back',set)]))}:{})}};
 }
function renderCard({tag,className,attrs,entity,label,family,params}){
  return `<${tag} data-size-role="card" class="${className}" ${attrs} ${entity?`data-entity="${H.esc(entity)}"`:''} aria-label="${H.esc(label)}">${H.assetArt(family,params,p=>cardFace(p))}</${tag}>`;
 }
function card(value,attrs='disabled',extra=''){return renderCard(cardDescriptor(value,attrs,extra));}

function cardSlot({suit='',attrs='disabled',className='',label='',kind='empty',tag='button'}={}){
  if(!['button','span'].includes(tag))throw Error('Invalid card slot tag');
  const placement={x:1.5,y:1.5,width:97,height:137};
  const print=suit?V.place(H.assetArt('card-face',{suit,suitOnly:true},cardFace),{...placement,attrs:`data-asset-placement="${esc(JSON.stringify(placement))}"`}):'';
  const surface=V.viewport({width:100,height:140,className:'piece-art card-slot-art',attrs:'data-art-role="empty-surface" aria-hidden="true" focusable="false"',content:`<rect x=".5" y=".5" width="99" height="139" rx="12.5" fill="var(--card-slot-face,#aeb2af)" stroke="var(--color-material-card-ink,#264e43)" stroke-opacity=".1"/><rect x="1.5" y="1.5" width="97" height="137" rx="11.5" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="2"/>${print}`});
  return `<${tag} data-size-role="card" class="shared-card-slot ${esc(className)} ${suit==='♥'||suit==='♦'?'shared-red':''}" ${attrs} data-card-slot="${esc(kind)}" aria-label="${esc(label)}">${surface}</${tag}>`;
 }
const cover=content=>H.svg(`<ellipse data-cover-shadow cx="151" cy="158" rx="112" ry="14" fill="#365e4720"/><g data-cover-art>${content}</g>`);
  const die=(value,attrs='disabled',extra='')=>'<button class="shared-die '+extra+(/\bdisabled\b/.test(attrs)?'':' is-playable')+(/aria-pressed="true"/.test(attrs)?' is-selected':'')+'" '+attrs+' aria-label="'+globalThis.PlayroomMessages.text("ui.game-components.c21f8ac4292c")+H.esc(value||globalThis.PlayroomMessages.text("ui.game-components.22c66b66eaa1"))+'">'+H.assetArt('die',{value},()=>dieArt(value))+'</button>';
  return Object.freeze({entityRef,entityKey,validMetric,actionSelector,handLayout,tokenStrip,pieceIndicators,rotationController,button:options=>button(options,{icon:H.icon}),card,cardDescriptor,renderCard,cardSlot,die,cover,checkerArt:(king,movable)=>H.assetArt('checker',{king,movable},()=>checkerArt(king,movable)),dominoFace:(a,b,rotation=0)=>H.assetArt('domino',{a,b,rotation},()=>dominoFace(a,b,rotation)),shipSilhouette:size=>H.assetArt('ship',{size},()=>shipSilhouette(size)),scoreTable:params=>H.assetArt('score-table',params,()=>scoreTable(params)),boardCells,dieArt:(value,params={})=>H.assetArt('die',{value,...params},()=>dieArt(value,params)),bubbleClass});
 }
 return Object.freeze({foldedChainLayout,foldedChainOffset,dominoBackArt,layoutPolicy,markTokenArt,vector:V,entityRef,entityKey,validMetric,actionSelector,handLayout,tokenStrip,pieceIndicators:V.render(pieceIndicators),rotationController,button,art,publicFrames,handColumns,countBadge,standardCardIdentity,shipSilhouette:V.render(shipSilhouette),checkerArt:V.render(checkerArt),dominoFace,dieArt:V.render(dieArt),boardCells,bubbleClass,scoreTable,createHelpers,AssetResolver,defaultRenderers,pieceTypes,cardFrame:V.render(cardFrame),cardIndexInk:V.render(cardIndexInk),cardFace:V.render(cardFace),cardBack:V.render(cardBack),indexCharacterAssets,characterFace:V.render(characterFace),scoreBadge});
});
