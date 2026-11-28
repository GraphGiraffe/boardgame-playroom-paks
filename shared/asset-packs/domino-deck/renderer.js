(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.PlayroomDominoDeck=api;})(globalThis,function(){
 'use strict';
 const pips=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8],[0,2,3,4,5,6,8],[0,1,2,3,5,6,7,8],[0,1,2,3,4,5,6,7,8]];
 const ink='var(--color-material-domino-ink,#365f4c)';
 const paper='var(--color-material-domino-face,#fffbed)';
 const rim='var(--color-material-domino-rim,#9cae98)';
 // Keep the physical body identical in the hand, chain, rules and history.
 const body='<rect class="domino-depth" x=".5" y="3.5" width="47" height="80" rx="7" fill="var(--color-material-domino-side,#c4c7b3)"/>';
 const surface=stroke=>'<rect class="piece-contour" x=".75" y=".75" width="46.5" height="79" rx="7" fill="'+paper+'" stroke="'+stroke+'" stroke-width="1.5"/>';
 function face(vector,a,b,rotation=0){
  const marks=(value,y,half)=>'<g data-domino-half="'+half+'">'+(pips[value]||pips[9]).map(i=>
   '<circle cx="'+(14+i%3*10)+'" cy="'+(y+(Math.floor(i/3)-1)*10)+'" r="4" fill="'+ink+'"/>').join('')+'</g>';
  return vector.viewport({width:48,height:84,rotation,className:'piece-art domino-print',attrs:'aria-hidden="true" focusable="false"',
   content:body+surface(rim)+'<path d="M8 40H40" stroke="'+rim+'" stroke-width="1.5"/>'+marks(a,20,'upper')+marks(b,60,'lower')});
 }
 function back(vector){
  return vector.viewport({width:48,height:84,className:'piece-art domino-back-surface',attrs:'data-piece-type="domino" aria-hidden="true"',
   content:body+surface(ink)+'<rect x="2.5" y="2.5" width="43" height="75.5" rx="5.5" fill="'+ink+'"/>'+
    '<rect x="3.5" y="3.5" width="41" height="73.5" rx="4.5" fill="none" stroke="'+paper+'" stroke-opacity=".35"/>'});
 }
 return Object.freeze({face,back});
});
