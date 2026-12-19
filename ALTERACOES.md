# Alterações

Lista acumulada de todas as versões, da mais nova para a mais antiga.

## 1.7.1 — Botão de limpar filtros também no Agora
- O botão de limpar (no topo) agora também vale para o **horário escolhido** e para as **cápsulas de status** do Por grupo e do Por fluxo. Ele acende quando qualquer um deles está ativo e, ao tocar, volta tudo: horário atual, "Todos" nos dois quadros, Outros fechado e sem filtro de CO/Rede/Produto/Tipo de OS (e, no Painel, a data mais recente, como antes).

## 1.7.0 — Agora: filtro por status e horário escolhido nos dois sentidos
**Por grupo e Por fluxo**
- Cápsulas **Todos · Normal · Em atenção · Crítico**, com a quantidade de cada status. Tocar numa mostra só os itens daquele status (no Por fluxo, todos eles, sem agrupar em Outros); tocar de novo ou em Todos volta para a lista completa.

**Horário escolhido (correção)**
- Antes, ao tocar numa barra anterior, as barras seguintes sumiam e não dava para avançar de novo. Agora elas continuam no gráfico **mais claras, com a mesma cor**, e podem ser tocadas para avançar. A barra do horário atual volta para o agora.
- O intervalo escolhido fica destacado (faixa lilás e "vendo até HH:MM"), e uma linha tracejada clara marca onde está o agora.
- Na tabela, as linhas depois do horário escolhido também ficam claras e tocáveis (a do horário atual leva a marca "agora").

## 1.6.0 — Agora: Por fluxo
**Agora**
- Novo quadro **Por fluxo** com as abas **Defeito, Problema e Solução** e as medidas **Acionamentos, Resolutividade e % Indevido**; sempre começa em **Defeito + Acionamentos**. Cada item é comparado com o **próprio esperado no mesmo horário** (traço) e ganha a cor Normal / Em atenção / Crítico; em Acionamentos, acima do esperado é pior. Item que normalmente não aparece naquele horário vem marcado como **novo**.
- Os 7 primeiros aparecem e o restante fica somado em **Outros** (com o esperado do grupo todo), que abre a lista completa. Não identificado sempre por último; com pouco volume (menos de 20), cinza.
- Tocar num item abre a evolução dele (dias fechados); o filtro de CO, Rede, Produto e Tipo de OS vale no quadro.
- Os dados do Agora agora vêm de um zip só: **SIMULACAO.zip** (com os arquivos SIMULACAO_1 e SIMULACAO_2, já com as colunas DEFEITO, PROBLEMA e SOLUCAO). Os TXT antigos saíram do repositório.

**Correção**
- O app guardava no celular uma cópia nova dos dados do Agora a cada atualização (a cada 3 min), o que ia enchendo a memória do aparelho. Agora esses arquivos não são guardados, e nenhum endereço com parâmetro gera cópia repetida.

## 1.5.0 — Agora vira a página principal e ganha "Por grupo"
**Agora**
- Agora é o **1º botão do menu** (à esquerda) e o app **sempre abre nele**. O botão voltar do celular leva para o Agora e, ali, pergunta se deseja sair.
- Novo quadro **Por grupo** com as abas **CO, Produto, Rede e Tipo de OS** e as medidas **Acionamentos, Resolutividade e % Indevido**; sempre começa em **CO + Acionamentos**. Cada grupo é comparado com o **próprio esperado no mesmo horário** (traço na barra) e a barra fica verde, laranja ou rosa. Em Acionamentos, acima do esperado é pior (até 10% acima = Em atenção; mais = Crítico). Tocar num grupo filtra o app inteiro.
- Para abrir direto em outra página: `?pg=painel`, `?pg=magic` ou `?pg=fluxos` no link.

## 1.4.1 — Agora: escolher o horário, tipos em barras e ícone REC
**Agora**
- **Por tipo** (devido, indevido, improdutivo, indefinido) virou barras horizontais com o **traço do esperado** e as cores Normal / Em atenção / Crítico, como nos outros quadros.
- **Tocar numa barra anterior do gráfico ou numa linha da tabela** mostra a página inteira como estava no fim daquele intervalo (todas as contas recalculadas naquele horário). Um aviso "Vendo até HH:MM" fica no topo com o botão **Voltar para agora**.
- A tabela segue o controle de **15 min / 30 min / 1 hora** e marca o horário escolhido.

**Ícone**
- Ganhou a bolinha de **REC** (vermelha com contorno branco) no canto superior esquerdo, que indica app de monitoramento em tempo real. Ficou à esquerda porque os ramos do ícone ocupam o lado direito.

## 1.4.0 — página Agora (tempo real)
**Agora (nova, 4ª opção do menu)**
- Mostra o dia de hoje até o horário atual comparado com o histórico no **mesmo horário** (pedido: acompanhar em tempo real se o dia está dentro do comportamento esperado).
- **Controles gerais** (valem para todos os gráficos ao mesmo tempo): **Mesmo dia da semana** (mediana das últimas 8 vezes) ou **Dias corridos** (últimos 28 dias); **Por faixa** ou **Acumulado**; **15 min / 30 min / 1 hora**.
- **Acionamentos até agora** com esperado até agora, **projeção do dia**, esperado do dia, quanto falta, gráfico e os 4 tipos (devido, indevido, improdutivo, indefinido) com o esperado.
- Um cartão com gráfico para **Acionamento indevido, Resolutividade, Usabilidade do MagicTool e Centro de Gerência**, com as mesmas cores do app (Normal, Em atenção, Crítico pela mediana do mesmo intervalo). Na resolutividade por faixa aparecem as rechamadas de cada intervalo, para achar os picos.
- A faixa em andamento aparece hachurada e é comparada com a mesma fração de tempo; depois do "agora", o esperado aparece em barras claras.
- Tabela hora a hora (ou a cada 15/30 min) com hoje, esperado, % indevido, usabilidade e CG.
- Os filtros (CO, Rede, Produto, Tipo de OS) são os mesmos do app.
- **Simulação:** enquanto os arquivos são da sexta 11/12, a página usa o horário do relógio como corte, como se fosse hoje. Em produção, usa o horário da foto (coluna CORTE) e busca dados novos a cada 3 minutos.

**Dados**
- Lê `SIMULACAO_1_agora_sexta_11-12.txt` (agora) e `SIMULACAO_2_referencia_antes_de_11-12.txt` (referência), do SELECT `sql_agora/select_nexus_faixas_15min.sql`. Os nomes ficam no início da seção Agora do `app.js` (AG_ARQ e REF_ARQ) e aceitam .txt ou .zip.

## 1.3.3 — quantidade do próprio indicador embaixo das barras
- O número embaixo de cada barra passou a ser a **quantidade do próprio indicador**, e não mais o total (pedido do Fabio): **indevidos** no Acionamento indevido, **resolvidos** na Resolutividade, **acionaram o CG** no Centro de Gerência e **usaram antes de ligar** na Usabilidade do MagicTool.

## 1.3.2 — volume na base dos gráficos
- **Painel:** os gráficos de barra de **Acionamento indevido**, **Resolutividade** e **Acionamento Centro de Gerência** mostram o **volume** embaixo de cada barra, como no PWA Dependência de Campo. O volume é a base da conta: devidos + indevidos no % Indevido; total de acionamentos na Resolutividade e no Centro de Gerência. Uma linha abaixo da legenda explica qual é.
- **MagicTool:** o gráfico da Usabilidade ganhou o mesmo volume (acionamentos elegíveis), por usar o mesmo modelo de gráfico.

## 1.3.1 — abre sempre no Painel
- O app sempre abre na página **Painel** (antes voltava para a última página usada). Continua abrindo na visão por **Mês**.

## 1.3.0 — Acionamento Centro de Gerência
**Painel**
- Novo cartão **Acionamento Centro de Gerência**, no mesmo padrão de Acionamento indevido e Resolutividade: % de atendimentos em que o operador acionou o CG (ID_GPS preenchido) sobre o total, situação pela mediana dos demais períodos, gráfico por período e totais (pedido: acompanhar quantos atendimentos precisaram do Centro de Gerência).
- Quanto **maior**, pior: até 10% acima da mediana é Em atenção; muito acima, **Crítico**.

**Dados**
- O SELECT ganhou a coluna **CG** (quantos atendimentos da linha acionaram o Centro de Gerência). O `data.zip` foi trocado pela extração nova (`data2.zip`, que já tem a coluna). Se um arquivo vier sem a coluna CG, o app abre normalmente e só não mostra o cartão.

## 1.2.7 — Fluxos: verde no lugar do azul
- **Fluxos:** o que **caiu** em relação à mediana passa a aparecer em **verde** (nosso #99CC33) em vez de azul: aba "Caíram" dos desvios, percentuais e variações da árvore, gráfico e legenda da evolução do fluxo. O que subiu continua rosa.

## 1.2.6 — representatividade em "Quem define o acionamento"
- **MagicTool › Quem define o acionamento:** ao lado do nome de cada cartão (Fluxos elegíveis e Sem Funcionalidade) aparece o **percentual do total de acionamentos** que ele representa no período; os dois somam 100% (pedido: saber quanto cada um pesa em volume).

## 1.2.5 — ordem dos botões
- **Painel › Por grupo e Por fluxo:** os botões agora seguem a ordem **Acionamentos, Resolutividade, % Indevido**, e o app sempre abre com **Acionamentos** selecionado.

## 1.2.4 — Como o técnico usou
- **MagicTool › Como o técnico usou:** as situações (usou antes de ligar, não usou, não aguardou o tempo mínimo etc.) agora aparecem do **maior volume para o menor**, no período e filtros escolhidos. Cada uma mantém a sua cor.

## 1.2.3 — Não identificado sempre por último
- Em todas as listas, **Não identificado** fica sempre por último, mesmo quando o número dele é maior: Por grupo, opções dos filtros, Por funcionalidade e árvore de Fluxos. No quadro Por fluxo ele vai para dentro de **Outros** (e é o último ao abrir), porque o Outros continua sendo a última linha.

## 1.2.2 — botão voltar do celular
- O **voltar** do celular não fecha mais o app de uma vez (pedido: muitas vezes só se quer fechar o que está aberto). Agora ele, nesta ordem: fecha a janela aberta (calendário, evolução do fluxo, imagem de compartilhar), fecha a lista de opções de um filtro, volta para o Painel e, só no último caso, **pergunta se deseja sair** (Ficar / Sair).

## 1.2.1 — Outros e ordem da resolutividade
- Os itens que abrem dentro de **Outros** (quadro Por fluxo) aparecem mais claros e recuados, para deixar claro que o Outros é o total deles.
- **Resolutividade**, tanto no Por grupo quanto no Por fluxo, agora ordena da **maior para a menor**. O **Outros** continua sempre por último, mesmo com resolutividade maior.

## 1.2.0 — quadro "Por fluxo" no Painel
**Painel**
- Novo quadro **Por fluxo**, no mesmo estilo do "Por grupo": abas **Defeito / Problema / Solução** e botões **% Indevido / Resolutividade / Acionamentos** (pedido: ver os fluxos de atendimento já na primeira tela).
- Como são muitos itens, aparecem só os **7 primeiros**; o restante fica somado em **Outros**. Tocar em Outros abre a lista completa (e "Recolher os outros" fecha).
- Em % Indevido e Resolutividade, itens com menos de 20 acionamentos vão para o fim da lista, para não colocar no topo um 100% de 1 acionamento.
- Tocar num item abre a evolução dele no período.

**Fluxos**
- O "indev." da árvore e da evolução passou a seguir a mesma conta do resto do app: indevidos ÷ (devidos + indevidos). Antes dividia pelo total, incluindo improdutivos e indefinidos.

## 1.1.3 — abre no Mês
- O app sempre abre na visão por **Mês**, no mês mais recente (pedido: o foco é o resultado mensal; os dias variam muito). Dia e Semana continuam disponíveis no seletor do topo.

## 1.1.2 — ícone novo
- Ícone trocado pela **árvore do fluxo com ramos coloridos**: um ponto de partida que se abre em três caminhos, terminando em ✓ verde, ! laranja e ✕ rosa (pedido: ícone mais ligado a fluxo e com mais cores). A imagem de prévia ao compartilhar o link também foi atualizada.

## 1.1.1 — CO
- Valor de CO que não é sigla (ex.: "JUAZEIRO DO NORTE", que é falha de cadastro) passa a contar como **Não identificado**, junto com os vazios e NONE.

## 1.1.0 — filtro por dia da semana
**Geral (visão por Dia, nas três páginas)**
- Novo seletor ao lado da data: **Todos os dias / Só segundas … Só domingos**, igual ao do PWA Dependência de Campo (pedido: comparar só os mesmos dias da semana, já que domingo e segunda têm volumes muito diferentes).
- Com o filtro ligado, a data, as setas, o calendário, os gráficos e a tabela mostram só aquele dia da semana; a variação passa a ser contra o mesmo dia da semana anterior e a cor compara com a mediana das demais segundas (terças etc.). Nos desvios de fluxo, a comparação também é só com o mesmo dia da semana.
- Ao ligar o filtro, a data fica no dia escolhido (ou no mais próximo antes dele). Trocar para Semana ou Mês, ou tocar em Limpar filtros, tira o filtro.

## 1.0.0 — primeira versão
**Geral**
- App novo no modelo do PWA Dependência de Campo: Dia, Semana e Mês, data navegável (‹ ›, calendário, arrastar o cartão, setas do teclado) e filtros de CO, Rede, Produto e Tipo de OS que valem para o app inteiro.
- Dados por `data.zip`, porque o envio pelo GitHub aceita só até 25 MB. Se o arquivo vier com erro ou sem internet, o app mostra os últimos dados válidos guardados no aparelho.
- Faixa "Dados atualizados" com o detalhe da base e os avisos (inclui aviso quando o log do MagicTool de um dia parece não ter sido carregado).
- Botão para compartilhar a imagem da página e prévia com imagem ao compartilhar o link.

**Painel**
- Acionamentos do CO separados em Devido, Indevido, Improdutivo e Indefinido, com o gráfico por período (pedido: acompanhar os acionamentos).
- % Indevido e Resolutividade com situação pela mediana dos demais períodos (pedido: resolutividade e progresso diário, semanal e mensal).
- Comparação por grupo (CO, Produto, Rede, Tipo de OS) e tabela de períodos.

**MagicTool**
- Usabilidade só nos fluxos elegíveis, como o técnico usou a ferramenta e usabilidade por funcionalidade (pedido: o técnico deve tentar a ferramenta antes de acionar o CO).
- Cartão "Quem define o acionamento": regra do MagicTool nos elegíveis × classificação do atendente nos fluxos Sem Funcionalidade.

**Fluxos**
- Desvios: fluxos Defeito › Problema › Solução que subiram ou caíram em relação à mediana (pedido: mostrar as variações para achar possíveis desvios).
- Árvore Defeito › Problema › Solução com participação, mediana, resolutividade e % indevido, e evolução de cada fluxo.
