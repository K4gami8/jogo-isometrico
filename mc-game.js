(() => {
  "use strict";
  const { MAP_SIZE, createPlayer, screenToWorld, destination, moveTo } = IsoMovement;
  const rules = IsoCombat;
  const testConfig=()=>({autoEndCombat:true,endDelay:1,encountersEnabled:true,encounterChance:22,encounterDistance:100,animationDuration:1.2,enemyCount:2,...globalThis.MCServerConfig?.state});
  const $ = id => document.getElementById(id);
  const canvas = $('game'), ctx = canvas.getContext('2d');
  const hero = rules.createHero(), helper = rules.createHelper(hero), encounters = rules.encounterTracker();
  const world = MCWorld.create(MCScenes);
  const session = MCSession.create(localStorage, rules, hero, helper);
  const bag = globalThis.MCInventory?.create(session.raw?.inventory,session.state.potions);
  if (session.raw?.scene) world.switchScene(session.raw.scene);
  const characterVisuals = { hero: 'male', helper: 'female', enemy: 'mushroom', 'enemy-back': 'mushroom' };
  const visualChoices = {
    hero: ['male', 'female', 'atirador-arcano', 'atiradora-arcana', 'rectangle'],
    helper: ['male', 'female', 'mushroom', 'atirador-arcano', 'atiradora-arcana', 'rectangle']
  };
  let walking = false, walkFacing = 0, hoveredEnemy = null;
  const helperConfig = { enabled: true, formation: 'front' }, statControls = [];
  const actorLabels = { hero: ['battle-hero', 'battle-hero-health', 'battle-hero-text'], helper: ['battle-helper', 'battle-helper-health', 'battle-helper-text'], enemy: ['enemy-target', 'battle-enemy-health', 'battle-enemy-text'], 'enemy-back': ['enemy-back-target', 'battle-enemy-back-health', 'battle-enemy-back-text'] };
  for(let i=2;i<10;i++){
    const id='enemy-'+i,target=id+'-target',bar='battle-'+id+'-health',text='battle-'+id+'-text';actorLabels[id]=[target,bar,text];
    const b=document.createElement('button'),name=document.createElement('span'),hp=document.createElement('progress'),info=document.createElement('small');b.id=target;b.className='actor-label enemy-label';b.setAttribute('aria-label','Atacar cogumelo '+(i+1)+' com ataque básico');name.textContent='Cogumelo '+(i+1);hp.id=bar;info.id=text;const hint=document.createElement('em');hint.id=target+'-hint';hint.textContent='Clique para atacar';b.append(name,hp,info,hint);$('combat-labels').append(b);
  }
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let player = world.spawn(), camera = { ...player }, target = null, marker = null;
  if (session.raw?.position && Number.isFinite(session.raw.position.x) && Number.isFinite(session.raw.position.y)) {
    const c = MCWorld.nearest(world.scene.collision, session.raw.position, 4);
    if (c) player = { x: (c.x+.5)*20, y: (c.y+.5)*20 };
  }
  for (const [id, choices] of Object.entries(visualChoices)) {
    const savedVisual = session.raw?.visuals?.[id];
    if (choices.includes(savedVisual)) characterVisuals[id] = savedVisual;
  }
  if (session.raw?.formation === 'back') helperConfig.formation = 'back';
  if (typeof session.raw?.helperEnabled === 'boolean') helperConfig.enabled = session.raw.helperEnabled;
  let encounterDistance = 0, saveAge = 0, pendingInteraction = null;
  let width = 0, height = 0, tileWidth = 64, tileHeight = 32, previousTime = null;
  let battleExitAge=0;
  let battle = null, animation = null, queue = [], visualHp = { hero: hero.hp, enemy: 60 };
  let floats = [], clock = 0, executingRound = null;
  let skillsOwner = hero, pendingSkill = null;
  const busy = () => Boolean(animation || queue.length);
  function attackDuration(){if(reducedMotion)return .2;const actor=animation&&battle?.units.find(u=>u.id===animation.actor);const speed=animation?.magic&&actor&&globalThis.MCServerConfig?.state.advancedCombat?rules.subattributes(actor.stats).castSpeed:0;return testConfig().animationDuration/(1+speed/100);}
  function save() {
    if (battle) return;
    session.save({scene:world.scene.id,position:{...player},visuals:characterVisuals,formation:helperConfig.formation,helperEnabled:helperConfig.enabled,inventory:bag?.snapshot()});
    $('save-status').textContent = session.status;
  }
  function updateCampaign() {
    const p=session.state;
    $('campaign-level').textContent=String(p.level).padStart(2,'0');
    $('campaign-wallet').textContent=p.gold+' moedas · '+p.xp+'/'+p.level*60+' EXP';
    $('quest-summary').textContent=({available:'Converse com o Guia para começar.',active:'Cogumelos: '+p.kills+'/3 · Explore os arredores.',ready:'Volte ao Guia para receber sua recompensa.',done:'Missão concluída. Continue explorando.'})[p.quest];
    $('journal-status').textContent=$('quest-summary').textContent;
    $('inventory-summary').textContent=p.potions+' poções · '+p.gold+' moedas';
    $('quest-action').textContent=p.quest==='ready'?'Receber recompensa':p.quest==='available'?'Aceitar missão':'Ver missão';
    $('travel').textContent=world.scene.safe?'Explorar arredores':'Voltar à vila';
    for(const id of ['travel','talk-guide','drink-potion','buy-potion','quest-action','heal-party'])$(id).disabled=Boolean(battle);
    $('explore-legend').textContent=world.scene.safe?'Área segura · NPC e suprimentos':'Área de encontros · Cogumelos';
    $('scene-name').textContent=battle?'Arena de Xuất Vân':world.scene.name;
    $('guide-target').hidden=Boolean(battle)||!world.scene.safe;
    $('portal-target').hidden=Boolean(battle);
    save();
  }

  function showLog(messages) {
    $('battle-log').replaceChildren(...messages.map(message => {
      const li = document.createElement('li'); li.textContent = message.replace(/goblins/gi,'cogumelos'); return li;
    }));
    $('battle-log').scrollTop = $('battle-log').scrollHeight;
  }
  function resources() {
    bag?.syncHealth(session.state.potions);
    const values = rules.derived(hero.stats), helperValues = rules.derived(helper.stats);
    const hp = battle ? visualHp.hero : hero.hp;
    $('hero-hp').textContent = hp + ' / ' + values.maxHp;
    $('hero-mana').textContent = hero.mana + ' / ' + values.maxMana;
    $('hero-health').max = values.maxHp; $('hero-health').value = hp;
    $('hero-mana-bar').max = values.maxMana; $('hero-mana-bar').value = hero.mana;
    const legacyDerived = $('derived-stats');
    if(legacyDerived) legacyDerived.textContent = 'Dano físico: ' + values.physical + ' · Dano mágico: ' + values.magic + ' · Velocidade: ' + values.speed;
    $('helper-hud').hidden = !helperConfig.enabled;
    $('helper-hud-title').textContent = 'Ajudante · ' + (helperConfig.formation === 'front' ? 'À frente' : 'Atrás');
    $('helper-health').max = helperValues.maxHp; $('helper-health').value = battle && battle.helper ? visualHp.helper : helper.hp;
    $('helper-hp').textContent = (battle && battle.helper ? visualHp.helper : helper.hp) + '/' + helperValues.maxHp + ' PV · ' + helper.mana + '/' + helperValues.maxMana + ' mana';
    $('helper-summary').textContent = 'Vida ' + helper.hp + '/' + helperValues.maxHp + ' · Mana ' + helper.mana + '/' + helperValues.maxMana;
    $('formation-hint').textContent = helperConfig.formation === 'front' ? 'O ajudante protege você. Ele precisa cair antes que você possa ser atacado.' : 'Você protege o ajudante. Ele só pode ser atacado depois que você cair.';
    $('helper-skills').textContent = rules.skills(helper).map(skill => skill.name + ': ' + skill.damage + ' dano / ' + skill.cost + ' mana').join(' · ');
    $('helper-enabled').disabled = Boolean(battle);
    $('helper-front').disabled = Boolean(battle); $('helper-back').disabled = Boolean(battle);
    $('helper-front').setAttribute('aria-pressed', String(helperConfig.formation === 'front'));
    $('helper-back').setAttribute('aria-pressed', String(helperConfig.formation === 'back'));
    for (const control of statControls) {
      control.value.textContent = control.unit.stats[control.key];
      control.minus.disabled = Boolean(battle) || control.unit.stats[control.key] <= 1;
      control.plus.disabled = Boolean(battle) || control.unit.stats[control.key] >= 99;
    }
    renderSkillsPanel();
    updateCampaign();
  }
  function renderSkillsPanel() {
    $('skills-hero').setAttribute('aria-pressed', String(skillsOwner.id === 'hero'));
    $('skills-helper').setAttribute('aria-pressed', String(skillsOwner.id === 'helper'));
    $('quick-cast').checked = skillsOwner.quickCast;
    $('quick-cast').disabled = busy();
    $('quick-cast-help').textContent = skillsOwner.name + ' · ' + (skillsOwner.quickCast ? 'Ligado: o botão prepara a ação no primeiro alvo permitido.' : 'Desligado: selecione uma habilidade e clique no inimigo para confirmar. Esc cancela a seleção.');
    $('skills-lock-note').textContent = battle ? 'Níveis e gemas ficam bloqueados durante o combate. O modo de disparo pode mudar durante a escolha.' : 'Cada personagem tem níveis, gemas e modo de disparo independentes. Troque ou remova a gema pelo menu.';
    for (const skill of rules.skills(skillsOwner)) {
      const prefix = 'book-' + skill.id;
      $(prefix + '-name').textContent = skill.name;
      $(prefix + '-level').textContent = 'Nv. ' + skill.level + ' / ' + rules.MAX_SKILL_LEVEL;
      $(prefix + '-stats').textContent = skill.damage + ' dano ' + (skill.magic ? 'mágico' : 'físico') + ' · ' + skill.cost + ' mana';
      $(prefix + '-upgrade').disabled = Boolean(battle) || skill.level >= rules.MAX_SKILL_LEVEL;
      $(prefix + '-upgrade').textContent = skill.level >= rules.MAX_SKILL_LEVEL ? 'Nível máximo' : 'Subir nível +';
      $(prefix + '-upgrade').setAttribute('aria-label', 'Melhorar ' + skill.name + ' de ' + skillsOwner.name);
      $(prefix + '-gem').value = skill.gem;
      $(prefix + '-gem').disabled = Boolean(battle);
      if($(prefix+'-gem2')){$(prefix+'-gem2').value=skill.gem2;$(prefix+'-gem2').disabled=Boolean(battle);}
      $(prefix + '-gem').setAttribute('aria-label', 'Gema de ' + skill.name + ' de ' + skillsOwner.name);
    }
  }
  function renderBattle() {
    if (!battle) return;
    const active = battle.status === 'active', resolving = busy(), actor = rules.currentUnit(battle);
    $('turn-status').textContent = resolving ? 'Executando rodada…' : active ? (pendingSkill ? 'Escolha o alvo: ' : 'Escolha: ') + actor.name : battle.status === 'victory' ? 'Vitória!' : 'Seu grupo foi derrotado';
    $('turn-order').textContent = 'Rodada ' + (resolving ? executingRound : battle.round) + ' · ' + (resolving ? 'Ações em ordem de Agilidade' : active ? 'Escolha todas as ações antes dos ataques' : 'Combate encerrado');
    for (const unit of battle.units) {
      const [label, bar, text] = actorLabels[unit.id], values = rules.derived(unit.stats);
      const protectedVisually = battle.units.some(other => other.side === unit.side && visualHp[other.id] > 0 && other.rank < unit.rank&&(unit.side!=='enemy'||!Number.isInteger(unit.lane)||other.lane===unit.lane));
      $(label).hidden = false;
      $(bar).max = values.maxHp; $(bar).value = visualHp[unit.id];
      $(text).textContent = visualHp[unit.id] + '/' + values.maxHp + ' PV · ' + (visualHp[unit.id] <= 0 ? 'Caído' : protectedVisually ? 'Protegido' : 'Linha de frente');
      $(label).classList.toggle('protected', protectedVisually);
      $(label).classList.toggle('choosing', active && !resolving && actor?.id === unit.id);
      if (unit.side === 'enemy') {
        $(text).textContent=visualHp[unit.id]+'/'+values.maxHp+' PV';
        const hint=$(label+'-hint');if(hint)hint.textContent=rules.isProtected(battle,unit)?'Protegido na coluna':'Clique para atacar';
        $(label).disabled = !active || resolving || unit.hp <= 0 || rules.isProtected(battle, unit);
        $(label).title = rules.isProtected(battle, unit) ? 'Derrote o monstro da frente primeiro' : 'Ataque básico no alvo';
        $(label).classList.toggle('awaiting-target', Boolean(pendingSkill) && !$(label).disabled);
      }
    }
    const actions = rules.skills(actor || hero);
    for (const [id, skill] of [['basic-attack', actions[0]], ['physical-attack', actions[1]], ['skill-attack', actions[2]]]) {
      $(id).disabled = !active || resolving || !actor || actor.mana < skill.cost;
      $(id).hidden = id==='basic-attack'||(!active&&!resolving);
      $(id).title = skill.name + ' · ' + skill.damage + ' dano · ' + skill.cost + ' mana';
      $(id).setAttribute('aria-pressed', String(pendingSkill?.actor === actor?.id && pendingSkill?.action === skill.id));
    }
    $('basic-damage').textContent = actions[0].damage + ' físico';
    $('physical-name').textContent = actions[1].name;
    $('physical-cost').textContent = actions[1].cost + ' mana';
    $('magic-name').textContent = actions[2].name;
    $('magic-cost').textContent = actions[2].cost + ' mana';
    $('action-owner').textContent = resolving ? 'Aguarde os ataques' : active ? 'Ação de ' + actor.name : 'Fim da batalha';
    $('target-prompt').hidden = !active || resolving;
    $('target-prompt-text').textContent = active && !resolving ? pendingSkill ? rules.skills(actor).find(skill => skill.id === pendingSkill.action).name + ' · Clique no inimigo' : actor.quickCast ? 'Disparo rápido ligado' : 'Disparo rápido off · Selecione uma habilidade' : '';
    $('cancel-target').hidden = !pendingSkill;
    $('skill-description').textContent = active && !resolving ? 'Clique no inimigo: ataque básico · 2: Golpe poderoso · 3: Faísca arcana.' : '';
    $('skill-description').hidden = !active || resolving;
    $('battle-flee').hidden=!active; $('battle-flee').disabled=resolving;
    $('battle-continue').hidden = active || resolving;
    $('battle-continue').textContent = battle.status === 'defeat' || hero.hp <= 0 ? 'Retornar ao centro →' : 'Continuar explorando →';
    resources();
  }
  function startNextAnimation() {
    if (!queue.length) { animation = null; executingRound = null; if (battle) showLog(battle.log); renderBattle(); return; }
    animation = { ...queue.shift(), elapsed: 0, applied: false };
    renderBattle();
  }
  function animateEvents() { queue.push(...battle.events.splice(0)); startNextAnimation(); }
  function startEncounter() {
    battleExitAge=0;
    save(); world.stop(); pendingInteraction=null;
    target = null; marker = null; floats = []; pendingSkill = null;
    const enemies = rules.createEnemies(Math.random,testConfig().enemyCount,true);
    for(const enemy of enemies)characterVisuals[enemy.id]='mushroom';
    enemies[0].name='Cogumelo rosa';if(enemies[1])enemies[1].name='Cogumelo silvestre';
    visualHp = Object.fromEntries([hero, helper, ...enemies].map(unit => [unit.id, unit.hp]));
    battle = rules.startBattle(hero, enemies, { helper: helperConfig.enabled ? helper : null, formation: helperConfig.formation });
    $('game-shell').classList.add('is-battle');
    for (const id of ['turn-banner', 'combat-labels', 'battle-actions']) $(id).hidden = false;
    for (const id of Object.keys(actorLabels)) $(actorLabels[id][0]).hidden = !battle.units.some(unit => unit.id === id);
    $('world-hint').hidden = true; $('log-footer').hidden = true;
    $('scene-name').textContent = 'Arena dos campos'; $('zone-status').textContent = 'Encontro · '+enemies.length+' cogumelos';
    $('log-heading').textContent = 'COMBATE'; $('rest').disabled = true;
    closePanels();
    showLog(['Cogumelos à vista! Escolha as ações do grupo antes da rodada.', 'A linha de frente protege quem está atrás.']);
    renderBattle(); $('enemy-target').focus();
  }
  function attack(action, targetId) {
    if (!battle || busy()) return;
    const chosenRound = battle.round;
    if (rules.act(battle, action, targetId)) { pendingSkill = null; closePanels(); if (battle.events.length) executingRound = chosenRound; animateEvents(); }
  }
  function chooseSkill(action) {
    if (!battle || busy() || battle.status !== 'active') return;
    const actor = rules.currentUnit(battle), skill = rules.skills(actor).find(entry => entry.id === action);
    if (!skill || actor.mana < skill.cost) return;
    if (actor.quickCast) { attack(action); return; }
    pendingSkill = { actor: actor.id, action }; closePanels(); renderBattle();
  }
  function chooseTarget(targetId) {
    if (!battle || busy() || battle.status !== 'active') return;
    const actor = rules.currentUnit(battle);
    if (actor.quickCast) attack('basic', targetId);
    else if (pendingSkill?.actor === actor.id) attack(pendingSkill.action, targetId);
    else attack('basic',targetId);
  }
  $('enemy-target').addEventListener('click', () => chooseTarget('enemy'));
  $('enemy-back-target').addEventListener('click', () => chooseTarget('enemy-back'));
  for(let i=2;i<10;i++)$('enemy-'+i+'-target').addEventListener('click',()=>chooseTarget('enemy-'+i));
  $('basic-attack').addEventListener('click', () => chooseSkill('basic'));
  $('physical-attack').addEventListener('click', () => chooseSkill('physical'));
  $('skill-attack').addEventListener('click', () => chooseSkill('skill'));
  $('cancel-target').addEventListener('click', () => { pendingSkill = null; renderBattle(); });
  function finishBattle(fled=false) {
    if (!battle || busy() || (battle.status === 'active'&&!fled)) return;
    const defeated = !fled&&(battle.status === 'defeat' || hero.hp <= 0);
    const reward=fled?'Você fugiu da luta. Nenhuma recompensa recebida.':defeated?'Seu grupo se recuperou na vila.':session.victory(battle.units.filter(u=>u.side==='enemy').length);
    if (defeated) { rules.recover(hero); rules.recover(helper); player = world.switchScene('village'); camera = { ...player }; }
    battle = null; animation = null; queue = []; floats = []; pendingSkill = null; hoveredEnemy=null;
    encounters.distance = 0; encounters.grace = 3;
    $('game-shell').classList.remove('is-battle');
    for (const id of ['turn-banner', 'combat-labels', 'battle-actions']) $(id).hidden = true;
    $('world-hint').hidden = false; $('log-footer').hidden = false;
    $('scene-name').textContent = 'Campos de Alpha'; $('log-heading').textContent = 'MUNDO'; $('rest').disabled = false;
    encounterDistance=0;
    showLog([reward, 'Converse com o Guia na vila para descansar e receber missões.']);
    battleExitAge=0;resources(); canvas.focus();
  }
  $('battle-continue').addEventListener('click',()=>finishBattle());
  $('battle-flee').addEventListener('click',()=>{if(battle?.status==='active'&&!busy())finishBattle(true);});
  function rest() {
    if (battle) return;
    target = null; marker = null; pendingInteraction=null; world.stop(); player = world.switchScene('village'); camera = { ...player };
    rules.recover(hero); rules.recover(helper); encounters.distance = 0; encounters.grace = 3;
    resources(); showLog(['O grupo retornou ao centro.', 'Vida e mana de ambos completamente recuperadas.']);
  }
  $('rest').addEventListener('click', rest);
  for (const id of Object.keys(visualChoices)) {
    const select = $(id + '-visual');
    select.addEventListener('change', () => {
      if (!visualChoices[id].includes(select.value)) return;
      characterVisuals[id] = select.value;
      save();
    });
  }
  const panelToggles={'attributes-panel':'attributes-toggle','helper-panel':'helper-toggle','skills-panel':'skills-toggle','inventory-panel':'inventory-toggle','quests-panel':'quests-toggle','settings-panel':'settings-toggle'};
  let openPanels=[];
  function closePanel(id){$(id).hidden=true;const toggle=panelToggles[id];if(toggle)$(toggle).setAttribute('aria-expanded','false');openPanels=openPanels.filter(p=>p!==id);}
  function closePanels(){for(const id of [...Object.keys(panelToggles),'guide-dialog'])closePanel(id);}
  function openPanel(id){openPanels=openPanels.filter(p=>!$(p).hidden&&p!==id);if(openPanels.length>=2)closePanel(openPanels[0]);$(id).hidden=false;openPanels.push(id);const toggle=panelToggles[id];if(toggle)$(toggle).setAttribute('aria-expanded','true');}
  function togglePanel(panel,toggle,close){
    if($(panel).hidden){openPanel(panel);target=null;pendingInteraction=null;world.stop();$(close).focus();}
    else{closePanel(panel);$(toggle).focus();}
  }
  $('settings-toggle').addEventListener('click',()=>togglePanel('settings-panel','settings-toggle','settings-close'));
  $('settings-close').addEventListener('click',()=>closePanel('settings-panel'));
  $('attributes-toggle').addEventListener('click', () => togglePanel('attributes-panel', 'attributes-toggle', 'attributes-close'));
  $('attributes-close').addEventListener('click', () => { closePanel('attributes-panel'); $('attributes-toggle').focus(); });
  $('helper-toggle').addEventListener('click', () => togglePanel('helper-panel', 'helper-toggle', 'helper-close'));
  $('helper-close').addEventListener('click', () => { closePanel('helper-panel'); $('helper-toggle').focus(); });
  $('skills-toggle').addEventListener('click', () => { togglePanel('skills-panel', 'skills-toggle', 'skills-close'); renderSkillsPanel(); });
  $('skills-close').addEventListener('click', () => { closePanel('skills-panel'); $('skills-toggle').focus(); });
  for (const unit of [hero, helper]) $('skills-' + unit.id).addEventListener('click', () => { skillsOwner = unit; renderSkillsPanel(); });
  $('quick-cast').addEventListener('change', () => {
    if (busy()) { renderSkillsPanel(); return; }
    skillsOwner.quickCast = $('quick-cast').checked; pendingSkill = null;
    if (battle) renderBattle(); else renderSkillsPanel();
  });
  for (const id of ['basic', 'physical', 'skill']) {
    $('book-' + id + '-upgrade').addEventListener('click', () => { if (!battle && rules.upgradeSkill(skillsOwner, id)) resources(); });
    $('book-' + id + '-gem').addEventListener('change', () => { if (!battle) rules.setGem(skillsOwner, id, $('book-' + id + '-gem').value); resources(); });
    $('book-'+id+'-gem2')?.addEventListener('change',()=>{if(!battle)rules.setGem(skillsOwner,id,$('book-'+id+'-gem2').value,1);resources();});
  }
  $('helper-enabled').addEventListener('change', () => { if (!battle) { helperConfig.enabled = $('helper-enabled').checked; resources(); } });
  for (const formation of ['front', 'back']) $('helper-' + formation).addEventListener('click', () => { if (!battle) { helperConfig.formation = formation; resources(); } });
  const descriptions = [
    ['Agilidade', 'agility', '1 ponto = 1 velocidade'], ['Força', 'strength', 'STR · Corpo a corpo, crítico e antirredução'],
    ['Vitalidade', 'vitality', 'VIT · Vida máxima e defesa física'], ['Inteligência', 'intelligence', 'INT · Magia e dano técnico'], ['Espírito', 'wisdom', 'SPI · Mana, recuperação e conjuração'],['Destreza','dexterity','DEX · Distância e precisão'],['Resistência','endurance','END · Redução de dano']
  ];
  for (const [unit, container] of [[hero, 'attributes-list'], [helper, 'helper-attributes-list']]) {
    for (const [label, key, hint] of descriptions) {
      const dt = document.createElement('dt'), detail = document.createElement('small');
      dt.textContent = label; detail.textContent = hint; dt.append(detail);
      const dd = document.createElement('dd'), minus = document.createElement('button'), plus = document.createElement('button'), value = document.createElement('span');
      minus.textContent = '−'; plus.textContent = '+';
      minus.setAttribute('aria-label', 'Diminuir ' + label + ' de ' + unit.name); plus.setAttribute('aria-label', 'Aumentar ' + label + ' de ' + unit.name);
      for (const [button, delta] of [[minus, -1], [plus, 1]]) button.addEventListener('click', () => { if (!battle && rules.changeStat(unit, key, delta)) resources(); });
      dd.append(minus, value, plus); $(container).append(dt, dd); statControls.push({ unit, key, minus, plus, value });
    }
  }
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('fullscreen').addEventListener('click', async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await $('game-shell').requestFullscreen(); }
    catch { showLog(['A tela já ocupa a janela. Tela cheia não disponível neste navegador.']); }
  });
  function resize() {
    const rect = canvas.getBoundingClientRect(); width = rect.width; height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tileWidth = Math.max(42, Math.min(80, width / 16)); tileHeight = tileWidth / 2;
  }
  function project(x, y) {
    return world.project({x,y},camera,width,height);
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
  function characterActor(id, point, options, fallbackColor, fallbackScale) {
    const model = characterVisuals[id];
    const renderer = globalThis.MCSprites;
    if (!renderer || model === 'rectangle') { rectangleActor(point, fallbackColor, fallbackScale, options.hit, options.state === 4); return false; }
    ctx.save(); ctx.fillStyle = '#08140d60'; ctx.beginPath(); ctx.ellipse(point.x, point.y + 2, 18 * options.scale, 7 * options.scale, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (renderer.draw(ctx, model, point, options)) return true;
    rectangleActor(point, fallbackColor, fallbackScale, options.hit, options.state === 4);
    return false;
  }
  function drawMarker() {
    if (!marker) return;
    const duration = reducedMotion ? .18 : .9, age = clock - marker.time;
    if (age >= duration) { marker = null; return; }
    const p = Math.max(0, age / duration), ease = 1 - Math.pow(1 - p, 2);
    const anchor = project(marker.x, marker.y), center = { x: 0, y: 0 };
    ctx.save(); ctx.translate(anchor.x, anchor.y); ctx.scale(.62, .62);
    const radius = reducedMotion ? .3 : 1.05 * (1 - ease) + .16;
    const parabola = reducedMotion ? 0 : 4 * p * (1 - p);
    const alpha = p > .75 ? (1 - p) / .25 : 1;
    ctx.save();
    ctx.transform(tileWidth / 2, tileHeight / 2, -tileWidth / 2, tileHeight / 2, center.x, center.y);
    ctx.globalAlpha = alpha; ctx.strokeStyle = '#baff83'; ctx.lineWidth = .035;
    ctx.beginPath(); ctx.arc(0, 0, .18 + p * .06, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // Cada seta é uma fita curva no plano radial/vertical, e não uma hélice no chão.
    // Projetar também a altura deixa a cauda elevada e a ponta dobrada para o centro.
    const directions = [0, 1, 2, 3].sort((a, b) => {
      const depth = i => Math.cos(i * Math.PI / 2) + Math.sin(i * Math.PI / 2);
      return depth(a) - depth(b);
    });
    for (const i of directions) {
      ctx.save();
      const angle = i * Math.PI / 2, c = Math.cos(angle), s = Math.sin(angle);
      const point = (radial, lateral, elevation) => {
        const x = c * (radius + radial) - s * lateral;
        const y = s * (radius + radial) + c * lateral;
        return { x: center.x + (x - y) * tileWidth / 2,
          y: center.y + (x + y) * tileHeight / 2 - elevation * tileWidth * .65 - parabola * 9 };
      };
      const move = q => ctx.moveTo(q.x, q.y), line = q => ctx.lineTo(q.x, q.y);
      const curve = (a, b) => ctx.quadraticCurveTo(a.x, a.y, b.x, b.y);
      ctx.globalAlpha = alpha; ctx.fillStyle = i < 2 ? '#a4ff5e' : '#78ef35';
      ctx.strokeStyle = '#d3ff9e'; ctx.lineWidth = .65;
      ctx.shadowColor = '#7aff3c'; ctx.shadowBlur = reducedMotion ? 0 : 3;
      ctx.beginPath(); move(point(.55, -.06, .65));
      curve(point(.17, -.06, .61), point(.10, -.06, .06));
      line(point(.18, -.20, .09)); line(point(-.16, 0, 0)); line(point(.18, .20, .09));
      line(point(.10, .06, .06)); curve(point(.17, .06, .61), point(.55, .06, .65));
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Reflexo na parte elevada reforça a dobra tridimensional da fita.
      ctx.shadowBlur = 0; ctx.strokeStyle = '#e4ffc480'; ctx.lineWidth = .8;
      ctx.beginPath(); move(point(.53, 0, .60)); curve(point(.22, 0, .55), point(.15, 0, .08)); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  function sceneActors() {
    const nav=world.scene.collision;
    const at=(x,y)=>{const c=MCWorld.nearest(nav,{x,y},15);return c?{x:(c.x+.5)*nav.cell,y:(c.y+.5)*nav.cell}:world.spawn();};
    const actors=world.scene.safe?[{id:'guide',name:'Guia de Xuất Vân',...at(275,1052),model:'guide'}]:
      [[1780,900],[2050,1100],[1850,1250]].map(([x,y],i)=>({id:'mushroom-'+i,name:'Cogumelo rosa',...at(x,y),model:'mushroom'}));
    actors.push({id:'portal',name:world.scene.safe?'Arredores de Xuất Vân':'Vila de Xuất Vân',...at(...(world.scene.safe?[1670,1370]:[2110,850]))});
    return actors;
  }
  function drawWorld() {
    camera=world.camera(player,width,height);
    world.draw(ctx,camera,width,height); drawMarker();
    const portal=sceneActors().find(unit=>unit.id==='portal'),gate=project(portal.x,portal.y);
    $('portal-target').hidden=gate.x < -80 || gate.x > width+80 || gate.y < -80 || gate.y > height+80;
    $('portal-target').style.left=gate.x+'px';$('portal-target').style.top=gate.y+'px';
    $('portal-target').setAttribute('aria-label','Viajar para '+portal.name);$('portal-target').title='Caminhar até o portal: '+portal.name;
    if(world.scene.safe){const guide=sceneActors()[0],p=project(guide.x,guide.y);$('guide-target').style.left=p.x+'px';$('guide-target').style.top=(p.y+12*world.zoom)+'px';$('guide-target').style.width=128*world.zoom+'px';$('guide-target').style.height=150*world.zoom+'px';}
    const entities=sceneActors().map(unit=>({...unit,point:project(unit.x,unit.y)}));
    entities.push({id:'hero',name:'Aventureiro',point:project(player.x,player.y),model:characterVisuals.hero});
    if(helperConfig.enabled&&helper.hp>0)entities.push({id:'helper',name:'Ajudante',point:project(player.x+38,player.y+24),model:characterVisuals.helper});
    for(const unit of entities.sort((a,b)=>a.point.y-b.point.y)) {
      const ally=unit.id==='hero'||unit.id==='helper',p=unit.point;
      const options={state:ally&&walking?2:0,facing:ally?walkFacing:0,time:clock,scale:world.zoom};
      if(ally)characterActor(unit.id,p,options,'#e9c786',1);
      else if(unit.id==='portal') {
        const pulse=1+.06*Math.sin(clock*3);
        ctx.save();ctx.translate(p.x,p.y);ctx.scale(pulse,pulse*.5);ctx.shadowColor='#63f5cf';ctx.shadowBlur=14;
        ctx.fillStyle='#153f3b99';ctx.strokeStyle='#b8e5b4';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,42,30,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.rotate(Math.PI/4);ctx.fillStyle='#b9f1c3';ctx.strokeStyle='#ffe5a2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-25,-9);ctx.lineTo(5,-9);ctx.lineTo(5,-23);ctx.lineTo(30,0);ctx.lineTo(5,23);ctx.lineTo(5,9);ctx.lineTo(-25,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
      } else {
        ctx.fillStyle='#10251855';ctx.beginPath();ctx.ellipse(p.x,p.y,18,7,0,0,Math.PI*2);ctx.fill();
        ctx.save();if(unit.id===hoveredEnemy)ctx.filter='drop-shadow(2px 0 0 #fff1a3) drop-shadow(-2px 0 0 #fff1a3) drop-shadow(0 2px 0 #fff1a3) drop-shadow(0 -2px 0 #fff1a3)';MCSprites.draw(ctx,unit.model,p,options);ctx.restore();
      }
      ctx.textAlign='center';ctx.font='bold 12px "Segoe UI"';ctx.lineWidth=3;ctx.strokeStyle='#11251c';ctx.fillStyle=unit.id==='guide'?'#ffe8a0':ally?'#f4f5da':'#ffc9ba';
      const top=p.y-(unit.id==='portal'?48:unit.model==='guide'?100:unit.model==='mushroom'?60:100)*world.zoom;
      ctx.strokeText(unit.name,p.x,top);ctx.fillText(unit.name,p.x,top);
      if(unit.id==='guide'){ctx.font='bold 25px sans-serif';ctx.fillStyle='#ffe56f';ctx.fillText(session.state.quest==='ready'?'?':'!',p.x,top-18);}
    }
    $('coordinates').textContent='X '+Math.round(player.x)+' / Y '+Math.round(player.y);
    $('zone-status').textContent=world.scene.safe?'Área segura':'Zona de encontros';
    $('zone-status').classList.toggle('in-danger',!world.scene.safe);
  }
  function arena() {
    const cx = width * .52, cy = height * .52, radius = Math.min(width * .43, height * .63);
    const positions = {};
    if (battle) for (const unit of battle.units) {
      if(unit.side==='enemy'&&Number.isInteger(unit.lane)){
        const dx=Math.min(55,width*.046),dy=Math.min(70,height*.078);
        positions[unit.id]={x:width*.36+(unit.lane-2)*dx-unit.rank*80,y:height*.49-(unit.lane-2)*dy-unit.rank*30};
      }else{const direction=unit.side==='ally'?1:-1,depth=unit.rank===0?.29:.48;positions[unit.id]={x:cx+radius*depth*direction,y:cy+radius*depth*.43*direction};}
    }
    return { cx, cy, radius, positions };
  }
  function drawArena() {
    const a = arena();
    ctx.fillStyle = '#344c35'; ctx.fillRect(0, 0, width, height);
    ctx.save(); ctx.translate(a.cx, a.cy); ctx.scale(1, .5);
    ctx.fillStyle = '#306b5d'; ctx.beginPath(); ctx.arc(0, 0, a.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7f997059'; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = '#b4b78673'; ctx.lineWidth = 2;
    for (const radius of [.91, .79, .31]) { ctx.beginPath(); ctx.arc(0, 0, a.radius * radius, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 40; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 20); ctx.fillStyle = i % 2 ? '#c3c39377' : '#8dac8066';
      ctx.fillRect(a.radius * .82, -4, a.radius * .06, 8); ctx.restore();
    }
    ctx.restore();
    // Front units only protect the back unit in their own lane.
    for(const unit of battle.units.filter(u=>visualHp[u.id]>0&&u.rank>0)){
      const front=battle.units.find(o=>o.side===unit.side&&visualHp[o.id]>0&&o.rank<unit.rank&&(unit.side!=='enemy'||o.lane===unit.lane));if(!front)continue;
      const from=a.positions[front.id],to=a.positions[unit.id];ctx.save();ctx.strokeStyle='#c8cf7b50';ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();ctx.restore();
    }
    const positions = Object.fromEntries(Object.entries(a.positions).map(([id, p]) => [id, { ...p }]));
    const duration = attackDuration(), progress = animation ? Math.min(1, animation.elapsed / duration) : 0;
    const impact = animation && progress >= .5 && progress <= .66;
    if (animation && !animation.magic&&!animation.splash&&!reducedMotion) positions[animation.actor] = IsoMovement.attackPosition(a.positions[animation.actor], a.positions[animation.target], progress);
    if (animation && animation.magic && progress >= .43 && progress <= .65) {
      const from = positions[animation.actor], to = a.positions[animation.target];
      ctx.save(); ctx.strokeStyle = '#b9efff'; ctx.lineWidth = 3; ctx.shadowColor = '#64d2fa'; ctx.shadowBlur = 15;
      ctx.beginPath(); ctx.moveTo(from.x, from.y - 25); ctx.lineTo(to.x, to.y - 25); ctx.stroke(); ctx.restore();
    }
    if (impact) {
      const p = positions[animation.target];
      ctx.strokeStyle = animation.magic ? '#a4e7ff' : '#ffe3a1'; ctx.lineWidth = animation.action === 'physical' ? 6 : 3;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 23, 25, 15, -.5, -.7, Math.PI * 1.4); ctx.stroke();
    }
    const colors = { hero: '#e9c786', helper: '#83c4d6', enemy: '#93ae68', 'enemy-back': '#bd9270' };
    for (const unit of [...battle.units].sort((x, y) => positions[x.id].y - positions[y.id].y)) {
      const p = positions[unit.id], hit = impact && animation.target === unit.id;
      if (unit.side === 'ally' || characterVisuals[unit.id]) {
        const base = a.positions[unit.id], opponent = battle.units.find(other => other.side !== unit.side && visualHp[other.id] > 0) || battle.enemy;
        const other = a.positions[opponent.id], renderer = globalThis.MCSprites;
        let facing = renderer?.direction(other.x - base.x, other.y - base.y) ?? 1;
        let state = visualHp[unit.id] <= 0 ? 4 : hit ? 5 : 0, spriteProgress = hit ? (progress - .5) / .16 : null;
        if (animation?.actor === unit.id&&!animation.splash) {
          const destination = a.positions[animation.target];
          facing = renderer?.direction(destination.x - base.x, destination.y - base.y) ?? facing;
          if(animation.magic){state=7;spriteProgress=Math.min(1,progress);}
          else if (progress < .43 || progress > .66) {
            state = 2; spriteProgress = null;
            if (progress > .66) facing = renderer?.direction(base.x - destination.x, base.y - destination.y) ?? facing;
          } else { state = animation.magic ? 7 : 3; spriteProgress = (progress - .43) / .23; }
        }
        ctx.save();if(unit.side==='enemy'&&hoveredEnemy===unit.id&&visualHp[unit.id]>0)ctx.filter='drop-shadow(2px 0 0 #fff1a3) drop-shadow(-2px 0 0 #fff1a3) drop-shadow(0 2px 0 #fff1a3) drop-shadow(0 -2px 0 #fff1a3)';
        const spriteDrawn = characterActor(unit.id, p, { state, facing, time: animation?.actor === unit.id ? animation.elapsed : clock, progress: spriteProgress, hit, scale: width < 560 ? .8 : 1 }, colors[unit.id], width < 560 ? .95 : 1.18);
        ctx.restore();$(actorLabels[unit.id][0]).classList.toggle('sprite-label', spriteDrawn);
      } else rectangleActor(p, colors[unit.id], width < 560 ? .95 : 1.18, hit, visualHp[unit.id] <= 0);
      const label = $(actorLabels[unit.id][0]);
      label.style.left = p.x + 'px'; label.style.top = p.y + 'px';
      if (unit.hp > 0 && rules.isProtected(battle, unit) && !busy()) {
        ctx.strokeStyle = '#bad79777'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 21, 10, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    for (const f of floats) {
      const p = a.positions[f.target];
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.age / 1.1); ctx.font = 'bold 27px "Segoe UI"'; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = '#1c211a'; ctx.fillStyle = f.magic ? '#b4e6ff' : '#ffbc90';
      const y = p.y - 75 - f.age * 35; ctx.strokeText('-' + f.damage, p.x, y); ctx.fillText('-' + f.damage, p.x, y); ctx.restore();
    }
  }
  function updateAnimations(seconds) {
    floats.forEach(f => f.age += seconds); floats = floats.filter(f => f.age < 1.1);
    if (!animation) return;
    animation.elapsed += seconds;
    const duration = attackDuration();
    if (!animation.applied && animation.elapsed >= duration * .53) {
      animation.applied = true;
      visualHp[animation.target] = Math.max(0, visualHp[animation.target] - animation.damage);
      floats.push({ target: animation.target, damage: animation.damage, magic: animation.magic, age: 0 });
      const actor = battle.units.find(unit => unit.id === animation.actor), victim = battle.units.find(unit => unit.id === animation.target);
      showLog([actor.name + ' → ' + victim.name + ': ' + animation.name + ', ' + animation.damage + ' de dano.']);
      renderBattle();
    }
    if (animation.elapsed >= duration) startNextAnimation();
  }
  function frame(time) {
    const seconds = previousTime === null ? 0 : Math.max(0, Math.min((time - previousTime) / 1000, .05));
    previousTime = time; clock += seconds;
    if (!battle) {
      const before = { ...player };
      if (world.step(player, seconds)) target = null;
      const dx = player.x - before.x, dy = player.y - before.y;
      walking = Math.hypot(dx, dy) > .00001;
      if (walking) walkFacing = MCSprites.direction(dx,dy,walkFacing);
      if(pendingInteraction && Math.hypot(player.x-pendingInteraction.x,player.y-pendingInteraction.y)<75) {
        const interact=pendingInteraction; pendingInteraction=null;world.stop();target=null;
        if(interact.id==='guide')openGuide();else if(interact.id==='portal')travelToNextMap();else startEncounter();
      }
      if(!battle&&!world.scene.safe&&walking&&testConfig().encountersEnabled) {
        encounterDistance+=Math.hypot(dx,dy);
        if(encounterDistance>=testConfig().encounterDistance){encounterDistance=0;if(Math.random()<testConfig().encounterChance/100)startEncounter();}
      }
      saveAge+=seconds;if(saveAge>=2&&!battle){saveAge=0;save();}
    } else {
      updateAnimations(seconds);
      if(battle&&battle.status!=='active'&&!busy()&&testConfig().autoEndCombat){battleExitAge+=seconds;if(battleExitAge>=testConfig().endDelay)finishBattle();}
      else battleExitAge=0;
    }
    ctx.clearRect(0, 0, width, height);
    if (battle) drawArena(); else drawWorld();
    requestAnimationFrame(frame);
  }
  for(const [id,ids]of Object.entries(actorLabels))if(id.startsWith('enemy')){const label=$(ids[0]);label.addEventListener('pointerenter',()=>hoveredEnemy=id);label.addEventListener('pointerleave',()=>hoveredEnemy=null);}
  canvas.addEventListener('pointermove',event=>{if(battle)return;const bounds=canvas.getBoundingClientRect(),p=world.unproject({x:event.clientX-bounds.left,y:event.clientY-bounds.top},camera,width,height);hoveredEnemy=sceneActors().find(u=>u.model==='mushroom'&&Math.hypot(p.x-u.x,p.y-(u.y-35))<45)?.id||null;});
  canvas.addEventListener('pointerleave',()=>hoveredEnemy=null);
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || battle) return;
    canvas.focus();
    const bounds = canvas.getBoundingClientRect();
    const point=world.unproject({x:event.clientX-bounds.left,y:event.clientY-bounds.top},camera,width,height);
    const actor=sceneActors().find(unit=>unit.id==='guide'?Math.abs(point.x-unit.x)<64&&point.y>=unit.y-138&&point.y<=unit.y+12:Math.hypot(point.x-unit.x,point.y-(unit.y-35))<55);
    if(actor){interactWith(actor);return;}
    pendingInteraction=null;
    const next = world.destination(player,point);
    if (next) { target = next; marker = { ...next, time: clock }; }
    else if(!next){pendingInteraction=null;showLog(['Não há caminho livre até esse ponto. Escolha um trecho do chão.']);}
  });
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (battle) {
      if (key === 'escape') { pendingSkill = null; closePanels(); renderBattle(); return; }
      const action = { '1': 'basic', '2': 'physical', '3': 'skill' }[key];
      if (action) { event.preventDefault(); chooseSkill(action); } return;
    }
    if (key === 'r') { event.preventDefault(); rest(); }
    if (key === 'escape') { target = null; marker = null; pendingInteraction=null; world.stop(); closePanels(); }
  });
  document.addEventListener('visibilitychange', () => { previousTime = null; });
  new ResizeObserver(resize).observe(canvas);
  function openGuide(){openPanel('guide-dialog');$('guide-text').textContent='Bem-vindo! Posso ajudar você a testar a exploração e o combate nos arredores.';$('quest-action').textContent=session.state.quest==='ready'?'Receber recompensa':session.state.quest==='available'?'Aceitar missão':'Ver missão';}
  function interactWith(actor){
    if(battle)return;
    world.stop();target=null;marker=null;pendingInteraction=null;
    if(Math.hypot(player.x-actor.x,player.y-actor.y)<75){if(actor.id==='guide')openGuide();else if(actor.id==='portal')travelToNextMap();else startEncounter();return;}
    const next=world.destination(player,actor);
    if(!next){showLog(['Não há caminho livre até '+actor.name+'. Aproxime-se pelo caminho.']);return;}
    pendingInteraction=actor;target=next;marker={...next,time:clock};
    if(actor.id==='guide')showLog(['Caminhando até o Guia…']);
  }
  $('guide-target').addEventListener('click',()=>{if(world.scene.safe)interactWith(sceneActors()[0]);});
  $('portal-target').addEventListener('click',()=>interactWith(sceneActors().find(unit=>unit.id==='portal')));
  function travelToNextMap(){
    if(battle)return;closePanels();target=null;marker=null;pendingInteraction=null;encounterDistance=0;
    player=world.switchScene(world.scene.safe?'outskirts':'village');camera=world.camera(player,width,height);
    showLog([world.scene.name,world.scene.safe?'Converse com o Guia para descansar ou receber uma missão.':'Clique em um cogumelo para enfrentá-lo. Caminhar também pode gerar encontros.']);resources();
  }
  $('travel').addEventListener('click',travelToNextMap);
  $('talk-guide').addEventListener('click',()=>{
    if(battle)return;
    if(!world.scene.safe){showLog(['O Guia está na vila. Use Voltar à vila.']);return;}
    interactWith(sceneActors()[0]);
  });
  $('inventory-toggle').addEventListener('click',()=>togglePanel('inventory-panel','inventory-toggle','inventory-close'));
  $('quests-toggle').addEventListener('click',()=>togglePanel('quests-panel','quests-toggle','quests-close'));
  $('quests-close').addEventListener('click',()=>closePanel('quests-panel'));
  $('journal-guide').addEventListener('click',()=>{if(battle)return;if(!world.scene.safe)$('travel').click();$('talk-guide').click();});
  $('inventory-close').addEventListener('click',()=>closePanel('inventory-panel'));
  $('guide-close').addEventListener('click',()=>closePanel('guide-dialog'));
  $('quest-action').addEventListener('click',()=>{if(battle)return;$('guide-text').textContent=session.quest();resources();});
  $('drink-potion').addEventListener('click',()=>{if(battle)return;showLog([session.potion()]);resources();});
  $('buy-potion').addEventListener('click',()=>{if(battle)return;$('guide-text').textContent=session.buy();resources();});
  $('heal-party').addEventListener('click',()=>{if(battle)return;rules.recover(hero);rules.recover(helper);$('guide-text').textContent='Todo o grupo recuperou vida e mana.';resources();});
  window.addEventListener('pagehide',save);
  globalThis.MCClient={hero,helper,bag,progress:session.state,canEdit:()=>!battle,refresh:resources,getSkillsOwner:()=>skillsOwner,
    socketGem(id,slot,gem,ownerId){if(battle||!bag||![0,1].includes(slot)||!rules.GEMS[gem])return false;const owner=ownerId==='hero'?hero:ownerId==='helper'?helper:skillsOwner;const entry=rules.skillBook(owner)[id];if(!entry||(gem!=='none'&&entry[slot===0?'gem2':'gem']===gem))return false;const old=entry[slot===0?'gem':'gem2']||'none';if(!bag.exchangeGem(gem,old))return false;rules.setGem(owner,id,gem,slot);resources();return true;},
    applyConfig(patch){if(battle||!globalThis.MCServerConfig)return false;const before=[rules.derived(hero.stats),rules.derived(helper.stats)];const persisted=globalThis.MCServerConfig.update(patch);[hero,helper].forEach((u,i)=>{const v=rules.derived(u.stats);u.hp=Math.max(u.hp>0?1:0,Math.min(v.maxHp,u.hp+v.maxHp-before[i].maxHp));u.mana=Math.max(0,Math.min(v.maxMana,u.mana+v.maxMana-before[i].maxMana));});resources();return persisted;},
    equipInventoryItem(id,slot){if(battle||!bag?.equip(id,slot))return false;resources();return true;},
    unequipItem(slot,tab,index){if(battle||!bag?.unequip(slot,tab,index))return false;resources();return true;},
    commitInventory(){if(battle||!bag)return;session.state.potions=bag.count('health');resources();},
    useInventoryItem(id){if(battle||!bag||bag.locked)return;const item=bag.items.find(i=>i.id===id);if(MCInventory.ITEMS[item?.type]?.equipmentSlot){return globalThis.MCClient.equipInventoryItem(id);}if(item?.type==='health'){showLog([session.potion()]);resources();}}
  };
  for(const id of ['hero','helper'])$(id+'-visual').value=characterVisuals[id];
  $('helper-enabled').checked=helperConfig.enabled;
  showLog(['Cliente moderno · MC Main','Clique no chão para caminhar. Use Guia para iniciar a missão de teste.','Progresso local: salvo automaticamente fora de combate.']);
  resources(); resize(); requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return; refreshing = true; location.reload();
    });
    navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Modo offline indisponível:', error));
  }
})();




