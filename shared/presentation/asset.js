(function(root){
 'use strict';

 // These authoring objects consume an authorized projection. The engine owns
 // commands, screen geometry and effects; only the plain records cross the VM.
 class Element {
  constructor(namespace){this.namespace=namespace;}

  ref(id){return {namespace:this.namespace,id:String(id)};}

  place(id,zone,index){
   return {ref:this.ref(id),zone,...(index===undefined?{}:{index})};
  }

  // Keep each original slot index. A back has a position, not an identity.
  placeVisible(values,zone){
   return values.flatMap((value,index)=>value&&!value.hidden&&value.id!=null?[this.place(value.id,zone,index)]:[]);
  }

  activate(id,command){
   return {command,kind:'activate',target:{entity:this.ref(id)}};
  }

  moveBinding(id,command,target,activation){
   return {command,kind:'move',source:{entity:this.ref(id)},
    ...(activation?{activation,gestures:{drag:true,swipe:activation==='preference'}}:{}),target};
  }

  describe(value,options={}){return this.print(value,options);}

  print(value){return value;}
 }
 class Asset extends Element {}

 const closed=Object.freeze({hidden:true});
 class TwoSidedAsset extends Asset {
  back(){return closed;}

  describe(value,options={}){return value.hidden?this.back():super.describe(value,options);}

  revealFace(value,title,hiddenError,options){
   if(value.hidden)throw Error(hiddenError);
   return {kind:'card',card:this.describe(value,{...options,role:'reveal'}),
    ...(value.id===undefined?{}:{entity:this.ref(value.id)}),
    ...(title===undefined?{}:{title})};
  }
 }
 Object.defineProperties(Asset,{Element:{value:Element},TwoSided:{value:TwoSidedAsset}});
 if(typeof module==='object'&&module.exports)module.exports=Asset;
 root.PlayroomElement=Element;
 root.PlayroomAsset=Asset;
})(globalThis);
