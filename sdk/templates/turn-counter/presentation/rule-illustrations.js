// The handbook uses the same action label as the playable board.
globalThis.PlayroomPackRuleIllustrations={
 create(){
  return ()=>globalThis.PlayroomShared.rulebookArt().button(SDK.text('actions.increment'));
 }
};
