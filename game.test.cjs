const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const rules=require('./combat.js'),movement=require('./movement.js');
function boot() {
  const elements=new Map(),created=[],calls={curves:0}; let frame,encounter=false;
  const ctx=new Proxy({quadraticCurveTo(){calls.curves++;}}, {get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>{target[key]=value;return true;}});
  function make(id='') {
    const el={hidden:['attributes-panel','helper-panel','skills-panel','battle-actions','turn-banner','combat-labels','battle-continue'].includes(id),checked:true,
      attributes:{},style:{},events:{},classList:{add(){},remove(){},toggle(){}},textContent:'',
      addEventListener(type,fn){this.events[type]=fn;},setAttribute(k,v){this.attributes[k]=v;},focus(){},append(...nodes){this.children=(this.children||[]).concat(nodes);},
      replaceChildren(...nodes){this.children=nodes;},getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:800})};
    created.push(el);return el;
  }
  function element(id){if(!elements.has(id))elements.set(id,make(id));return elements.get(id);}
  const sandbox={IsoMovement:movement,IsoCombat:{...rules,checkEncounter:()=>{const value=encounter;encounter=false;return value;},createEnemies:()=>rules.createEnemies(()=>0)},
    document:{getElementById:element,createElement:()=>make(),addEventListener(){}},
    window:{matchMedia:()=>({matches:false}),addEventListener(){},devicePixelRatio:1},navigator:{},
    ResizeObserver:class{observe(){}},requestAnimationFrame:fn=>{frame=fn;},console};
  vm.runInNewContext(fs.readFileSync('game.js','utf8'),sandbox);
  let time=0;function tick(seconds=.05){time+=seconds*1000;frame(time);}function advance(seconds){for(let i=0;i<seconds*60;i++)tick(1/60);}tick();
  return{element,tick,advance,calls,encounter:()=>{encounter=true;tick();},named:label=>created.find(el=>el.attributes['aria-label']===label)};
}
test('setas curvas têm uma execução por clique e terminam mesmo durante caminhada',()=>{
  const app=boot(),$=app.element;
  $('game').events.pointerdown({button:0,clientX:850,clientY:416});
  app.tick();assert.ok(app.calls.curves>0);
  app.advance(1);const ended=app.calls.curves;app.advance(1);assert.equal(app.calls.curves,ended);
  $('game').events.pointerdown({button:0,clientX:700,clientY:416});app.tick();assert.ok(app.calls.curves>ended);
});
test('edição por botões e formação ficam bloqueadas no combate',()=>{
  const app=boot(),$=app.element;
  app.named('Aumentar Força de Aventureiro').events.click(); assert.match($('derived-stats').textContent,/Dano físico: 18/);
  app.named('Diminuir Força de Aventureiro').events.click(); assert.match($('derived-stats').textContent,/Dano físico: 15/);
  $('helper-toggle').events.click();assert.equal($('helper-panel').hidden,false);
  $('helper-back').events.click();assert.match($('formation-hint').textContent,/Você protege/);
  app.encounter();assert.equal($('helper-front').disabled,true);
  assert.equal(app.named('Aumentar Força de Aventureiro').disabled,true);
  app.named('Aumentar Força de Aventureiro').events.click();assert.match($('derived-stats').textContent,/Dano físico: 15/);
});
test('escolhas de ambos precedem os ataques, animação bloqueia cliques, vitória volta ao mapa',()=>{
  const app=boot(),$=app.element;app.encounter();
  assert.equal($('hero-health').value,120);assert.equal($('helper-health').value,120);
  assert.equal($('enemy-back-target').disabled,true);assert.match($('turn-status').textContent,/Escolha: Aventureiro/);
  $('enemy-target').events.click();
  assert.match($('turn-status').textContent,/Escolha: Ajudante/);
  assert.equal($('battle-enemy-health').value,60);assert.equal($('hero-health').value,120);
  $('physical-attack').events.click();assert.equal($('basic-attack').disabled,true);
  assert.match($('turn-order').textContent,/Rodada 1/);
  $('skill-attack').events.click(); // Não deve consumir outra escolha durante a animação.
  app.advance(6);assert.equal($('battle-enemy-health').value,21);
  assert.equal($('hero-health').value,120);assert.equal($('helper-health').value,96);
  $('physical-attack').events.click();$('skill-attack').events.click();app.advance(6);
  assert.equal($('battle-enemy-health').value,0);assert.equal($('battle-enemy-back-health').value,20);
  assert.equal($('enemy-back-target').disabled,false);
  $('skill-attack').events.click();$('basic-attack').events.click();app.advance(4);
  assert.equal($('battle-continue').hidden,false);assert.equal($('turn-status').textContent,'Vitória!');
  $('battle-continue').events.click();assert.equal($('battle-actions').hidden,true);
  $('rest').events.click();app.tick();assert.equal($('hero-health').value,120);assert.equal($('helper-health').value,120);
});
test('aba de habilidades separa melhorias e gemas entre os dois personagens',()=>{
  const app=boot(),$=app.element;
  $('skills-toggle').events.click();assert.equal($('skills-panel').hidden,false);
  $('book-physical-upgrade').events.click();assert.match($('book-physical-level').textContent,/Nv. 2/);
  $('book-physical-gem').value='ruby';$('book-physical-gem').events.change();assert.match($('book-physical-stats').textContent,/42 dano/);
  $('skills-helper').events.click();assert.match($('book-physical-level').textContent,/Nv. 1/);assert.equal($('book-physical-gem').value,'none');
  $('book-skill-gem').value='sapphire';$('book-skill-gem').events.change();assert.match($('book-skill-stats').textContent,/12 mana/);
  app.encounter();assert.equal($('book-skill-gem').disabled,true);assert.equal($('book-physical-upgrade').disabled,true);
});
test('disparo manual seleciona sem agir, cancela e confirma no alvo para ambos',()=>{
  const app=boot(),$=app.element;
  $('quick-cast').checked=false;$('quick-cast').events.change();
  $('skills-helper').events.click();$('quick-cast').checked=false;$('quick-cast').events.change();
  app.encounter();
  $('enemy-target').events.click();assert.match($('turn-status').textContent,/Escolha: Aventureiro/);
  $('physical-attack').events.click();assert.match($('turn-status').textContent,/Escolha o alvo: Aventureiro/);
  assert.equal($('hero-mana').textContent,'60 / 60');assert.equal($('battle-enemy-health').value,60);
  $('cancel-target').events.click();assert.equal($('cancel-target').hidden,true);
  $('skill-attack').events.click();$('enemy-back-target').events.click(); // Protegido: não confirma a ação.
  assert.match($('turn-status').textContent,/Escolha o alvo: Aventureiro/);
  $('enemy-target').events.click();assert.match($('turn-status').textContent,/Escolha: Ajudante/);
  assert.equal($('cancel-target').hidden,true);
  $('physical-attack').events.click();assert.match($('turn-status').textContent,/Escolha o alvo: Ajudante/);
  $('enemy-target').events.click();assert.equal($('basic-attack').disabled,true);
  app.advance(6);assert.equal($('battle-enemy-health').value,12);assert.equal($('hero-mana').textContent,'50 / 60');
});

