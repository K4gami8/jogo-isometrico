const test=require('node:test'),assert=require('node:assert/strict'),{layout}=require('./mc-windows.js');
test('pairs fit the viewport without overlap on desktop and narrow screens',()=>{
 for(const [w,h] of [[1050,893],[1280,720],[760,600],[390,844]]){
  const [a,b]=layout(w,h,2);for(const r of [a,b]){assert.ok(r.left>=0&&r.top>=0);assert.ok(r.left+r.width<=w);assert.ok(r.top+r.maxHeight<=h);}
  assert.ok(a.left+a.width<=b.left||b.left+b.width<=a.left||a.top+a.maxHeight<=b.top||b.top+b.maxHeight<=a.top);
 }
});
