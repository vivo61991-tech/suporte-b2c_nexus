# Suporte B2C Nexus (PWA)

Painel dos acionamentos do Suporte B2C Nexus por **Dia**, **Semana** e **Mês**, no mesmo modelo do PWA Dependência de Campo. Os dados vêm da view materializada `VM_ANALYT_NEXUS_CENTRAL` (IPTBM), pelo SELECT `select_pwa_suporte_nexus_dia_mes.sql`.

Endereço (depois de ligar o GitHub Pages em *Settings › Pages › main / root*): https://vivo61991-tech.github.io/suporte-b2c_nexus/

## Atualizar os dados
1. Rode o `select_pwa_suporte_nexus_dia_mes.sql` no SQL Developer e exporte em **TXT separado por tabulação**, com o cabeçalho na 1ª linha.
2. Dê ao arquivo o nome `data.txt` e compacte só ele como `data.zip` (o arquivo solto dentro do zip, sem pasta).
3. Substitua o `data.zip` no repositório.

Quem abrir o app recebe os dados novos. Se o arquivo tiver erro, o app **não usa o arquivo** e continua mostrando os últimos dados válidos, guardados no aparelho (que também servem para abrir sem internet).

A data pode vir como dia/mês/ano ou mês/dia/ano: o app descobre sozinho (nas linhas de MES o dia é sempre 1).

## Colunas
- **Obrigatórias:** `PERIODO` (DATA ou MES), `DATA`, `QUANTIDADE_DIAS`, `DEFEITO`, `PROBLEMA`, `SOLUCAO`, `FUNCIONALIDADE`, `FUNCIONALIDADE_MAGIC`, `TIPO`, `RESOLUCAO`, `QTD_ATENDIMENTOS`.
- **Filtros:** `CO`, `REDE`, `PRODUTO`, `TIPO_OS`.
- **Opcional:** `CG` (inteiro entre 0 e QTD_ATENDIMENTOS). Sem ela, o cartão do Centro de Gerência não aparece.
- Valores escritos de jeitos diferentes viram um só (ex.: `DEFEITO` e `Defeito`). Vazio, `null` e `NONE` aparecem como **Não identificado**. No CO, o que não for sigla (ex.: nome de cidade, falha de cadastro) também entra em Não identificado.

## Indicadores
| Indicador | Conta | Melhor quando |
|---|---|---|
| Acionamentos | soma de `QTD_ATENDIMENTOS`, separada em Devido, Indevido, Improdutivo e Indefinido (`TIPO`) | — |
| % Indevido | indevidos ÷ (devidos + indevidos). Improdutivo e indefinido ficam fora | menor |
| Resolutividade | `RESOLUCAO` = Resolvido ÷ total de acionamentos | maior |
| % Centro de Gerência | `CG` ÷ total de acionamentos (CG = atendimentos com ID_GPS preenchido) | menor |
| Usabilidade do MagicTool | `FUNCIONALIDADE_MAGIC` = Sim ÷ acionamentos **elegíveis** (fluxos com funcionalidade; Sem Funcionalidade fica fora) | maior |
| Desvio de fluxo | participação do fluxo Defeito › Problema › Solução no total do período, comparada com a mediana dos demais períodos | — |

**Situação (cores):** compara com a mediana dos demais períodos do mesmo tipo (sem o próprio e sem os parciais). Até 10% pior que a mediana = **Em atenção**; mais que isso = **Crítico**.

**Desvios:** um fluxo aparece quando a participação fica mais de 20% acima (subiu) ou abaixo (caiu) da mediana e tem pelo menos 20 acionamentos. Os limites ficam no início do `app.js` (`ATENCAO`, `DESVIO`, `POUCO`).

**Períodos parciais** (semana com menos de 7 dias, mês em andamento) aparecem hachurados; a variação de volume usa a média por dia.

## Conferências do arquivo
- **Recusa o arquivo:** coluna obrigatória faltando, data inválida, quantidade não inteira, MES fora do dia 1, QUANTIDADE_DIAS incoerente.
- **Só avisa:** dia faltando, soma dos dias diferente da linha do mês (quando o mês inteiro está na visão por dia), dia em que o log do MagicTool parece não ter sido carregado (muitos elegíveis e quase nenhum uso).

## Páginas
- **Painel:** acionamentos (devido, indevido, improdutivo, indefinido), % indevido, resolutividade, acionamento do Centro de Gerência, comparação por grupo (CO, Produto, Rede, Tipo de OS), **por fluxo** (Defeito, Problema ou Solução: os 7 primeiros e o restante somado em Outros, que abre a lista completa) e tabela dos períodos.
- **MagicTool:** usabilidade nos fluxos elegíveis, como o técnico usou a ferramenta, quem define o acionamento (regra do MagicTool × atendente nos fluxos Sem Funcionalidade) e usabilidade por funcionalidade.
- **Fluxos:** desvios (fluxos que subiram ou caíram) e a árvore Defeito › Problema › Solução com participação, mediana, resolutividade e % indevido; toque num fluxo para ver a evolução.

- **Agora:** o dia de hoje até o horário atual × a mediana do mesmo horário (mesmo dia da semana ou dias corridos), com projeção do dia e gráficos por faixa ou acumulados (15 min, 30 min, 1 hora) para acionamentos, indevido, resolutividade, usabilidade e Centro de Gerência, o quadro **Por grupo** (CO, Produto, Rede, Tipo de OS) e o **Por fluxo** (Defeito, Problema, Solução), cada item × o próprio esperado. Dados: `SIMULACAO.zip`, com `SIMULACAO_1…txt` (o dia) e `SIMULACAO_2…txt` (referência), gerados pelos SELECTs de `sql_agora/`.

O app sempre abre no **Agora** (página principal, 1º botão do menu). O Painel abre na visão por **Mês**, no mês mais recente. O período, a data e os filtros valem para as três páginas. Na visão por Dia, o seletor **Todos os dias / Só segundas…** mostra só aquele dia da semana: a variação passa a ser contra o mesmo dia da semana anterior e a mediana, a das demais segundas (terças etc.).

## Arquivos
`index.html`, `app.css`, `app.js`, `sw.js` (funciona sem internet), `manifest.webmanifest`, ícones, `og-image.png` (prévia ao compartilhar o link), `html2canvas.min.js` (imagem do botão compartilhar), `data.zip` (dados), `select_pwa_suporte_nexus_dia_mes.sql` (SELECT), `ALTERACOES.md` (histórico de versões).
