# Projeto Alpha — jogo 2D isométrico

Abra `index.html` em um navegador moderno. Não há dependências nem instalação.

## Controles

- **Clique esquerdo ou toque no terreno:** caminhar até o destino; um novo clique muda o trajeto.
- **Esc:** parar.
- **R:** reposicionar no centro.
- Cliques fora do terreno são ignorados.

## Estrutura

- `index.html`: interface e canvas.
- `style.css`: apresentação responsiva.
- `movement.js`: estado inicial, velocidade e colisão com as bordas do terreno.
- `game.js`: projeção isométrica, desenho, entrada e loop de animação.

O terreno possui 12 × 12 unidades, com projeção isométrica 2:1. O personagem é um retângulo, sem sprites ou recursos externos. O clique passa pela projeção inversa para obter o destino no terreno. A movimentação usa o tempo entre quadros, mantém velocidade uniforme e para no destino sem ultrapassá-lo. As bordas possuem margem de colisão. Como não há obstáculos, o percurso é uma linha reta; A* pode ser adicionado quando o mapa tiver obstáculos.

Este esqueleto contempla apenas movimentação e limites: não inclui combate, inventário, rede ou persistência. As referências Magic Campus e Contos de Solaria orientam o formato de exploração isométrica.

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
