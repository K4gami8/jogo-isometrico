/* Browser port of MC panel composition, read-only sources:
 * docs/client/view/view/compDragable/{QuestPanel,CharactorPanel,SkillManager}.as.
 * Original bitmap skins have not yet been decoded; this module ports composition only.
 * Original account/server systems are intentionally not simulated here.
 */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
  function tabs(panel,names,existing,kind){
    if(!panel)return;
    panel.classList.add('mc-original-panel',kind);
    const title=panel.querySelector('.panel-title');
    const body=element('div','mc-original-body');
    for(const node of [...panel.children])if(node!==title)body.append(node);
    const bar=element('div','mc-original-tabs');bar.setAttribute('role','tablist');
    const pages=names.map((name,i)=>{
      const button=element('button','',name),page=element('div','mc-original-page');
      button.type='button';button.setAttribute('role','tab');button.id=kind+'-tab-'+i;page.id=kind+'-page-'+i;
      button.setAttribute('aria-controls',page.id);page.setAttribute('role','tabpanel');page.setAttribute('aria-labelledby',button.id);
      if(i===existing)page.append(body);else page.append(element('p','mc-port-note','Esta seção pertence à interface original do MC. Seu novo sistema ainda será implementado.'));
      button.addEventListener('click',()=>{for(let j=0;j<pages.length;j++){pages[j].page.hidden=j!==i;pages[j].button.setAttribute('aria-selected',String(j===i));}});
      button.setAttribute('aria-selected',String(i===existing));page.hidden=i!==existing;bar.append(button);panel.append(page);return{button,page};
    });
    if(title)title.after(bar);else panel.prepend(bar);
    return pages;
  }
  const character=tabs($('attributes-panel'),['Equipamentos','Atributos'],1,'mc-character-window');
  if(character){
    $('attributes-panel').querySelector('h2').textContent='Personagem';
    const equipment=character[0].page;equipment.replaceChildren(element('div','mc-character-silhouette','Aventureiro'),element('p','mc-port-note','Equipamentos do personagem: área original reservada. Os itens e seus efeitos serão reconstruídos para o novo jogo.'));
  }
  tabs($('skills-panel'),['Ativas','Passivas','Casamento','Treino','Guilda','Arma mágica','Profissões'],0,'mc-skills-window');
  const quest=$('quests-panel');
  if(quest){
    quest.classList.add('mc-original-panel','mc-quest-window');
    const card=quest.querySelector('.journal-card');
    if(card){const split=element('div','mc-quest-split'),list=element('aside','mc-quest-list'),detail=element('div','mc-quest-detail');
      list.append(element('strong','','Missões aceitas'),element('button','mc-selected-quest','Primeira expedição'));
      list.querySelector('button').type='button';list.querySelector('button').addEventListener('click',()=>card.scrollIntoView({block:'nearest'}));
      card.replaceWith(split);detail.append(card);split.append(list,detail);
    }
  }
  const bag=$('inventory-panel');if(bag){bag.classList.add('mc-original-panel','mc-bag-window');const note=element('p','mc-port-note','Bolsa do novo jogo · consumíveis disponíveis para teste. Categorias e equipamentos originais serão transportados progressivamente.');bag.append(note);}
})();

