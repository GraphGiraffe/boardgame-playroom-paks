(function(root){
  'use strict';

  // The authority supplies time. A stage keeps its full visible interval
  // even if the preceding transition was processed after its deadline.
  function enter(state,phase,now,duration=0){
    return Object.assign(state,{phase,startedAt:duration?now:0,deadline:duration?now+duration:0});
  }

  function due(state,now){
    return state.deadline>0&&now>=state.deadline;
  }

  // Simple transitions are declared together. Callers handle changes to
  // game state and emit public cues when the entered stage needs them.
  function follow(state,now,transitions){
    const transition=transitions[state.phase];
    if(!transition||!due(state,now))return false;
    const {phase,duration}=transition;
    enter(state,phase,now,typeof duration==='function'?duration(state):duration);
    return true;
  }

  root.PlayroomTurnStages=Object.freeze({enter,due,follow});
})(globalThis);
