(() => {
  "use strict";
  const { MAP_SIZE, createPlayer, screenToWorld, destination, moveTo } = IsoMovement;
  const rules = IsoCombat;
  const $ = id => document.getElementById(id);
  const canvas = $('game'), ctx = canvas.getContext('2d');
  const hero = rules.createHero(), encounters = rules.encounterTracker();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let player = createPlayer(), camera = { ...player }, target = null, marker = null;
  let width = 0, height = 0, tileWidth = 64, tileHeight = 32, previousTime = null;
  let battle = null, animation = null, queue = [], visualHp = { hero: hero.hp, enemy: 60 };
  let floats = [], clock = 0;
  const busy = () => Boolean(animation || queue.length);

  function showLog(messages) {
    $('battle-log').replaceChildren(...messages.map(message => {
      const li = document.createElement('li'); li.textContent = message; return li;
    }));
    $('battle-log').scrollTop = $('battle-log').scrollHeight;
  }
  function resources() {
    const values = rules.derived(hero.stats);
    const hp = battle ? visualHp.hero : hero.hp;
    $('hero-hp').textContent = hp + ' / ' + values.maxHp;
    $('hero-mana').textContent = hero.mana + ' / ' + values.maxMana;
    $('hero-health').max = values.maxHp; $('hero-health').value = hp;
    $('hero-mana-bar').max = values.maxMana; $('hero-mana-bar').value = hero.mana;
    $('derived-stats').textContent = 'Dano físico: ' + values.physical + ' · Dano mágico: ' + values.magic + ' · Velocidade: ' + values.speed;
  }
  function renderBattle() {
    if (!battle) return;
    const values = rules.derived(hero.stats), enemyValues = rules.derived(battle.enemy.stats);
    const active = battle.status === 'active', resolving = busy();
    $('turn-status').textContent = resolving ? 'Executando ações…' : active ? 'Rodada ' + battle.round + ' · Sua vez' : battle.status === 'victory' ? 'Vitória!' : 'Você foi derrotado';
    $('turn-order').textContent = 'Ordem: ' + (battle.heroFirst ? 'Aventureiro → Goblin' : 'Goblin → Aventureiro');
    $('battle-hero-health').max = values.maxHp; $('battle-hero-health').value = visualHp.hero;
    $('battle-enemy-health').max = enemyValues.maxHp; $('battle-enemy-health').value = visualHp.enemy;
    $('battle-hero-text').textContent = visualHp.hero + '/' + values.maxHp + ' PV · Vel. ' + values.speed;
    $('battle-enemy-text').textContent = visualHp.enemy + '/' + enemyValues.maxHp + ' PV · Vel. ' + enemyValues.speed;
    $('enemy-target').disabled = !active || resolving;
    $('basic-attack').disabled = !active || resolving;
    $('skill-attack').disabled = !active || resolving || hero.mana < rules.SKILL_COST;
    $('basic-damage').textContent = values.physical + ' físico';
    $('skill-description').textContent = 'Faísca arcana · ' + values.magic + ' de dano mágico.' + (hero.mana < rules.SKILL_COST ? ' Mana insuficiente.' : '');
    $('basic-attack').hidden = !active && !resolving;
    $('skill-attack').hidden = !active && !resolving;
    $('skill-description').hidden = !active && !resolving;
    $('battle-continue').hidden = active || resolving;
    $('battle-continue').textContent = battle.status === 'defeat' ? 'Retornar ao centro →' : 'Continuar explorando →';
    resources();
  }
  function startNextAnimation() {
    if (!queue.length) { animation = null; if (battle) showLog(battle.log); renderBattle(); return; }
    animation = { ...queue.shift(), elapsed: 0, applied: false };
    renderBattle();
  }
  function animateEvents() {
    queue.push(...battle.events.splice(0));
    startNextAnimation();
  }
  function startEncounter() {
    target = null; marker = null; floats = [];
    visualHp = { hero: hero.hp, enemy: 60 };
    battle = rules.startBattle(hero);
    $('game-shell').classList.add('is-battle');
    for (const id of ['turn-banner', 'combat-labels', 'battle-actions']) $(id).hidden = false;
    $('world-hint').hidden = true; $('log-footer').hidden = true;
    $('scene-name').textContent = 'Arena dos campos';
    $('zone-status').textContent = 'Encontro · Goblin';
    $('log-heading').textContent = 'COMBATE';
    $('rest').disabled = true;
    toggleAttributes(false, false);
    showLog(['Um goblin interceptou sua caminhada.']);
    animateEvents();
    $('basic-attack').focus();
  }
  function attack(action) {
    if (!battle || busy()) return;
    if (rules.act(battle, action)) animateEvents();
  }
  $('enemy-target').addEventListener('click', () => attack('basic'));
  $('basic-attack').addEventListener('click', () => attack('basic'));
  $('skill-attack').addEventListener('click', () => attack('skill'));
  $('battle-continue').addEventListener('click', () => {
    if (!battle || busy() || battle.status === 'active') return;
    const defeated = battle.status === 'defeat';
    if (defeated) { rules.recover(hero); player = createPlayer(); camera = { ...player }; }
    battle = null; animation = null; queue = []; floats = [];
    encounters.distance = 0; encounters.grace = 3;
    $('game-shell').classList.remove('is-battle');
    for (const id of ['turn-banner', 'combat-labels', 'battle-actions']) $(id).hidden = true;
    $('world-hint').hidden = false; $('log-footer').hidden = false;
    $('scene-name').textContent = 'Campos de Alpha'; $('log-heading').textContent = 'MUNDO';
    $('rest').disabled = false;
    showLog([defeated ? 'Você se recuperou no centro.' : 'Goblin derrotado. Continue explorando.', 'Vida e mana podem ser recuperadas com Descansar.']);
    resources(); canvas.focus();
  });
  function rest() {
    if (battle) return;
    target = null; marker = null; player = createPlayer(); camera = { ...player };
    rules.recover(hero); encounters.distance = 0; encounters.grace = 3;
    resources(); showLog(['Você retornou ao centro.', 'Vida e mana completamente recuperadas.']);
  }
  $('rest').addEventListener('click', rest);
  function toggleAttributes(open = $('attributes-panel').hidden, focus = true) {
    $('attributes-panel').hidden = !open;
    $('attributes-toggle').setAttribute('aria-expanded', String(open));
    if (open) target = null;
    if (focus) (open ? $('attributes-close') : $('attributes-toggle')).focus();
  }
  $('attributes-toggle').addEventListener('click', () => toggleAttributes());
  $('attributes-close').addEventListener('click', () => toggleAttributes(false));
  const descriptions = [
    ['Agilidade', 'agility', '1 ponto = 1 de velocidade'],
    ['Força', 'strength', '1 ponto = 3 de dano físico'],
    ['Vitalidade', 'vitality', '1 ponto = 10 de vida'],
    ['Inteligência', 'intelligence', '1 ponto = 3 de dano mágico'],
    ['Sabedoria', 'wisdom', '1 ponto = 10 de mana']
  ];
  descriptions.forEach(([label, key, hint]) => {
    const dt = document.createElement('dt'); dt.textContent = label + ' · ' + hero.stats[key];
    const dd = document.createElement('dd'); dd.textContent = hint;
    $('attributes-list').append(dt, dd);
  });
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $('game-shell').requestFullscreen();
    } catch { showLog(['A tela já ocupa a janela. A tela cheia não está disponível neste navegador.']); }
  });
  function resize() {
    const rect = canvas.getBoundingClientRect(); width = rect.width; height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tileWidth = Math.max(42, Math.min(80, width / 16)); tileHeight = tileWidth / 2;
  }
  function project(x, y) {
    return { x: width / 2 + ((x - camera.x) - (y - camera.y)) * tileWidth / 2,
      y: height / 2 + 16 + ((x - camera.x) + (y - camera.y)) * tileHeight / 2 };
  }
  function polygon(points, fill, stroke) {
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function rectangleActor(point, color, scale = 1, hit = false, dead = false) {
    ctx.save(); ctx.translate(point.x, point.y);
    ctx.fillStyle = '#08140d70'; ctx.beginPath(); ctx.ellipse(0, 2, 15 * scale, 6 * scale, 0, 0, Math.PI * 2); ctx.fill();
    if (dead) { ctx.rotate(-Math.PI / 2); ctx.globalAlpha = .35; }
    ctx.fillStyle = hit ? '#fff3ce' : color;
    ctx.fillRect(-10 * scale, -42 * scale, 20 * scale, 42 * scale);
    ctx.strokeStyle = hit ? '#ffffff' : '#e1d5a580'; ctx.lineWidth = 1;
    ctx.strokeRect(-10 * scale + .5, -42 * scale + .5, 20 * scale - 1, 42 * scale - 1);
    ctx.restore();
  }
  function drawMarker() {
    if (!marker) return;
    const age = clock - marker.time;
    if (age > 1.6 && !target) { marker = null; return; }
    const p = project(marker.x, marker.y);
    const pulse = reducedMotion ? .5 : (Math.sin(age * 11) + 1) / 2;
    const distance = .34 + pulse * .22;
    ctx.save();
    // Os dois eixos das setas usam a mesma projeção 2:1 do terreno.
    ctx.transform(tileWidth / 2, tileHeight / 2, -tileWidth / 2, tileHeight / 2, p.x, p.y);
    ctx.globalAlpha = age < 1.6 ? 1 : .75;
    ctx.shadowColor = '#7dff40'; ctx.shadowBlur = reducedMotion ? 0 : 9;
    ctx.fillStyle = '#91ff4a'; ctx.strokeStyle = '#d5ffac'; ctx.lineWidth = .018;
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(distance, 0); ctx.lineTo(distance + .32, -.18);
      ctx.lineTo(distance + .26, -.055); ctx.lineTo(distance + .55, -.055);
      ctx.lineTo(distance + .55, .055); ctx.lineTo(distance + .26, .055);
      ctx.lineTo(distance + .32, .18); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(0, 0, .13 + pulse * .07, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function drawWorld() {
    ctx.fillStyle = '#243b2e'; ctx.fillRect(0, 0, width, height);
    for (let x = 0; x < MAP_SIZE; x++) for (let y = 0; y < MAP_SIZE; y++) {
      const p = project(x, y);
      if (p.x < -tileWidth || p.x > width + tileWidth || p.y < -tileHeight || p.y > height + tileHeight) continue;
      const danger = rules.dangerous(x + .5, y + .5);
      polygon([p, project(x + 1, y), project(x + 1, y + 1), project(x, y + 1)],
        danger ? ((x + y) % 2 ? '#78433c' : '#81483f') : ((x + y) % 2 ? '#3c5237' : '#40583b'), danger ? '#a65e4c65' : '#72905e24');
    }
    polygon([project(0, 0), project(MAP_SIZE, 0), project(MAP_SIZE, MAP_SIZE), project(0, MAP_SIZE)], null, '#c6c78a');
    const camp = project(12, 12);
    ctx.strokeStyle = '#b5c89166'; ctx.beginPath(); ctx.ellipse(camp.x, camp.y, tileWidth * .55, tileHeight * .55, 0, 0, Math.PI * 2); ctx.stroke();
    drawMarker();
    const p = project(player.x, player.y);
    rectangleActor(p, '#e9c786', .95);
    ctx.textAlign = 'center'; ctx.font = '11px "Segoe UI"'; ctx.fillStyle = '#e4d4a2'; ctx.fillText('Aventureiro', p.x, p.y - 51);
    $('coordinates').textContent = 'X ' + player.x.toFixed(1) + ' / Y ' + player.y.toFixed(1);
    const danger = rules.dangerous(player.x, player.y);
    $('zone-status').textContent = danger ? 'Zona de risco · Goblins' : 'Área segura';
    $('zone-status').classList.toggle('in-danger', danger);
  }
  function arena() {
    const cx = width * .54, cy = height * .53, radius = Math.min(width * .41, height * .64);
    return { cx, cy, radius, enemy: { x: cx - radius * .57, y: cy - radius * .18 },
      hero: { x: cx + radius * .49, y: cy + radius * .19 } };
  }
  function drawArena() {
    const a = arena();
    ctx.fillStyle = '#344c35'; ctx.fillRect(0, 0, width, height);
    // O círculo do chão é projetado como uma elipse isométrica 2:1.
    ctx.save(); ctx.translate(a.cx, a.cy); ctx.scale(1, .5);
    ctx.fillStyle = '#306b5d'; ctx.beginPath(); ctx.arc(0, 0, a.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7f997059'; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = '#b4b78673'; ctx.lineWidth = 2;
    for (const r of [.91, .79, .31]) { ctx.beginPath(); ctx.arc(0, 0, a.radius * r, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 40; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 20); ctx.fillStyle = i % 2 ? '#c3c39377' : '#8dac8066';
      ctx.fillRect(a.radius * .82, -4, a.radius * .06, 8); ctx.restore();
    }
    ctx.strokeStyle = '#adc49b35'; ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(-a.radius * .65, i * a.radius * .17); ctx.lineTo(a.radius * .65, i * a.radius * .17); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i * a.radius * .17, -a.radius * .65); ctx.lineTo(i * a.radius * .17, a.radius * .65); ctx.stroke();
    }
    ctx.restore();
    let heroP = { ...a.hero }, enemyP = { ...a.enemy };
    const duration = reducedMotion ? .18 : .78;
    const progress = animation ? Math.min(1, animation.elapsed / duration) : 0;
    const impact = animation && progress > .45 && progress < .65;
    if (animation && animation.action === 'basic' && !reducedMotion) {
      const forward = progress < .5 ? Math.sin(progress * Math.PI) : Math.sin((1 - progress) * Math.PI);
      const actor = animation.actor === 'hero' ? heroP : enemyP;
      const other = animation.actor === 'hero' ? a.enemy : a.hero;
      actor.x += (other.x - actor.x) * forward * .73;
      actor.y += (other.y - actor.y) * forward * .73;
    }
    const heroHit = impact && animation.actor === 'enemy', enemyHit = impact && animation.actor === 'hero';
    if (animation && animation.action === 'skill') {
      const end = a.enemy, start = a.hero, t = Math.min(1, progress / .5);
      ctx.save(); ctx.strokeStyle = '#a7e6ff'; ctx.lineWidth = 3; ctx.shadowColor = '#64d2fa'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.moveTo(start.x, start.y - 28); ctx.lineTo(start.x + (end.x - start.x) * t, start.y - 28 + (end.y - start.y) * t); ctx.stroke();
      ctx.fillStyle = '#e5fbff'; ctx.beginPath(); ctx.arc(start.x + (end.x - start.x) * t, start.y - 28 + (end.y - start.y) * t, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (impact) {
      const p = animation.actor === 'hero' ? enemyP : heroP;
      ctx.strokeStyle = animation.action === 'skill' ? '#a4e7ff' : '#ffebbc'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 20, 30 * progress, 15 * progress, -.5, 0, Math.PI * 1.6); ctx.stroke();
    }
    const fighters = [{ p: enemyP, color: '#93ae68', who: 'enemy', hit: enemyHit }, { p: heroP, color: '#e9c786', who: 'hero', hit: heroHit }].sort((x, y) => x.p.y - y.p.y);
    for (const f of fighters) rectangleActor(f.p, f.color, width < 560 ? 1 : 1.25, f.hit, visualHp[f.who] <= 0);
    for (const [id, p] of [['enemy-target', a.enemy], ['battle-hero', a.hero]]) { $(id).style.left = p.x + 'px'; $(id).style.top = p.y + 'px'; }
    for (const f of floats) {
      const p = f.target === 'hero' ? a.hero : a.enemy;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.age / 1.1); ctx.font = 'bold 27px "Segoe UI"'; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = '#1c211a'; ctx.fillStyle = f.magic ? '#b4e6ff' : '#ffbc90';
      const y = p.y - 75 - f.age * 35;
      ctx.strokeText('-' + f.damage, p.x, y); ctx.fillText('-' + f.damage, p.x, y); ctx.restore();
    }
  }
  function updateAnimations(seconds) {
    floats.forEach(f => f.age += seconds); floats = floats.filter(f => f.age < 1.1);
    if (!animation) return;
    animation.elapsed += seconds;
    const duration = reducedMotion ? .18 : .78;
    if (!animation.applied && animation.elapsed >= duration * .47) {
      animation.applied = true;
      const victim = animation.actor === 'hero' ? 'enemy' : 'hero';
      visualHp[victim] = Math.max(0, visualHp[victim] - animation.damage);
      floats.push({ target: victim, damage: animation.damage, magic: animation.action === 'skill', age: 0 });
      showLog([animation.actor === 'hero' ? (animation.action === 'skill' ? 'Faísca arcana · ' : 'Ataque básico · ') + animation.damage + ' de dano.' : 'Goblin atacou · ' + animation.damage + ' de dano.']);
      renderBattle();
    }
    if (animation.elapsed >= duration) startNextAnimation();
  }
  function frame(time) {
    const seconds = previousTime === null ? 0 : Math.max(0, Math.min((time - previousTime) / 1000, .05));
    previousTime = time; clock += seconds;
    if (!battle) {
      const before = { ...player };
      if (moveTo(player, target, seconds)) target = null;
      camera = { ...player };
      if (rules.checkEncounter(encounters, before, player)) startEncounter();
    } else updateAnimations(seconds);
    ctx.clearRect(0, 0, width, height);
    if (battle) drawArena(); else drawWorld();
    requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || battle) return;
    if (!$('attributes-panel').hidden) toggleAttributes(false, false);
    canvas.focus();
    const bounds = canvas.getBoundingClientRect();
    const next = destination(screenToWorld(event.clientX - bounds.left, event.clientY - bounds.top, width, height, tileWidth, camera));
    if (next) { target = next; marker = { ...next, time: clock }; }
  });
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (battle) { if (key === '1') { event.preventDefault(); attack('basic'); } if (key === '2') { event.preventDefault(); attack('skill'); } return; }
    if (key === 'r') { event.preventDefault(); rest(); }
    if (key === 'escape') { target = null; marker = null; if (!$('attributes-panel').hidden) toggleAttributes(false); }
  });
  document.addEventListener('visibilitychange', () => { previousTime = null; });
  new ResizeObserver(resize).observe(canvas);
  resources(); resize(); requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return; refreshing = true; location.reload();
    });
    navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Modo offline indisponível:', error));
  }
})();
