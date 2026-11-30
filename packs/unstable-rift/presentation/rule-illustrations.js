// Illustrations use the public card prints and counters from the table.
globalThis.PlayroomPackRuleIllustrations={
  create(){
    const shared=globalThis.PlayroomShared,art=shared.rulebookArt(),H=globalThis.PlayroomViews.helpers;
    const label=key=>H.esc(SDK.text('rules.'+key));
    const group=(kind,content)=>'<div class="rule-art-rift-'+kind+'">'+content+'</div>';
    const card=(kind,order=false,withToken=false)=>shared.energyCard(kind,order,withToken);
    const setup=(...stable)=>group('settings',
      group('safe',art.row(H.icon('check'),...stable.map(kind=>card(kind,true))))+
      group('unsafe',art.row(H.icon('close'),card('fire',true))));
    const effect=(kind,tone,key)=>group('effect',group(tone,card(kind))+group('label',label(key)));
    const figures={
   "table-overview":()=>art.scene(group('setup',
        group('field',Array.from({length:16},(_,i)=>card({2:'water',4:'light',11:'earth'}[i]||null)).join(''))+
        group('overview-tools',
          group('unsafe',art.row(H.icon('close'),card('fire',true)))+
          group('safe',art.row(H.icon('check'),card('water',true,true),group('empty','')))+
          group('neutral',art.row(H.icon('sparkle'),card('light',true,true),card('dark',true)))))),
      source:()=>art.scene(group('setup',
        group('field',Array.from({length:16},()=>card(null)).join(''))+setup('water'))),
      effects:()=>art.scene(group('effects',[
        effect('water','safe','stableEffect'),effect('fire','unsafe','unstableEffect'),
        effect('air','neutral','neutralEffect'),effect('light','bonus','lightEffect'),effect('dark','bonus','darkEffect')
      ].join(''))),
      bank:()=>art.scene(art.row(card('water'),card('light'),art.arrow(),art.button(SDK.text('table.bank')),
        shared.energyCounter('water','+4'))),
      break:()=>art.scene(group('break',group('label',label('before'))+setup('water')+
        group('label',label('after'))+setup('water','earth'))),
      cancellation:()=>art.scene(art.row(card('light'),card('dark'),art.arrow(),shared.energyCounter('light','0'))),
      score:()=>art.scene(art.row(shared.energyCounter('water','+3'),shared.energyCounter('dark','×2'),
        art.arrow(),shared.energyCounter('water','6')))
    };
    return id=>figures[id]?.()||'';
  }
};
