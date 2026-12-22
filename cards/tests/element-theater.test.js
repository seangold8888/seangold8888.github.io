const {test}=require('node:test'),a=require('node:assert/strict'),T=require('../js/element-theater.js');
test('all five elements have a distinct identity; support stays quiet',()=>{for(const element of ['wood','fire','water','metal','earth']){a.equal(T.profile({element,outcome:'hit'}),element);a.equal(T.profile({element,outcome:'support'}),'');}a.equal(new Set(Object.values(T.PALETTES).map(p=>p[0])).size,6);a.equal(T.profile({outcome:'hit'}),'');a.equal(T.profile({outcome:'hit',ultimate:true}),'aether');});
test('miss, evade, support and self-only damage never create a target hit',()=>{for(const outcome of ['miss','evade','support'])a.equal(T.canImpact({outcome}),false);a.equal(T.canImpact({outcome:'hit',targetImpact:false}),false);a.equal(T.canImpact({outcome:'hit',targetImpact:true}),true);a.equal(T.canImpact({outcome:'blocked'}),true);});
test('canvas fill budget is bounded for iPad and phones',()=>{for(const [w,h] of [[390,844],[820,1180],[1180,820],[4096,4096]]){const s=T.resolution(w,h,3);a.ok(s.width*s.height<=T.MAX_PIXELS);a.ok(s.width>0&&s.height>0);}a.ok(T.TAIL>=400&&T.TAIL<=500);});
test('a frame stamped before the start (slow device) never throws',()=>{
 const g=globalThis,keep=[g.window,g.document,g.requestAnimationFrame,g.cancelAnimationFrame,g.performance];let cb=null;
 const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:/Gradient$/.test(String(k))?()=>({addColorStop(){}}):k==='arc'?(x,y,r)=>{if(r<0)throw new Error('negative radius '+r);}:()=>{},set:(o,k,v)=>{o[k]=v;return true;}});
 try{
  g.window={matchMedia:()=>({matches:false}),addEventListener(){},devicePixelRatio:1};
  g.document={hidden:false,addEventListener(){},createElement:()=>({setAttribute(){},getContext:()=>ctx})};
  g.requestAnimationFrame=f=>{cb=f;return 1;};g.cancelAnimationFrame=()=>{};
  const show=T.create({appendChild(){},classList:{add(){},remove(){},toggle(){}},getBoundingClientRect:()=>({width:800,height:600})});
  a.equal(show.start({element:'fire',outcome:'hit',impactAtMs:300,totalMs:900,attack:'a'},{startX:100,startY:300,endX:700,endY:300}),true);
  a.doesNotThrow(()=>cb(performance.now()-250));
 }finally{[g.window,g.document,g.requestAnimationFrame,g.cancelAnimationFrame]=keep;}
});
