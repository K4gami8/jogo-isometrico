# Projeto Alpha — jogo 2D isométrico

**Cliente moderno MC:** abra [mc.html](mc.html) para testar dois mapas originais com obstáculos, NPC, cogumelos, missão, bolsa, progressão e save local. Instruções, arquitetura e limites da migração em [MC_CLIENT.md](MC_CLIENT.md). O Alpha original permanece nesta página.

Protótipo em HTML, CSS e JavaScript, sem dependências de execução. Os aliados usam sprites de teste extraídos da pasta MC fornecida pelo usuário; os monstros permanecem retangulares.

## Visuais de personagem para teste

O Aventureiro usa o personagem masculino e o ajudante usa o feminino. Ambos têm repouso, caminhada em oito direções e animações na arena. Em **Atributos → Visual do Aventureiro** e **Ajudante → Visual do ajudante**, alterne entre os dois modelos e o retângulo original. Se um atlas não carregar, o retângulo é usado automaticamente.

O renderer mantém os pés ancorados no mesmo ponto do terreno, inclusive ao andar, atacar e retornar. A conversão e a origem dos arquivos estão documentadas em `assets/mc-test/README.md`. As artes de terceiros não são cobertas pela licença do servidor de origem.

## Jogar

Abra `index.html` no navegador ou execute `node server.cjs` e acesse http://localhost:8000.

- Clique no chão para caminhar; Esc interrompe a caminhada.
- Cada clique válido cria quatro setas verdes curvas. Elas fazem uma única trajetória parabólica em direção ao círculo central, no plano isométrico, e desaparecem após 0,9 segundo, mesmo durante a caminhada.
- R ou Descansar retorna ao centro e recupera vida e mana de todo o grupo, fora de combate.
- O cenário ocupa a janela; o botão ⛶ solicita tela cheia real quando disponível.
- O mapa tem 24 × 24 unidades e três zonas vermelhas. Nelas, cada unidade percorrida tem 22% de chance de encontro. Ficar parado não gera encontros. Após uma batalha, há três unidades de proteção.

## Atributos

Abra Atributos no canto inferior direito. Os botões − e + permitem ajustar livremente os valores de 1 a 99 fora de combate, sem limite de pontos neste protótipo.

| Atributo | Inicial | Regra |
| --- | --- | --- |
| Agilidade | 6 | 1 ponto = 1 velocidade |
| Força | 5 | 1 ponto = 3 dano físico |
| Vitalidade | 12 | 1 ponto = 10 vida |
| Inteligência | 8 | 1 ponto = 3 dano mágico |
| Sabedoria | 6 | 1 ponto = 10 mana |

Alterar Vitalidade ou Sabedoria altera a reserva e ajusta o recurso atual pela diferença, preservando o dano ou a mana já gasta. Os ajustes não ressuscitam um aliado caído; descanse para recuperá-lo.

## Ajudante e formação

O menu Ajudante permite ativar/desativar o acompanhante, editar seus cinco atributos e colocá-lo à frente ou atrás. Ele começa com os mesmos valores do personagem, em uma cópia independente. As configurações ficam bloqueadas durante o combate.

Quem estiver vivo na frente protege todos os aliados da mesma linha atrás dele. A regra bloqueia qualquer ataque, inclusive mágico, e vale também para monstros. Os encontros têm um goblin guarda na frente (60 PV) e um batedor atrás (50 PV). Quando a frente cai, a retaguarda fica exposta.

A derrota ocorre quando todos os aliados caem. Se o personagem cair e o ajudante sobreviver, o ajudante continua lutando; após vencer, o grupo retorna ao centro para recuperar o personagem.

## Escolher antes de atacar

### Aba Habilidades

Abra **Habilidades** no menu inferior direito e selecione **Aventureiro** ou **Ajudante**. Cada um tem níveis, gemas e modo de disparo independentes. Neste protótipo, subir de nível é gratuito: as três ações começam no nível 1 e chegam ao 10; cada nível extra acrescenta 15% do dano base. O custo de mana não aumenta com o nível. As melhorias acompanham alterações posteriores nos atributos.

Cada ação tem um espaço de gema. O menu permite equipar, substituir ou remover sem acumular bônus: **Rubi** dá +20% de dano; **Safira** reduz o custo de mana em 25%; **Esmeralda** dá +10% de dano e reduz mana em 10%. Dano e custo são arredondados para cima. Mana zero permanece zero. Níveis e gemas só mudam fora de combate; o modo de disparo pode mudar durante a fase de escolha.

**Disparo rápido ligado** mantém o comportamento atual: selecionar uma ação já a prepara contra o primeiro alvo permitido. **Desligado** exige selecionar uma habilidade na barra e clicar no inimigo; até o clique, não há confirmação nem gasto de mana. Escolher outra habilidade troca a seleção; Esc ou × cancela. A seleção é limpa ao passar para o outro aliado. Alvos protegidos continuam bloqueados nos dois modos. Mesmo com disparo rápido, os ataques da rodada só começam depois das escolhas dos aliados.

Configurações e melhorias são temporárias e reiniciam ao recarregar a página.

Nenhum inimigo ataca ao entrar na arena. Primeiro escolha a ação do personagem e depois a do ajudante, se estiver presente e vivo. Só após todas as escolhas a rodada inteira é executada em ordem decrescente de Agilidade. Empates favorecem os aliados; entre aliados empatados, o personagem age antes.

Um ator que cair antes da própria ação não ataca nem gasta mana. Se o alvo planejado já tiver caído, a ação busca o próximo alvo permitido pela formação. A vitória interrompe as ações restantes.

| Ator | Ação | Dano | Mana |
| --- | --- | --- | --- |
| Ambos | Ataque básico | Força × 3 | 0 |
| Personagem | Golpe poderoso | ⌈dano físico × 1,6⌉ | 8 |
| Personagem | Faísca arcana | Inteligência × 3 | 10 |
| Ajudante | Golpe guardião | ⌈dano físico × 1,6⌉ | 8 |
| Ajudante | Pulso arcano | ⌈dano mágico × 1,25⌉ | 12 |

Clique no inimigo permitido para preparar um ataque básico. Use os botões ou as teclas 1 (básico), 2 (habilidade física), 3 (habilidade mágica). As habilidades usam o alvo permitido da frente.

Cada atacante caminha até a distância de contato do alvo, executa o golpe e retorna à própria posição. A vida muda no impacto e os comandos ficam bloqueados durante toda a sequência. A preferência de movimento reduzido simplifica as animações.

## Estrutura e testes

- `movement.js`: limites, conversão de clique com câmera e trajeto de ataque.
- `combat.js`: atributos, habilidades, formação, escolha de ações e execução das rodadas.
- `game.js`: câmera, canvas, HUD, entrada, animações e integração.
- `index.html` e `style.css`: interface sobre o mundo.
- `combat.test.cjs` e `game.test.cjs`: regras e fluxo integrado.

Execute `node --test combat.test.cjs game.test.cjs sprites.test.cjs`.

Não há persistência, multiplayer, inventário ou progressão de níveis. Recarregar reinicia os ajustes e os recursos.

## Instalação no navegador

O manifesto e o service worker preparam uma PWA. Em HTTPS ou localhost, navegadores compatíveis oferecem instalação e cache offline após a primeira carga. Abrir por file:// permite jogar, mas não ativa essas funções. Não há instalador .exe. Incremente a versão do cache em `sw.js` ao publicar alterações.

## Referências

- [PokéBonk](https://pokebonk.com/) e [notas do aplicativo oficial](https://github.com/CharcherGit/pokebonk-app/releases): distribuição de uma base de jogo web.
- [Tales of Solaria](https://talesofsolaria.co.uk/games/): RPGs de navegador; não foi confirmado se corresponde à referência mencionada como Contos de Solaria.
- Magic Campus: referências visuais fornecidas pelo usuário para a disposição da interface e da arena. Sem copiar sprites ou artes.
