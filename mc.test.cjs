const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const nav=require('./mc-world.js'),session=require('./mc-session.js'),rules=require('./combat.js');
require('./assets/mc-world/scenes.js');
test('original collision masks and complete paths reject buildings and diagonal corners',()=>{
  const village=MCScenes[0];
  assert.equal(nav.open(village.collision,5,5),false);
  for(const scene of MCScenes){
    const start=nav.nearest(scene.collision,scene.spawn), end=nav.nearest(scene.collision,scene.safe?{x:275,y:1052}:{x:1780,y:900});
    const point=p=>({x:(p.x+.5)*20,y:(p.y+.5)*20});const path=nav.findPath(scene.collision,point(start),point(end));assert.ok(path.length>0);
    let prev=start;for(const p of path){const c={x:Math.floor(p.x/20),y:Math.floor(p.y/20)};assert.ok(nav.open(scene.collision,c.x,c.y));if(c.x!==prev.x&&c.y!==prev.y){assert.ok(nav.open(scene.collision,c.x,prev.y));assert.ok(nav.open(scene.collision,prev.x,c.y));}prev=c;}
  }
  assert.deepEqual(nav.findPath({cell:20,cols:2,rows:2,grid:['10','01']},{x:10,y:10},{x:30,y:30}),[]);
});
test('quest, rewards, leveling, inventory and save survive reload without repeated rewards',()=>{
  let data=null;const storage={getItem:()=>data,setItem:(_,v)=>data=v};const h=rules.createHero(),p=rules.createHelper(h),s=session.create(storage,rules,h,p);
  s.quest();s.victory();s.victory();assert.equal(s.state.quest,'ready');assert.equal(s.state.level,2);s.quest();const money=s.state.gold;s.quest();assert.equal(s.state.gold,money);
  h.hp=20;s.potion();assert.equal(h.hp,80);const count=s.state.potions;s.buy();assert.equal(s.state.potions,count+1);
  s.save({scene:'outskirts'});const h2=rules.createHero(),p2=rules.createHelper(h2),loaded=session.create(storage,rules,h2,p2);
  assert.equal(loaded.state.quest,'done');assert.equal(loaded.state.gold,s.state.gold);assert.equal(h2.hp,80);assert.equal(loaded.raw.scene,'outskirts');
});
test('invalid saves and unavailable storage do not break a new session',()=>{
  const h=rules.createHero(),p=rules.createHelper(h);const s=session.create({getItem:()=>'{broken',setItem(){throw Error();}},rules,h,p);assert.equal(s.state.level,1);assert.equal(s.save({}),false);
  session.restoreUnit(h,{stats:{strength:-9,vitality:999},skillbook:{basic:{level:999,gem:'wrong'}}},rules);assert.equal(h.stats.strength,5);assert.equal(h.skillbook.basic.level,1);
});
function boot(options={}){
  const elements=new Map(),ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});let frame,data=options.saved ? JSON.stringify(options.saved) : null;
  function element(id){if(options.omitDerived&&id==='derived-stats')return null;if(!elements.has(id))elements.set(id,{hidden:!['game','game-shell'].includes(id),checked:true,value:'',style:{},events:{},classList:{add(){},remove(){},toggle(){}},addEventListener(k,v){this.events[k]=v;},setAttribute(){},focus(){},append(){},replaceChildren(){},getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:1280,height:800})});return elements.get(id);}
  const math=Object.create(Math);math.random=()=>0;
  const sandbox={MCServerConfig:options.config?{state:options.config}:undefined,Math:math,MCInventory:require('./mc-inventory.js'),IsoCombat:rules,IsoMovement:require('./movement.js'),MCWorld:nav,MCScenes,MCSession:session,MCSprites:{draw:options.draw || (()=>true),direction:()=>0},
    localStorage:{getItem:()=>data,setItem:(_,v)=>data=v},document:{getElementById:element,createElement:()=>element(Symbol()),addEventListener(){}},window:{matchMedia:()=>({matches:false}),addEventListener(){},devicePixelRatio:1},navigator:{},ResizeObserver:class{observe(){}},requestAnimationFrame:f=>frame=f,console};
  vm.runInNewContext(fs.readFileSync('mc-game.js','utf8'),sandbox);let time=0;return{api:sandbox.MCClient,$:element,tick:(n=1)=>{for(let i=0;i<n;i++){time+=50;frame(time);}},saved:()=>JSON.parse(data)};
}
test('modern client walks to original NPC, accepts a quest, plans both actions before fighting and saves rewards',()=>{
  const a=boot(),$=a.$;a.tick();$('talk-guide').events.click();a.tick(120);assert.equal($('guide-dialog').hidden,false);
  $('quest-action').events.click();assert.equal(a.saved().progress.quest,'active');$('travel').events.click();a.tick(2);assert.match($('scene-name').textContent,/Arredores/);
  $('game').events.pointerdown({button:0,clientX:330,clientY:400});a.tick(120);
  assert.match($('turn-status').textContent,/Escolha: Aventureiro/);assert.equal($('hero-health').value,120);
  $('physical-attack').events.click();assert.match($('turn-status').textContent,/Ajudante/);assert.equal($('battle-enemy-health').value,60);
  for(let i=0;i<1600 && $('battle-continue').hidden;i++){if(!$('skill-attack').disabled)$('skill-attack').events.click();a.tick();}
  assert.equal($('battle-continue').hidden,false);a.tick(16);assert.equal($('battle-continue').hidden,false);a.tick(8);assert.equal($('battle-actions').hidden,true);assert.equal(a.saved().progress.gold,50);assert.equal(a.saved().progress.kills,2);$('battle-continue').events.click();assert.equal(a.saved().progress.gold,50);
});
test('direct NPC target walks from far away, reopens nearby without a path and hides in combat',()=>{
  const a=boot(),$=a.$;a.tick();assert.equal($('guide-target').hidden,false);
  $('guide-target').events.click();a.tick(120);assert.equal($('guide-dialog').hidden,false);
  $('guide-close').events.click();$('guide-target').events.click();assert.equal($('guide-dialog').hidden,false);
  // The name/head region is interactive too, not just a circle around the feet.
  $('guide-close').events.click();$('game').events.pointerdown({button:0,clientX:243,clientY:321});assert.equal($('guide-dialog').hidden,false);
  $('travel').events.click();assert.equal($('guide-target').hidden,true);
  a.tick(2);$('game').events.pointerdown({button:0,clientX:330,clientY:400});a.tick(120);assert.equal($('guide-target').hidden,true);
});

test('duas janelas ficam abertas e fechar uma preserva a outra e o visual salvo',()=>{
  const a=boot(),$=a.$;a.tick();
  $('quests-toggle').events.click();assert.equal($('quests-panel').hidden,false);
  $('inventory-toggle').events.click();assert.equal($('quests-panel').hidden,false);assert.equal($('inventory-panel').hidden,false);
  $('helper-toggle').events.click();assert.equal($('quests-panel').hidden,true);assert.equal($('inventory-panel').hidden,false);assert.equal($('helper-panel').hidden,false);
  $('inventory-close').events.click();assert.equal($('inventory-panel').hidden,true);assert.equal($('helper-panel').hidden,false);
  $('helper-visual').value='mushroom';$('helper-visual').events.change();a.tick(50);assert.equal(a.saved().visuals.helper,'mushroom');
});
test('portal funciona nos dois sentidos mesmo sem o resumo de atributos da interface antiga',()=>{
  const app=boot({omitDerived:true}),$=app.$;app.tick(2);
  $('portal-target').events.click();app.tick(180);assert.match($('scene-name').textContent,/Arredores/);assert.equal($('hero-health').value,120);
  $('portal-target').events.click();app.tick(40);assert.match($('scene-name').textContent,/Vila/);assert.equal($('hero-health').value,120);
});
test('configurable result delay and manual battle exit both preserve rewards',()=>{
 for(const config of [{autoEndCombat:false,endDelay:1},{autoEndCombat:true,endDelay:3}]){
  const a=boot({config:{...config,animationDuration:.2}}),$=a.$;a.tick();$('travel').events.click();a.tick(2);$('game').events.pointerdown({button:0,clientX:330,clientY:400});a.tick(120);
  for(let i=0;i<1600&&$('battle-continue').hidden;i++){if(!$('skill-attack').disabled)$('skill-attack').events.click();a.tick();}
  assert.equal($('battle-continue').hidden,false);a.tick(40);assert.equal($('battle-continue').hidden,false);
  if(config.autoEndCombat){a.tick(25);assert.equal($('battle-actions').hidden,true);}else{a.tick(150);assert.equal($('battle-continue').hidden,false);$('battle-continue').events.click();}
  assert.equal(a.saved().progress.gold,50);$('battle-continue').events.click();assert.equal(a.saved().progress.gold,50);
 }
});
test('one to ten enemies render and basic click works with quick cast disabled',()=>{
 for(const count of [1,10]){const a=boot({config:{enemyCount:count}}),$=a.$;a.tick();$('quick-cast').checked=false;$('quick-cast').events.change();$('travel').events.click();a.tick(2);$('game').events.pointerdown({button:0,clientX:330,clientY:400});a.tick(120);
  assert.equal($('enemy-target').hidden,false);assert.equal($('enemy-back-target').hidden,count===1);assert.equal($('enemy-9-target').hidden,count!==10);
  if(count===10){assert.equal($('enemy-back-target').disabled,false);assert.equal($('enemy-5-target').disabled,true);}
  $('enemy-target').events.click();assert.match($('turn-status').textContent,/Ajudante/);assert.equal($('battle-enemy-health').value,60);
 }
});

test('ranged magic stays anchored while a physical attack still approaches the target',()=>{
 for(const action of ['skill-attack','physical-attack']){const a=boot(),$=a.$;a.tick();$('travel').events.click();a.tick(2);$('game').events.pointerdown({button:0,clientX:330,clientY:400});a.tick(120);const before=[$('battle-hero').style.left,$('battle-hero').style.top];$(action).events.click();$('basic-attack').events.click();a.tick(8);const during=[$('battle-hero').style.left,$('battle-hero').style.top];if(action==='skill-attack')assert.deepEqual(during,before);else assert.notDeepEqual(during,before);}
});
test('five enemies form an ascending isometric diagonal and the parallel back file stays behind',()=>{
 const a=boot({config:{enemyCount:10}}),$=a.$;a.tick();$('travel').events.click();a.tick(2);$('game').events.pointerdown({button:0,clientX:330,clientY:400});a.tick(120);const front={x:parseFloat($('enemy-target').style.left),y:parseFloat($('enemy-target').style.top)},next={x:parseFloat($('enemy-back-target').style.left),y:parseFloat($('enemy-back-target').style.top)},back={x:parseFloat($('enemy-5-target').style.left),y:parseFloat($('enemy-5-target').style.top)};assert.ok(next.x>front.x&&next.y<front.y);assert.ok(back.x<front.x&&back.y<front.y);assert.equal($('enemy-5-target').disabled,true);
});

test('flee leaves combat without rewards and is blocked during attack resolution',()=>{
 const a=boot({config:{autoEndCombat:false}}),$=a.$;a.tick();$('travel').events.click();a.tick(2);$('game').events.pointerdown({button:0,clientX:330,clientY:400});a.tick(120);
 const money=a.api.progress.gold,hp=a.api.hero.hp,mana=a.api.hero.mana;
 $('battle-flee').events.click();assert.equal($('battle-actions').hidden,true);assert.equal(a.api.progress.gold,money);assert.equal(a.api.progress.xp,0);assert.equal(a.api.hero.hp,hp);assert.equal(a.api.hero.mana,mana);$('battle-continue').events.click();assert.equal(a.api.progress.gold,money);
 $('game').events.pointerdown({button:0,clientX:330,clientY:400});a.tick(120);$('physical-attack').events.click();$('physical-attack').events.click();assert.equal($('battle-flee').disabled,true);$('battle-flee').events.click();assert.equal($('battle-actions').hidden,false);
});
test('duplicate socket rejection keeps the bag and skill unchanged, while different gems combine',()=>{
 const a=boot(),owner=a.api.hero;assert.equal(a.api.bag.add('ruby',3),true);assert.equal(a.api.bag.add('sapphire'),true);
 assert.equal(a.api.socketGem('physical',0,'ruby','hero'),true);const before=JSON.stringify(a.api.bag.snapshot());assert.equal(a.api.socketGem('physical',1,'ruby','hero'),false);assert.equal(JSON.stringify(a.api.bag.snapshot()),before);assert.equal(owner.skillbook.physical.gem2,'none');
 assert.equal(a.api.socketGem('physical',1,'sapphire','hero'),true);assert.equal(rules.skills(owner)[1].damage,36);assert.equal(rules.skills(owner)[1].splash,true);
});

test('walking keeps both windows open and equipment survives reload without affecting stats',()=>{
 const a=boot(),$=a.$;a.tick();$('attributes-toggle').events.click();$('inventory-toggle').events.click();$('game').events.pointerdown({button:0,clientX:650,clientY:450});a.tick(60);assert.equal($('attributes-panel').hidden,false);assert.equal($('inventory-panel').hidden,false);
 a.api.bag.grantStarter();const item=a.api.bag.items.find(i=>i.type==='starter_sword'),before=JSON.stringify(a.api.hero.stats);assert.equal(a.api.equipInventoryItem(item.id,'Arma 1'),true);assert.equal(a.saved().inventory.equipped['Arma 1'],'starter_sword');assert.equal(JSON.stringify(a.api.hero.stats),before);assert.equal(a.api.unequipItem('Arma 1'),true);assert.equal(a.api.bag.count('starter_sword'),1);
});

for (const visual of ['atirador-arcano', 'atiradora-arcana']) {
  test(visual + ' persists and uses its walking and magic sprites after reload', () => {
    const original = boot();
    original.$('hero-visual').value = visual;
    original.$('hero-visual').events.change();
    assert.equal(original.saved().visuals.hero, visual);
    const helperVisual = visual === 'atirador-arcano' ? 'atiradora-arcana' : 'atirador-arcano';
    original.$('helper-visual').value = helperVisual;
    original.$('helper-visual').events.change();
    assert.equal(original.saved().visuals.helper, helperVisual);

    const states = new Set();
    const app = boot({
      saved: original.saved(),
      draw(_ctx, model, _point, options) {
        if (model === visual) states.add(options.state);
        return true;
      }
    });
    const $ = app.$;
    assert.equal($('hero-visual').value, visual);
    assert.equal($('helper-visual').value, helperVisual);
    app.tick();
    assert.ok(states.has(0), 'idle uses the selected model');
    $('travel').events.click();
    app.tick(2);
    $('game').events.pointerdown({button:0,clientX:330,clientY:400});
    app.tick(120);
    assert.ok(states.has(2), 'walking uses the selected model');
    $('skill-attack').events.click();
    $('basic-attack').events.click();
    app.tick(100);
    assert.ok(states.has(7), 'casting uses the selected model');
  });
}
