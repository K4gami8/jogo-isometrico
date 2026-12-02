const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
function renderer(loaded = true) {
  const sandbox = { console, Image: class { set src(value) { this.source = value; if (loaded) this.onload(); } } };
  vm.runInNewContext(fs.readFileSync('assets/mc-test/manifest.js', 'utf8'), sandbox);
  vm.runInNewContext(fs.readFileSync('sprites.js', 'utf8'), sandbox);
  return { api: sandbox.MCSprites, data: sandbox.MCSpriteData };
}
test('atlases têm 8 direções, 8 ações e todos os recortes dentro do PNG', () => {
  const {data} = renderer();
  for (const name of ['male', 'female']) {
    const meta = data[name], png = fs.readFileSync('assets/mc-test/' + name + '.png');
    assert.equal(Object.keys(meta.animations).length, 64);
    const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
    for (let d=0;d<8;d++) for (let a=0;a<8;a++) {
      const sequence = meta.animations[d+'-'+a]; assert.ok(sequence.length > 0);
      for (const n of sequence) { const f = meta.frames[n]; assert.ok(f && f.x >= 0 && f.y >= 0 && f.x+f.w <= width && f.y+f.h <= height); }
    }
    assert.equal(meta.frames.length, 74);
  }
  assert.equal(data.male.anchor.join(','), '100,102'); assert.equal(data.female.anchor.join(','), '87,101');
});
test('direções de caminhada e combate correspondem às 8 direções originais', () => {
  const {api} = renderer();
  for (const [x,y,d] of [[0,1,0],[1,1,1],[1,0,2],[1,-1,3],[0,-1,4],[-1,-1,5],[-1,0,6],[-1,1,7]]) assert.equal(api.direction(x,y),d);
  assert.equal(api.direction(0,0,5),5);
});
test('renderização usa recorte e âncora do frame; falha de carregamento permite fallback', () => {
  const {api,data} = renderer(); let args;
  const ctx = {save(){},restore(){},drawImage(...values){args=values;}};
  assert.equal(api.draw(ctx,'male',{x:100,y:200},{state:3,facing:1,progress:1,scale:.8}),true);
  const sequence = data.male.animations['1-3'], frame = data.male.frames[sequence.at(-1)];
  assert.equal(args[1],frame.x);assert.equal(args[2],frame.y);
  assert.equal(args[5],100+frame.offsetX*.8);assert.equal(args[6],200+frame.offsetY*.8);
  assert.equal(renderer(false).api.draw(ctx,'male',{x:0,y:0}),false);
  assert.equal(api.draw(ctx,'unknown',{x:0,y:0}),false);
});

test('cogumelo usa idle ao deslocar, preservando ataques',()=>{
 const sandbox={console,Image:class{set src(v){this.onload();}}};vm.runInNewContext(fs.readFileSync('assets/mc-test/manifest.js','utf8'),sandbox);vm.runInNewContext(fs.readFileSync('assets/mc-world/sprites.js','utf8'),sandbox);vm.runInNewContext(fs.readFileSync('sprites.js','utf8'),sandbox);
 let args;const ctx={save(){},restore(){},drawImage(...v){args=v;}};
 sandbox.MCSprites.draw(ctx,'mushroom',{x:0,y:0},{state:0,time:.3});const idle=args.slice(1);
 for(const state of [1,2]){sandbox.MCSprites.draw(ctx,'mushroom',{x:0,y:0},{state,time:.3});assert.deepEqual(args.slice(1),idle);}
});

