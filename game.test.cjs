const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const rules = require('./combat.js');
const movement = require('./movement.js');

function boot() {
  const elements = new Map(); let frame, encounter = false;
  const ctx = new Proxy({}, {get: (target, key) => target[key] ?? (() => {}), set: (target, key, value) => { target[key] = value; return true; }});
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      hidden: ['attributes-panel', 'battle-actions', 'turn-banner', 'combat-labels', 'battle-continue'].includes(id),
      style: {}, events: {}, classList: { add() {}, remove() {}, toggle() {} }, textContent: '',
      addEventListener(type, fn) { this.events[type] = fn; }, setAttribute() {}, focus() {}, append() {},
      replaceChildren(...children) { this.children = children; },
      getContext: () => ctx, getBoundingClientRect: () => ({left: 0, top: 0, width: 1000, height: 800})
    });
    return elements.get(id);
  }
  const sandbox = {
    IsoMovement: movement, IsoCombat: { ...rules, checkEncounter: () => { const result = encounter; encounter = false; return result; }, startBattle: hero => rules.startBattle(hero, rules.createGoblin(() => 0)) },
    document: { getElementById: element, createElement: () => ({textContent: ''}), addEventListener() {} },
    window: { matchMedia: () => ({matches: false}), addEventListener() {}, devicePixelRatio: 1 }, navigator: {},
    ResizeObserver: class { observe() {} }, requestAnimationFrame: fn => { frame = fn; }, console
  };
  vm.runInNewContext(fs.readFileSync('game.js', 'utf8'), sandbox);
  let time = 0;
  function tick(seconds = .05) { time += seconds * 1000; frame(time); }
  function advance(seconds) { for (let i = 0; i < seconds * 60; i++) tick(1/60); }
  tick();
  return { element, tick, advance, encounter: () => { encounter = true; tick(); } };
}
test('projeção inversa acompanha a câmera sem deslocar o destino', () => {
  const p = movement.screenToWorld(600, 416, 1000, 800, 62.5, {x: 8, y: 9});
  assert.deepEqual(p, {x: 9.6, y: 7.4});
});
test('caminhada com câmera, painel, animações, bloqueio de ações e fim do combate', () => {
  const app = boot(), $ = app.element;
  $('game').events.pointerdown({button: 0, clientX: 600, clientY: 416});
  app.advance(2);
  assert.equal($('coordinates').textContent, 'X 13.6 / Y 10.4');
  $('attributes-toggle').events.click(); assert.equal($('attributes-panel').hidden, false);
  $('attributes-close').events.click(); assert.equal($('attributes-panel').hidden, true);
  app.encounter();
  assert.equal($('battle-actions').hidden, false);
  assert.equal($('rest').disabled, true);
  $('enemy-target').events.click();
  assert.equal($('basic-attack').disabled, true);
  $('skill-attack').events.click(); // Cliques durante animação não podem gastar mais mana.
  assert.equal($('hero-mana').textContent, '60 / 60');
  app.advance(2);
  assert.equal($('battle-enemy-health').value, 45);
  assert.equal($('hero-health').value, 108);
  assert.equal($('basic-attack').disabled, false);
  $('skill-attack').events.click(); app.advance(2);
  assert.equal($('battle-enemy-health').value, 21);
  assert.equal($('hero-mana').textContent, '50 / 60');
  $('skill-attack').events.click(); app.advance(2);
  assert.equal($('battle-enemy-health').value, 0);
  assert.equal($('battle-continue').hidden, false);
  assert.equal($('turn-status').textContent, 'Vitória!');
  $('battle-continue').events.click();
  assert.equal($('battle-actions').hidden, true);
  assert.equal($('rest').disabled, false);
  $('rest').events.click(); app.tick();
  assert.equal($('hero-health').value, 120);
  assert.equal($('hero-mana').textContent, '60 / 60');
  assert.equal($('coordinates').textContent, 'X 12.0 / Y 12.0');
});
