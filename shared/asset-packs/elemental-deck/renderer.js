(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomElementalDeck=api;})(globalThis,function(root){
 'use strict';
 const palette=Object.freeze({
  dark:['dark','#eee7f3','#76558e','#473355',12,12,76,76,1.4],
  light:['light','#fff0d8','#c97c2e','#774619',12,12,76,76,1.4],
  order:['order','#eaf5df','#87c85f','#345a29',12,12,76,76,1.4],
  chaos:['chaos','#ffe5e8','#ef5365','#871e37',12,12,76,76,1.4],
  green:['air','#e1efe3','#3e8b68','#2e694f',15.8,12.9,72.4,71.6,1.41],
  yellow:['earth','#f8ebcb','#e5ad37','#7f5b19',18,26,66,53,1.56],
  blue:['water','#deeff5','#4a9dbb','#2d6680',25,17,50,70,1.54],
  red:['fire','#f9e1d8','#e16b4f','#a24533',23,15,54,74,1.43]
 });
 const values=new Set('2 3 4 5 6 7 8 9 10 J Q K A'.split(' '));
 const effects=new Set(['+1','+2','+4','+5','↻','⇄','∞','⊘','suit-picker']);
 const cache=new Map();

 // This artwork shares the back's white paper and the 6-unit colored rim.
 const field='x="10" y="10" width="180" height="254" rx="24.285714"';
 const body='<rect class="elemental-card-depth" x="1" y="6.5" width="198" height="272.5" rx="33.285714" fill="#aebcae" stroke="#94a58f" stroke-width="2"/>'+
  '<rect class="elemental-card-paper" width="200" height="274" rx="34.285714" fill="#fffdf3"/>';
 function label(value,x,y,size,ink,outline,corner=false){
  const narrow=corner&&value==='10';
  const text='<text x="'+(narrow?0:x)+'" y="'+y+'" text-anchor="'+(corner?'start':'middle')+'" font-family="DejaVu Sans, system-ui, sans-serif" font-weight="bold" font-size="'+size+'"'+
   ' fill="'+ink+'" stroke="'+outline+'" stroke-width="2" stroke-linejoin="round" paint-order="stroke fill">'+value+'</text>';
  if(narrow)return '<g transform="translate('+x+' 0) scale(.5 1)">'+text+'</g>';
  if(value!=='6'&&value!=='9'&&value!=='+5')return text;
  const center=x+(corner?size*.35:0),half=size*(value==='+5'?.55:.24),lineWidth=size*.07;
  const underlineY=y+size*29/2048+2+(corner?3:2.25)+lineWidth/2;
  const line='x1="'+(center-half)+'" x2="'+(center+half)+'" y1="'+underlineY+'" y2="'+underlineY+'" stroke-linecap="round"';
  return text+'<line '+line+' stroke="'+outline+'" stroke-width="'+(lineWidth+2)+'"/><line '+line+' stroke="'+ink+'" stroke-width="'+lineWidth+'"/>';
 }
 // Match the tiles on the deck back, using the same silhouette and material
 // palette without rotating the badge.
 function suitBadge(color,{x=0,y=0,size=64,cover=false}={}){
  if(!Object.hasOwn(palette,color))return null;
  const [element,light,ink,outline,left,top,width,height]=palette[color];
  const silhouette=root.PlayroomElementIcons?.[element];
  if(!silhouette)return null;
  const scale=46/Math.max(width,height);
  const transform='translate('+(32-(left+width/2)*scale)+' '+(32-(top+height/2)*scale)+') scale('+scale+')';
  return '<svg class="elemental-suit-badge" x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" viewBox="0 0 64 64" aria-hidden="true" focusable="false">'+
   '<rect x="1.5" y="1.5" width="61" height="61" rx="15.25" fill="'+ink+'" stroke="'+outline+'" stroke-width="2.5"/>'+
   '<g color="'+(cover?'#fffbed':light)+'" transform="'+transform+'">'+
   (cover?silhouette.replaceAll('#fffbed',ink):silhouette)+'</g></svg>';
 }
 function suitPicker(){
  return ["green","yellow","blue","red"].map((color,index)=>suitBadge(color,{x:65+index%2*40,y:105+Math.floor(index/2)*40,size:30})||'').join('');
 }
 function face({color,value,effect}={}){
  if(typeof color!=='string'||!Object.hasOwn(palette,color)||!values.has(value)||effect!==undefined&&!effects.has(effect))return null;
  const key=JSON.stringify([color,value,effect]),cached=cache.get(key);
  if(cached)return cached;
  const [element,tint,ink,outline,x,y,width,height,scale]=palette[color];
  // Use the arena's published silhouettes. Only their fitting is deck-specific.
  const silhouette=root.PlayroomElementIcons?.[element];
  const motif=silhouette?'<g color="'+outline+'" transform="translate('+ (132-(x+width/2)*scale)+' '+(77-(y+height/2)*scale)+') scale('+scale+')">'+silhouette+'</g>':'';
  const watermarks='<g opacity="'+(value==='Q'?.16:.22)+'">'+motif+'<g transform="rotate(180 100 137)">'+motif+'</g></g>';
  const corner=label(value,24,51,41,ink,outline,true);
  const mark=effect||value,size=mark==='∞'?110:mark.length===1?88:71;
  const center=mark==='suit-picker'?suitPicker():label(mark,100,140+size*.35,size,ink,outline);
  const print='<g data-elemental-print="'+color+'">'+watermarks+corner+
   '<g transform="rotate(180 100 137)">'+corner+'</g>'+
   '<g transform="translate(100 137) rotate('+(mark==='suit-picker'?0:-9)+') scale(1.27619) translate(-100 -140)">'+center+'</g></g>';
  const frame='<rect '+field+' fill="'+tint+'"/>'+print+
   '<rect class="elemental-card-rim" x="13" y="13" width="174" height="248" rx="21.285714" fill="none" stroke="'+ink+'" stroke-width="6"/>'+
   '<rect x="1" y="1" width="198" height="272" rx="33.285714" fill="none" stroke="#94a58f" stroke-width="2"/>';
  const svg='<svg class="piece-art elemental-deck-face" data-piece-type="card-deck" viewBox="0 0 200 280" aria-hidden="true" focusable="false">'+body+frame+'</svg>';
  cache.set(key,svg);
  return svg;
 }
 // Use the same inks for the printed suits and for controls that choose a suit.
 const colors=Object.freeze(Object.fromEntries(Object.entries(palette).map(([color,entry])=>[color,entry[2]])));
 return Object.freeze({face,colors,suitBadge});
});
