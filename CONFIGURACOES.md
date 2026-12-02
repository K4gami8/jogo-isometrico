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

Cada habilidade de cada personagem possui dois encaixes independentes. Encaixar consome um item da mochila; remover devolve o item. A troca é cancelada se faltar a nova gema ou espaço para devolver a antiga. Gemas iguais multiplicam seus efeitos (dois rubis: 1,2 × 1,2 = 1,44). Modificações ficam bloqueadas durante o combate.

## Atributos

Agilidade mantém a prioridade na rodada. Espírito usa a chave interna legada `wisdom` para preservar os saves antigos. Destreza e Resistência recebem valores iniciais nos saves que ainda não possuem esses atributos. Os subatributos são recalculados quando atributos ou fórmulas mudam. Recuperações fracionárias de mana acumulam o restante para a rodada seguinte.

Dano à distância e dano técnico estão calculados para futuras habilidades. Os ataques atuais usam corpo a corpo ou magia. Regra de proteção da linha de frente continua aplicada antes de acerto, crítico e defesa.
