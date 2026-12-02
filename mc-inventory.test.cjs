const test=require('node:test'),assert=require('node:assert/strict'),{create}=require('./mc-inventory.js');
test('moving swaps slots across tabs and persists layout without duplicating items',()=>{
 const bag=create(null,7);assert.equal(bag.count('health'),7);const before=bag.items.length;
 assert.equal(bag.move('health',1,0),true);assert.equal(bag.items.find(i=>i.id==='mask').tab,0);
 bag.move('health',3,12);bag.setTab(3);const restored=create(JSON.parse(JSON.stringify(bag.snapshot())),7);
 assert.equal(restored.items.find(i=>i.id==='health').slot,12);assert.equal(restored.activeTab,3);assert.equal(restored.items.length,before);
});
test('lock blocks moving, organizing and discarding; unlock restores actions',()=>{
 const bag=create(null,3),snapshot=JSON.stringify(bag.items);bag.toggleLock();
 assert.equal(bag.move('health',1,2),false);assert.equal(bag.organize(0),false);assert.equal(bag.discard('health'),false);assert.equal(JSON.stringify(bag.items),snapshot);
 assert.equal(create(bag.snapshot(),3).locked,true);bag.toggleLock();assert.equal(bag.discard('health'),true);assert.equal(bag.count('health'),0);
 const restored=create(bag.snapshot(),0);assert.equal(restored.count('health'),0);
});
test('organizing keeps quantities and categories; invalid destinations and duplicate saves are rejected',()=>{
 const bag=create(null,9);bag.move('health',0,22);bag.move('mana',0,18);bag.organize(0);
 assert.deepEqual(bag.items.filter(i=>i.tab===0).map(i=>i.slot).sort(),[0,1]);assert.equal(bag.count('health'),9);
 assert.equal(bag.move('health',99,0),false);assert.equal(bag.move('health',1,-1),false);assert.equal(bag.move('missing',0,0),false);
 const raw=bag.snapshot();raw.items.push({...raw.items[0]});assert.equal(create(raw,9).items.length,bag.items.length);
});
test('quest/shop potion counts update existing moved stack rather than resetting its slot',()=>{
 const bag=create(null,3);bag.move('health',2,7);bag.syncHealth(5);assert.equal(bag.count('health'),5);assert.equal(bag.items.find(i=>i.type==='health').slot,7);
 bag.syncHealth(0);assert.equal(bag.count('health'),0);bag.syncHealth(2);assert.equal(bag.count('health'),2);
});
test('five customizable pages accept the new last slot and persist metadata',()=>{
 const bag=create(null,3);assert.equal(bag.pages.length,5);assert.equal(bag.move('health',4,41),true);assert.equal(bag.move('health',4,42),false);
 assert.equal(bag.customizeTab(4,'Poções','#aa5533'),true);const restored=create(bag.snapshot(),3);
 assert.deepEqual(restored.pages[4],{name:'Poções',color:'#aa5533'});assert.equal(restored.items.find(i=>i.id==='health').slot,41);
 assert.equal(bag.customizeTab(0,'bad','url(test)'),false);bag.toggleLock();assert.equal(bag.customizeTab(0,'locked','#ffffff'),false);
});
test('all 180 legacy stacks migrate from six pages into five without loss or collision',()=>{
 const items=Array.from({length:180},(_,i)=>({id:'item-'+i,type:'mana',tab:Math.floor(i/30),slot:i%30,qty:i+1}));
 const bag=create({version:1,activeTab:5,items},0);assert.equal(bag.items.length,180);assert.equal(new Set(bag.items.map(i=>i.tab+':'+i.slot)).size,180);
 assert.equal(bag.count('mana'),16290);assert.ok(bag.items.every(i=>i.tab<5&&i.slot<42));assert.equal(create(bag.snapshot(),0).items.length,180);
});
test('gem exchanges consume items, return old gems, persist and roll back when storage is full',()=>{
 const bag=create(null,3);bag.add('ruby',2);bag.add('sapphire',1);assert.equal(bag.exchangeGem('ruby','none'),true);assert.equal(bag.count('ruby'),1);assert.equal(bag.exchangeGem('sapphire','ruby'),true);assert.equal(bag.count('ruby'),2);assert.equal(bag.count('sapphire'),0);assert.equal(bag.exchangeGem('none','sapphire'),true);assert.equal(bag.count('sapphire'),1);
 const restored=create(bag.snapshot(),3);assert.equal(restored.count('ruby'),2);restored.toggleLock();assert.equal(restored.exchangeGem('ruby','none'),false);
 const items=Array.from({length:210},(_,i)=>({id:'full-'+i,type:'mana',tab:Math.floor(i/42),slot:i%42,qty:999}));const full=create({version:2,items},0);assert.equal(full.exchangeGem('none','ruby'),false);assert.equal(full.items.length,210);
});

test('starter grant happens once and every piece equips only in its matching slot and persists',()=>{
 const bag=create(null,3);assert.equal(bag.grantStarter(),true);const before=JSON.stringify(bag.snapshot());assert.equal(bag.grantStarter(),false);assert.equal(JSON.stringify(bag.snapshot()),before);
 for(const item of [...bag.items].filter(i=>i.type.startsWith('starter_'))){const slot=require('./mc-inventory.js').ITEMS[item.type].equipmentSlot;assert.equal(bag.equip(item.id,'Anel'),false);assert.equal(bag.equip(item.id,slot),true);assert.equal(bag.equipped[slot],item.type);assert.equal(bag.count(item.type),0);}
 const restored=create(bag.snapshot(),3);assert.equal(Object.keys(restored.equipped).length,6);assert.equal(restored.grantStarter(),false);for(const slot of Object.keys(restored.equipped))assert.equal(restored.unequip(slot),true);assert.equal(restored.items.filter(i=>i.type.startsWith('starter_')).length,6);
});
test('equipment locks, swapping and a full bag never destroy or duplicate pieces',()=>{
 const bag=create(null,3);bag.grantStarter();const helmet=bag.items.find(i=>i.type==='starter_helmet');bag.toggleLock();assert.equal(bag.equip(helmet.id),false);bag.toggleLock();assert.equal(bag.equip(helmet.id),true);bag.add('starter_helmet');const next=bag.items.find(i=>i.type==='starter_helmet');assert.equal(bag.equip(next.id),true);assert.equal(bag.count('starter_helmet'),1);bag.toggleLock();assert.equal(bag.unequip('Capacete'),false);bag.toggleLock();
 assert.equal(bag.unequip('Capacete',0,0),false);assert.equal(bag.unequip('Capacete',3,41),true);assert.equal(bag.items.find(i=>i.tab===3&&i.slot===41).type,'starter_helmet');
 const items=Array.from({length:210},(_,i)=>({id:'full-'+i,type:'mana',tab:Math.floor(i/42),slot:i%42,qty:999}));items[0].type='starter_chest';const full=create({version:2,items,equipped:{Peitoral:'starter_chest'}},0),before=JSON.stringify(full.snapshot());assert.equal(full.unequip('Peitoral'),false);assert.equal(full.equip('full-0'),true);assert.equal(JSON.stringify(full.snapshot()),before);assert.equal(full.grantStarter(),false);assert.equal(JSON.stringify(full.snapshot()),before);
});

test('additional starter pieces migrate once, match their own slots and return without loss',()=>{
 const old=create(null,3);old.grantStarter();const bag=create(old.snapshot(),3);assert.equal(bag.grantExtra(),true);assert.equal(bag.grantExtra(),false);
 const extra=require('./mc-inventory.js').EXTRA;assert.equal(extra.length,6);
 for(const[type,,slot]of extra){const item=bag.items.find(i=>i.type===type);assert.ok(item);assert.equal(bag.equip(item.id,'Capacete'),false);assert.equal(bag.equip(item.id,slot),true);assert.equal(bag.equipped[slot],type);}
 const restored=create(bag.snapshot(),3);assert.equal(restored.grantExtra(),false);for(const[type,,slot]of extra){assert.equal(restored.equipped[slot],type);assert.equal(restored.unequip(slot),true);assert.equal(restored.count(type),1);}
});

test('the missing starter ring is granted once to existing saves and equips only as a ring',()=>{
 const old=create(null,3);old.grantStarter();old.grantExtra();const bag=create(old.snapshot(),3);assert.equal(bag.grantRing(),true);assert.equal(bag.grantRing(),false);const ring=bag.items.find(i=>i.type==='starter_ring');assert.equal(bag.equip(ring.id,'Ombreira'),false);assert.equal(bag.equip(ring.id,'Anel'),true);const saved=create(bag.snapshot(),3);assert.equal(saved.grantRing(),false);assert.equal(saved.equipped.Anel,'starter_ring');assert.equal(saved.unequip('Anel'),true);assert.equal(saved.count('starter_ring'),1);
});
