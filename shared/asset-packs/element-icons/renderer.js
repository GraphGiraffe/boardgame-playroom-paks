(function(root){
 'use strict';
 // Shared silhouettes in a 100 by 100 art plane.
 const special={
  light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M3.34 7l2.6 1.5m12.12 7 2.6 1.5M3.34 17l2.6-1.5m12.12-7 2.6-1.5"/>',
  dark:'<path d="M17 3a9 9 0 1 0 4 13A9 9 0 0 1 17 3Z"/>'
 };
 const specialGlyph=content=>'<g transform="translate(12 12) scale(3.1667)" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+content+'</g>';
 root.PlayroomSpecialElementColors=Object.freeze({light:"#c97c2e",dark:"#76558e",order:"#87c85f",chaos:"#ef5365"});
 root.PlayroomElementIcons=Object.freeze({order:specialGlyph('<path d="M12 3v17m-4 0h8M4 6h16M2 14l3-8 3 8m8 0 3-8 3 8"/><path fill="currentColor" stroke="none" d="M1 14h8a4 4 0 0 1-8 0m14 0h8a4 4 0 0 1-8 0"/>'),chaos:Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+' 50 50)" fill="currentColor" d="M47 51V29h-6l9-14 9 14h-6v22Z"/>').join(''),light:specialGlyph(special.light),dark:specialGlyph(special.dark),air:'<path d="M23 39h37c16 0 16-19 4-19-7 0-10 5-10 8M17 51h58c16 0 16 20 4 20-7 0-10-5-10-8M29 64h21c12 0 12 16 2 16" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>',earth:'<path d="m18 68 16-34 21-8 25 21 4 24-42 8Z" fill="currentColor"/><path d="m34 34 11 24 35-11M45 58l-3 21" fill="none" stroke="#fffbed" stroke-width="4"/>',water:'<path d="M50 17C41 31 25 47 25 62a25 25 0 0 0 50 0C75 47 59 31 50 17Z" fill="currentColor"/><path d="M36 58q-2 13 10 17" fill="none" stroke="#fffbed" stroke-width="5" stroke-linecap="round"/>',fire:'<path d="M52 15c6 24 25 28 25 47a27 27 0 0 1-54 0c0-10 5-21 14-29-1 12 1 18 7 21 8-11 9-22 8-39Z" fill="currentColor"/><path d="M52 51c0 12-10 17-10 24a10 10 0 0 0 20 0c0-8-8-15-10-24Z" fill="#fffbed"/>'});
})(globalThis);
