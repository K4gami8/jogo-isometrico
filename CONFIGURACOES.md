# Configurações do protótipo

Abra a engrenagem da barra superior. As regras são locais ao navegador: não existe servidor compartilhado nesta versão. As alterações são permitidas fora de combate e ficam salvas ao clicar em **Salvar regras**.

- **Encerrar combate automaticamente** liga/desliga a saída automática. Desligado, use **Continuar explorando** no resultado.
- **Espera no resultado** aceita de 0 a 30 segundos, após a última animação.
- **Encontros ao caminhar**, chance e distância controlam os encontros aleatórios. Clicar diretamente em um monstro continua iniciando uma batalha.
- **Duração do ataque** controla a animação base; Espírito pode acelerar magias.
- **Fórmulas dos atributos** contém os valores por ponto de STR, DEX, INT, VIT, END e SPI, além de acerto e dano crítico base.
- **Aplicar acerto, crítico, defesas e regeneração** permite comparar o combate avançado com o modelo de dano direto.
- **Exportar / importar regras** usa somente as opções conhecidas; números são limitados às faixas válidas.
- **Aparência** reúne os visuais do aventureiro e do ajudante.
- **Receber gemas de teste** adiciona três rubis, três safiras e três esmeraldas à mochila, respeitando espaço e cadeado.

## Gemas

Cada habilidade de cada personagem possui dois encaixes independentes. Encaixar transfere um item da mochila para o encaixe; remover devolve o item. A troca é cancelada se faltar a nova gema ou espaço para devolver a antiga. Gemas iguais multiplicam seus efeitos (dois rubis: 1,5 × 1,5 = 2,25). Modificações ficam bloqueadas durante o combate.

## Atributos

Agilidade mantém a prioridade na rodada. Espírito usa a chave interna legada `wisdom` para preservar os saves antigos. Destreza e Resistência recebem valores iniciais nos saves que ainda não possuem esses atributos. Os subatributos são recalculados quando atributos ou fórmulas mudam. Recuperações fracionárias de mana acumulam o restante para a rodada seguinte.

Dano à distância e dano técnico estão calculados para futuras habilidades. Os ataques atuais usam corpo a corpo ou magia. Regra de proteção da linha de frente continua aplicada antes de acerto, crítico e defesa.

## Formação e gemas · revisão 8.6

A configuração **Inimigos por encontro** permite testar de 1 a 10 unidades. As cinco primeiras ocupam a frente; as próximas cinco ficam atrás nas mesmas colunas. Apenas a frente viva da mesma coluna protege a retaguarda. Safira respeita essa proteção e escolhe um alvo vivo lateral adjacente na mesma fileira.

O ataque básico é feito ao clicar no inimigo quando não há uma habilidade manual selecionada. Ele não ocupa a barra nem um cartão no grimório. Gemas antigas do ataque básico são devolvidas à mochila quando houver espaço e ela estiver desbloqueada.

Arraste uma gema da mochila para um dos dois encaixes da habilidade. O item é transferido para o encaixe, permanece lá entre usos e pode ser retirado por clique no encaixe. O uso da habilidade não gasta gemas adicionais.

- Rubi: dano × 1,5. Dois rubis multiplicam os bônus (× 2,25).
- Safira: uma unidade lateral adicional, sem ignorar proteção. Duas safiras não acrescentam um segundo alvo lateral.
- Esmeralda: repete a ativação a 50% do dano, sem cobrar mana de novo. Duas esmeraldas não geram repetições extras. Se o alvo cair, a repetição escolhe outro alvo permitido.
- Safira + Esmeralda: a segunda ativação também pode atingir um alvo lateral, com metade do dano.

As recompensas monetárias permanecem por encontro; o progresso da missão usa a quantidade de inimigos do encontro.

## Revisão 8.7

A formação mantém cinco posições por fila, agora em duas diagonais isométricas paralelas. A proteção continua por coluna. Faísca arcana e outras magias são conjuradas sem deslocamento; ataques físicos continuam chegando ao alvo. Descrições de itens e runas ficam disponíveis ao passar o mouse ou focar o item pelo teclado. A mochila usa novamente o mesmo tema jade e ouro das outras janelas.

### Revisão 8.8.0
Inimigos recebem contorno ao passar o mouse, formação com mais espaço e aliados próximos. Fugir durante a escolha encerra a luta sem recompensas; fica bloqueado durante os ataques. Cada habilidade aceita duas gemas diferentes, combinando dano, área e repetição. Personagem usa uma grade de equipamentos com silhuetas e atributos ao lado dos valores derivados.

### Prévia 8.9.0 — arte aguardando aprovação
Conjunto inicial de seis peças sem bônus: capacete, peitoral, cinto, calças, botas e espada. Recebido uma única vez quando há espaço na mochila. Duplo clique ou botão Equipar faz equipamento rápido. Arraste ao slot correspondente; clique no equipado ou arraste a um espaço vazio para devolver à mochila. Cadeado e combate bloqueiam trocas. As abas permanecem abertas durante caminhadas. A versão está somente local até aprovação da arte pelo usuário.


### Prévia 8.9.1 — complementos aguardando aprovação
Colar, ombreira, bracelete, pulseira, asa e luva de coleta foram criados usando os ícones correspondentes do mc-main como referência. Mantêm os mesmos controles e salvamento dos demais equipamentos. Nos slots ocupados, nome e silhueta ficam ocultos; voltam ao desequipar. As artes continuam somente locais até aprovação.


### Prévia 8.9.2 — anel e poções
As artes dos dois conjuntos anteriores foram aprovadas pelo usuário. Anel e ombreira trocaram de posição na grade, preservando os itens e slots lógicos. O anel inicial é recebido uma única vez. Novo atlas com anel, poção de vida e poção de mana aguarda aprovação; os efeitos das poções continuam os mesmos.


### Publicação 8.9.2 aprovada
Todas as artes dos equipamentos e das duas poções foram aprovadas pelo usuário para publicação. Controles: arraste para o slot correspondente, duplo clique ou botão Equipar para equipamento rápido; clique no item equipado ou arraste a um espaço vazio da mochila para retirar. Nenhum bônus de atributo foi atribuído às peças de teste.
