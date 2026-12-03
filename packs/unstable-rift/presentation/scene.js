(function(root){
  'use strict';
  const msg=key=>({key});
  const text=key=>SDK.text(key);
  const paragraphs=(...keys)=>keys.map(key=>msg('rules.'+key));
  const figure=(id,caption)=>({id,role:'diagram',caption:msg('rules.'+caption)});
  const title=key=>msg('rules.'+key);
  const steps=(...keys)=>({type:'list',ordered:true,items:paragraphs(...keys)});
  const effects=figure('effects','effectsCaption');
  const cancellation=figure('cancellation','cancelCaption');
  root.PlayroomPackPresentation={
    metadata:{name:msg('meta.name'),cover:{kind:'asset',id:'assets/cover.svg'},saveProgress:'timeline',sceneEvents:'revision',eventPresentation:'frame',
      presets:[{id:'classic',label:msg('preset.classic')}],
      rules:paragraphs('goal','setup','sequence','flip','choose','stableEffect','unstableEffect','neutralEffect','lightEffect',
        'darkEffect','bank','break','firstBreak','secondBreak','charge','exampleBank','empty','end'),
      rulebook:{intro:{"sections":[{"paragraphs":[{"key":"book.intro.flavor"}],"figures":[{"id":"table-overview","role":"diagram","caption":{"key":"book.intro.table"}}]}]},
        brief:{sections:[
          {title:title('goalTitle'),paragraphs:paragraphs('goal')},
          {title:title('turnTitle'),blocks:[steps('flip','choose')],figures:[effects]},
          {title:title('endTitle'),paragraphs:paragraphs('briefEnd'),figures:[cancellation]}
        ]},
        sections:[
          {title:title('sourceTitle'),paragraphs:paragraphs('goal','setup','sequence'),figures:[figure('source','sourceCaption')]},
          {title:title('turnTitle'),blocks:[steps('flip','choose')],figures:[effects]},
          {title:title('bankTitle'),paragraphs:paragraphs('bank'),figures:[figure('bank','bankCaption')]},
          {title:title('breakTitle'),paragraphs:paragraphs('break','firstBreak','secondBreak','empty'),figures:[figure('break','breakCaption')]},
          {title:title('chargeTitle'),paragraphs:paragraphs('charge','exampleBank'),layout:'row',figures:[cancellation,figure('score','scoreCaption')]},
          {title:title('endTitle'),paragraphs:paragraphs('end')}
        ]},
      eventDescriptions:Object.fromEntries(Object.entries({reveal:'draw',break:'mismatch',bank:'success',
        cancel:'discard',charge:'success',light:'success.yatzy',dark:'reverse',refill:'draw',tune:null}).map(([type,sound])=>[
        'rift.'+type,{message:msg('event.'+type),...(sound?{sound:{id:sound}}:{})}
      ]))},
    action:command=>msg(command.type==='bank'?'action.bank':'action.reveal'),
    scene(p){
      const d=p.data;
      const stageKind={
        bank:'result',break:'result','bank-recall':'recall','break-recall':'recall',empty:'recall',
        collect:'prepare',closing:'prepare',refill:'prepare',tune:'prepare','turn-intro':'intro'
      }[d.phase]??'play';
      const breakExplanation=d.breaks===0?'first-break':'reset-break';
      return {contractVersion:1,id:'energy-grid',family:'card-table',screenFamily:'cards',fieldSizing:'scroll',actionReserve:false,
        ...(d.phase==='break'?{explanations:[{id:breakExplanation,anchor:'unstable',text:msg('explain.'+breakExplanation)}]}:{}),
        turnStage:{id:d.phase,kind:stageKind,player:p.turn,...(d.phase==='tune'?{startSound:'turn'}:{})},
        energyGrid:{slots:d.slots.map((slot,index)=>({...slot,command:p.actions.find(c=>c.type==='reveal'&&c.index===index)||null})),
          stable:d.stable.map(kind=>({kind,count:d.counts[kind]})),unstable:d.unstable,stock:d.stock,discardTop:d.discardTop,
          phase:d.phase,stagedTurn:true,turnIntro:true,tuning:d.tuning,returnOrders:d.phase==='refill'||d.phase==='closing'&&d.breaks===1,light:d.counts.light,dark:d.counts.dark,pairs:d.pairs,total:d.phase.startsWith('break')?0:d.total,
          bank:p.actions.find(c=>c.type==='bank')||null,
          labels:{...Object.fromEntries(['air','water','fire','earth','light','dark'].map(kind=>[kind,text('element.'+kind)])),
            ...Object.fromEntries(['stable','unstable','stock','closed','empty','total','bank','break','noCharge','cancel','lightValue','discard','turn','success','breakResult','orderDeck','refill'].map(key=>[key,text('table.'+key)]))}},
        clock:{phase:d.phase,deadline:d.deadline,startedAt:d.startedAt,purpose:'animation',showTime:false,gameplay:false,label:text(d.phase.endsWith('-recall')?'table.recalling':d.phase==='break'?'table.break':'table.chargeReady'),player:p.turn},
        players:d.scores.map((value,player)=>({player,metrics:[{id:'points',kind:'points',value,label:msg('table.points'),resultUsage:true}]}))};
    }
  };
})(globalThis);
