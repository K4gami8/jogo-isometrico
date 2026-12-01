(() => {
  "use strict";
  const { MAP_SIZE, createPlayer, screenToWorld, destination, moveTo } = IsoMovement;
  const rules = IsoCombat;
  const canvas = document.getElementById("game");
  const context = canvas.getContext("2d");
  const coordinates = document.getElementById("coordinates");
  let player = createPlayer();
  let target = null;
  let width = 0, height = 0, tileWidth = 0, tileHeight = 0;
  let previousTime = null;
  const hero = rules.createHero();
  const encounters = rules.encounterTracker();
  let battle = null;
  const $ = id => document.getElementById(id);
  const dialog = $('battle-dialog');
  function updateResources() {
    const values = rules.derived(hero.stats);
    $('hero-hp').textContent = `Vida ${hero.hp} / ${values.maxHp}`;
    $('hero-mana').textContent = `Mana ${hero.mana} / ${values.maxMana}`;
    $('derived-stats').textContent = `Dano físico: ${values.physical} · Dano mágico: ${values.magic} · Velocidade: ${values.speed}`;
  }
  function renderBattle() {
    const values = rules.derived(hero.stats), enemyValues = rules.derived(battle.enemy.stats);
    const active = battle.status === 'active';
    $('turn-status').textContent = active ? `Rodada ${battle.round} · Sua vez · Ordem: ${battle.heroFirst ? 'você → goblin' : 'goblin → você'}` : battle.status === 'victory' ? 'Vitória! O caminho está livre.' : 'Derrota · Recupere-se no centro.';
    $('battle-hero').textContent = `Vida ${hero.hp}/${values.maxHp} · Mana ${hero.mana}/${values.maxMana} · Vel. ${values.speed}`;
    $('battle-enemy').textContent = `Vida ${battle.enemy.hp}/${enemyValues.maxHp} · Vel. ${enemyValues.speed} · Dano ${enemyValues.physical}`;
    $('battle-hero-health').max = values.maxHp;
    $('battle-hero-health').value = hero.hp;
    $('battle-enemy-health').max = enemyValues.maxHp;
    $('battle-enemy-health').value = battle.enemy.hp;
    $('enemy-target').disabled = !active;
    $('basic-attack').disabled = !active;
    $('skill-attack').disabled = !active || hero.mana < rules.SKILL_COST;
    $('basic-attack').textContent = `Ataque básico · ${values.physical} dano`;
    $('skill-description').textContent = `Faísca arcana: ${values.magic} de dano mágico por 10 de mana.${hero.mana < rules.SKILL_COST ? ' Mana insuficiente.' : ''}`;
    $('battle-log').replaceChildren(...battle.log.map(message => { const li = document.createElement('li'); li.textContent = message; return li; }));
    $('battle-continue').hidden = active;
    $('battle-continue').textContent = battle.status === 'defeat' ? 'Retornar ao centro e recuperar' : 'Continuar explorando';
    updateResources();
  }
  function startEncounter() {
    target = null;
    battle = rules.startBattle(hero);
    renderBattle();
    dialog.showModal();
    $('basic-attack').focus();
  }
  function attack(action) { if (battle && rules.act(battle, action)) renderBattle(); }
  $('enemy-target').addEventListener('click', () => attack('basic'));
  $('basic-attack').addEventListener('click', () => attack('basic'));
  $('skill-attack').addEventListener('click', () => attack('skill'));
  dialog.addEventListener('cancel', event => event.preventDefault());
  $('battle-continue').addEventListener('click', () => {
    if (!battle || battle.status === 'active') return;
    if (battle.status === 'defeat') { rules.recover(hero); player = createPlayer(); }
    battle = null; encounters.distance = 0; encounters.grace = 3;
    dialog.close(); updateResources(); canvas.focus();
  });
  function rest() {
    if (battle) return;
    target = null; player = createPlayer(); rules.recover(hero);
    encounters.distance = 0; encounters.grace = 3; updateResources();
  }
  $('rest').addEventListener('click', rest);
  function toggleAttributes(open = $('attributes-panel').hidden) {
    $('attributes-panel').hidden = !open;
    $('attributes-toggle').setAttribute('aria-expanded', String(open));
    if (open) { target = null; $('attributes-close').focus(); }
    else $('attributes-toggle').focus();
  }
  $('attributes-toggle').addEventListener('click', () => toggleAttributes());
  $('attributes-close').addEventListener('click', () => toggleAttributes(false));
  const descriptions = [ ['Agilidade', 'agility', '1 ponto = 1 de velocidade'], ['Força', 'strength', '1 ponto = 3 de dano físico'], ['Vitalidade', 'vitality', '1 ponto = 10 de vida'], ['Inteligência', 'intelligence', '1 ponto = 3 de dano mágico'], ['Sabedoria', 'wisdom', '1 ponto = 10 de mana'] ];
  descriptions.forEach(([label, key, hint]) => {
    const dt = document.createElement('dt'); dt.textContent = `${label} · ${hero.stats[key]}`;
    const dd = document.createElement('dd'); dd.textContent = hint;
    $('attributes-list').append(dt, dd);
  });
  updateResources();

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    tileWidth = Math.min((width - 40) / MAP_SIZE, (height - 110) * 2 / MAP_SIZE, 76);
    tileHeight = tileWidth / 2;
  }

  function project(x, y) {
    return { x: width / 2 + (x - y) * tileWidth / 2, y: height / 2 + 16 + (x + y - MAP_SIZE) * tileHeight / 2 };
  }

  function polygon(points, fill, stroke) {
    context.beginPath();
    points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath();
    if (fill) { context.fillStyle = fill; context.fill(); }
    if (stroke) { context.strokeStyle = stroke; context.stroke(); }
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    const a = project(0, 0), b = project(MAP_SIZE, 0), c = project(MAP_SIZE, MAP_SIZE), d = project(0, MAP_SIZE);
    const lower = p => ({ x: p.x, y: p.y + 10 });
    polygon([b, c, lower(c), lower(b)], "#263b31");
    polygon([d, c, lower(c), lower(d)], "#203129");
    for (let x = 0; x < MAP_SIZE; x++) {
      for (let y = 0; y < MAP_SIZE; y++) {
        const danger = rules.dangerous(x + .5, y + .5);
        polygon([project(x, y), project(x + 1, y), project(x + 1, y + 1), project(x, y + 1)], danger ? ((x + y) % 2 ? '#743e3e' : '#884848') : ((x + y) % 2 ? "#34493b" : "#384e3e"), danger ? '#b5645d' : "#425a48");
      }
    }
    context.lineWidth = 1.5;
    polygon([a, b, c, d], null, "#839b74");
    context.lineWidth = 1;

    const position = project(player.x, player.y);
    if (target) {
      const goal = project(target.x, target.y);
      context.strokeStyle = "#e9c78680";
      context.setLineDash([3, 5]);
      context.beginPath(); context.moveTo(position.x, position.y); context.lineTo(goal.x, goal.y); context.stroke();
      context.setLineDash([]);
      context.beginPath(); context.ellipse(goal.x, goal.y, tileWidth * .15, tileHeight * .15, 0, 0, Math.PI * 2);
      context.strokeStyle = "#f5d79f"; context.stroke();
    }
    const scale = Math.max(.65, Math.min(1.25, tileWidth / 56));
    const bodyWidth = 18 * scale, bodyHeight = 36 * scale;
    context.fillStyle = "#0d191967";
    context.beginPath();
    context.ellipse(position.x, position.y + 1, bodyWidth * .85, bodyWidth * .35, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#e9c786";
    context.fillRect(position.x - bodyWidth / 2, position.y - bodyHeight, bodyWidth, bodyHeight);
    context.strokeStyle = "#fff1c2";
    context.strokeRect(position.x - bodyWidth / 2 + .5, position.y - bodyHeight + .5, bodyWidth - 1, bodyHeight - 1);
    coordinates.textContent = `X ${player.x.toFixed(1)} / Y ${player.y.toFixed(1)}`;
    const danger = rules.dangerous(player.x, player.y);
    $('zone-status').textContent = danger ? 'Zona de risco · Goblins' : 'Área segura';
    $('zone-status').classList.toggle('in-danger', danger);
  }

  function frame(time) {
    const seconds = previousTime === null ? 0 : (time - previousTime) / 1000;
    previousTime = time;
    if (!battle) {
      const before = { ...player };
      if (moveTo(player, target, seconds)) target = null;
      if (rules.checkEncounter(encounters, before, player)) startEncounter();
    }
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (battle) return;
    if (key === "r" || key === "escape") event.preventDefault();
    if (key === "r") rest();
    if (key === "escape") { target = null; if (!$('attributes-panel').hidden) toggleAttributes(false); }
  });
  document.addEventListener("visibilitychange", () => { previousTime = null; });
  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    if (battle) return;
    if (!$('attributes-panel').hidden) toggleAttributes(false);
    canvas.focus();
    const bounds = canvas.getBoundingClientRect();
    const nextTarget = destination(screenToWorld(event.clientX - bounds.left, event.clientY - bounds.top, width, height, tileWidth));
    if (nextTarget) target = nextTarget;
  });
  new ResizeObserver(resize).observe(canvas);
  resize();
  requestAnimationFrame(frame);
  if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      if (navigator.serviceWorker.controller) location.reload();
    });
    navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Modo offline indisponível:", error));
  }
})();
