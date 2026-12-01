# Cliente moderno MC — primeira área jogável

Abra `mc.html` ou acesse https://k4gami8.github.io/jogo-isometrico/mc.html. O protótipo Alpha continua em `index.html`.

## Testar

1. Clique em **Guia**. O personagem caminha até a posição original do NPC inicial e abre a conversa.
2. Aceite a missão. O Guia também recupera o grupo e vende poções por 15 moedas.
3. Use **Explorar arredores** para trocar de mapa. Clique no chão para caminhar ou em um cogumelo para se aproximar e iniciar uma batalha. Caminhar nos arredores também gera encontros (22% por 100 pixels percorridos).
4. Escolha a ação do Aventureiro e do ajudante antes da resolução por Agilidade. Ataques básicos, físicos e mágicos mantêm animações e proteção de formação.
5. Cada vitória dá 20 moedas e 30 EXP. Duas batalhas satisfazem a missão de 3 cogumelos. Volte ao Guia e receba 60 moedas, 60 EXP e duas poções. A recompensa só pode ser recebida uma vez.
6. A Bolsa permite usar poções fora de combate. Atributos, habilidades, gemas, ajudante e visuais continuam ajustáveis.

Progresso salvo automaticamente fora de combate no navegador (`mc-modern-save-v1`). Inclui posição, mapa, recursos, atributos, habilidades, gemas, formação, missão e inventário. Recarregar durante combate retorna ao último estado de exploração salvo. Não há sincronização entre dispositivos; limpar os dados do navegador remove o progresso. A interface avisa quando o armazenamento está indisponível.

## O que foi transportado

- JPGs originais dos mapas 1 e 2: Vila de Xuất Vân e Arredores.
- Máscaras originais de movimento extraídas dos SWFs como bitmaps binários. A navegação usa uma grade conservadora de 20 pixels com A*, incluindo bloqueio de diagonais que atravessariam paredes.
- Personagens masculino/feminino, NPC inicial e cogumelo em PNGs com transparência e sequências originais, sem executar ActionScript.
- Posição original do NPC inicial: ID 240, mapa 1, coordenadas 275/1052. Pontos de chegada dos mapas obtidos dos dados de origem.

As missões, recompensas, loja, progressão e regras de combate desta primeira versão são um ciclo local de teste; não representam uma migração completa das regras originais. As inscrições vietnamitas fazem parte das imagens originais dos mapas.

## Arquitetura e limites atuais

- `mc-world.js`: cena, projeção nativa dos mapas, câmera, A* e caminhada.
- `mc-session.js`: estado de sessão, validação de saves, missão, moedas, EXP e consumíveis.
- `mc-game.js`: interface e composição da exploração e do combate.
- `combat.js`, `sprites.js`, `movement.js`: módulos compartilhados com o protótipo Alpha.
- `assets/mc-world/scenes.js`: catálogo e máscaras convertidas; `sprites.js`: metadados extras.

Esta versão é um cliente web local, sem login ou multiplayer. Ainda não se conecta ao backend Go/RTMPE do MC Main. O navegador não usa diretamente a conexão Flash; a próxima etapa de integração requer uma interface HTTP/WebSocket no servidor e uma camada de acesso ao servidor no cliente. Banco, contas, missões e inventários antigos não são modificados por este cliente.

Próximas etapas da migração: integrar autenticação/seleção de personagem, cenas e presença; transportar inventário e equipamentos; substituir o combate local por comandos e resultados do servidor; transportar missões, pets e demais catálogos. Importar todos os arquivos de arte não implementa automaticamente esses sistemas. O empacotamento desktop pode usar a mesma base web; nenhum instalador foi gerado nesta etapa.

## Reproduzir a importação

Com Python e Pillow disponíveis, execute `python tools/extract_mc.py CAMINHO_MCGAME` e `python tools/import_mc_world.py CAMINHO_MCGAME`. A origem é lida sem alterações. Os importadores não executam Flash. Veja `assets/mc-world/README.md` para os identificadores de origem.

Execute `node --test combat.test.cjs game.test.cjs sprites.test.cjs mc.test.cjs`. Os testes cobrem combate, navegação nos mapas reais, ciclo de missão, recompensas, persistência e fluxo completo da interface.
