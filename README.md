# Projeto Alpha — jogo 2D isométrico

## Interface de jogo

O cenário ocupa toda a janela, com câmera acompanhando o personagem. Vida e mana ficam no canto superior esquerdo; mapa e tela cheia no superior direito; registro no inferior esquerdo; descanso e atributos no inferior direito. O botão ⛶ solicita tela cheia real quando o navegador permite.

O clique cria quatro setas verdes animadas apontando para o destino. As setas usam os mesmos eixos e a mesma projeção 2:1 do chão, acompanhando a câmera até o personagem chegar. A preferência de movimento reduzido do sistema simplifica as animações.

Os encontros abrem uma arena no próprio cenário: goblin à esquerda, aventureiro à direita, barras sobre as posições e ações na parte inferior. Ataques físicos têm avanço e retorno, a Faísca tem um projétil e o dano aparece sobre o alvo. Os comandos ficam bloqueados durante a sequência de ações. As regras de atributos e iniciativa permanecem as mesmas. Clique no goblin, use os botões ou as teclas **1** (básico) e **2** (Faísca).

Abra `index.html` em um navegador moderno. Não há dependências nem instalação.

## Controles

- **Clique esquerdo ou toque no terreno:** caminhar até o destino; um novo clique muda o trajeto.
- **Esc:** parar.
- **R / Descansar no centro:** retornar ao centro e recuperar vida e mana fora de combate.
- Cliques fora do terreno são ignorados.

## Estrutura

- `index.html`: interface e canvas.
- `style.css`: apresentação responsiva.
- `movement.js`: estado inicial, velocidade e colisão com as bordas do terreno.
- `game.js`: projeção isométrica, desenho, entrada e loop de animação.

O terreno possui 24 × 24 unidades, com projeção isométrica 2:1. O personagem é um retângulo, sem sprites ou recursos externos. O clique passa pela projeção inversa para obter o destino no terreno. A movimentação usa o tempo entre quadros, mantém velocidade uniforme e para no destino sem ultrapassá-lo. As bordas possuem margem de colisão. Como não há obstáculos, o percurso é uma linha reta; A* pode ser adicionado quando o mapa tiver obstáculos.

## Encontros, atributos e combate

Três zonas vermelhas têm 22% de chance de encontro com um goblin a cada unidade percorrida dentro delas. Ficar parado não gera encontros. Após um combate, há três unidades de deslocamento de proteção. O centro é seguro.

Abra **Atributos** na barra inferior direita para consultar os valores iniciais e os resultados:

| Atributo | Valor inicial | Regra |
| --- | --- | --- |
| Agilidade | 6 | 1 ponto = 1 de velocidade |
| Força | 5 | 1 ponto = 3 de dano físico |
| Vitalidade | 12 | 1 ponto = 10 de vida |
| Inteligência | 8 | 1 ponto = 3 de dano mágico |
| Sabedoria | 6 | 1 ponto = 10 de mana |

Os atributos ainda são fixos; não há níveis ou distribuição de pontos. O personagem começa com 120 de vida e 60 de mana. O goblin tem 60 de vida, 12 de dano físico e velocidade de 4 a 8.

Em cada rodada, quem tem mais velocidade age primeiro. Empates favorecem o jogador. Clique no goblin ou em **Ataque básico** para causar dano físico. **Faísca arcana** causa 24 de dano mágico e custa 10 de mana; mana insuficiente desabilita a habilidade sem consumir turno. O inimigo age automaticamente na sua vez. Um golpe fatal encerra a luta antes de outra ação. Movimento, descanso e retorno ao centro ficam bloqueados durante a luta.

Depois da vitória, continue explorando com os recursos restantes ou descanse no centro. Na derrota, retorne ao centro com vida e mana restauradas. Os combatentes continuam representados por retângulos. Não há inventário, rede ou persistência.

`combat.js` concentra as regras. Para executar os testes:

```powershell
node --test combat.test.cjs game.test.cjs
```

## Instalação pelo navegador

O manifesto e o service worker preparam o projeto como PWA. Hospede em HTTPS ou use localhost para habilitar cache offline após a primeira carga e instalação pelo menu de um navegador compatível. A oferta de instalação varia por navegador. Abrir por `file://` permite jogar, mas não ativa instalação ou cache offline. Não há instalador `.exe` nesta versão. O ícone SVG contém apenas o retângulo do personagem.

Para servir localmente, com Node.js instalado:

```powershell
node server.cjs
```

Abra http://localhost:8000. Ao publicar alterações, incremente a versão do cache em `sw.js`.

## Referências pesquisadas

- [PokéBonk oficial](https://pokebonk.com/): jogo de navegador que requer JavaScript e WebGL.
- [Aplicativo oficial do PokéBonk](https://github.com/CharcherGit/pokebonk-app/releases): as notas do autor informam que o aplicativo carrega o jogo de pokebonk.com com a mesma conta e progresso. A base web é compartilhada pela distribuição em aplicativo.
- [Tales of Solaria](https://talesofsolaria.co.uk/games/): o site do autor apresenta RPGs que rodam no navegador. Não foi possível confirmar que esse é o mesmo projeto referido como Contos de Solaria, nem confirmar a ferramenta usada para desenvolver ambas as referências.

Este protótipo usa Canvas 2D, sem engine ou dependências. Uma distribuição desktop futura pode empacotar a base web em Electron ou Tauri; a PWA atual permite instalação pelo próprio navegador.
