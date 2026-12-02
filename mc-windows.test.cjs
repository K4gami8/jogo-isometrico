const test=require('node:test'),assert=require('node:assert/strict'),{layout}=require('./mc-windows.js');
test('pairs fit the viewport without overlap on desktop and narrow screens',()=>{
 for(const [w,h] of [[1050,893],[1280,720],[760,600],[390,844]]){
  const [a,b]=layout(w,h,2);for(const r of [a,b]){assert.ok(r.left>=0&&r.top>=0);assert.ok(r.left+r.width<=w);assert.ok(r.top+r.maxHeight<=h);}
  assert.ok(a.left+a.width<=b.left||b.left+b.width<=a.left||a.top+a.maxHeight<=b.top||b.top+b.maxHeight<=a.top);
 }
});
const {placeNew}=require('./mc-windows.js');
test('opening a second window preserves the old rectangle and uses free space',()=>{
 const old={left:596,top:80,width:442,height:650},copy={...old};const next=placeNew(1050,893,[old]);assert.deepEqual(old,copy);assert.ok(next.left+next.width<=old.left-12);assert.ok(next.width>=300);
 const centered={left:400,top:30,width:442,height:650};const second=placeNew(1050,893,[centered]);assert.equal(second.left,12);assert.equal(second.width,376);assert.ok(second.left+second.width<centered.left);
});
test('new window uses space below an existing narrow-screen window',()=>{
 const old={left:12,top:12,width:366,height:310};const next=placeNew(390,844,[old]);assert.ok(next.top>=334);assert.ok(next.maxHeight>100);
});
