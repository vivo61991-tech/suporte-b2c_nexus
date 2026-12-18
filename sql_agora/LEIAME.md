# Página AGORA — SELECTs

| Arquivo | Para que serve | Atualização |
|---|---|---|
| `01_select_agora_tempo_real.sql` | Atendimentos de **hoje até agora**, com a regra do MagicTool, rechamada e CG aplicadas, em faixas de 15 min | a cada 3 min (MAPI) |
| `02_select_referencia_intradiaria.sql` | Os **56 dias anteriores** (8 semanas) nas mesmas faixas de 15 min, da `VM_ANALYT_NEXUS_CENTRAL` | 1 vez por dia (D-1) |
| `01_select_agora_SIMULACAO_sexta_11-12.sql` | O mesmo SELECT do agora, com a **sexta 11/12/2026** no lugar de hoje (dia inteiro) | só para o teste |
| `02_select_referencia_SIMULACAO_sexta_11-12.sql` | A referência dos 56 dias **antes** de 11/12/2026 | só para o teste |

As duas versões de simulação mudam **só o bloco PARAMETRO**.

## Colunas (iguais nos dois SELECTs)
`DIA` (AAAA-MM-DD) · `FAIXA` (início da faixa de 15 min, HH:MI) · `CO` · `REDE` · `PRODUTO` · `TIPO_OS` · `QTD_ATENDIMENTOS` · `DEVIDO` · `INDEVIDO` · `IMPRODUTIVO` · `INDEFINIDO` · `ELEGIVEIS` · `USOU_ANTES` · `CG` · `RECHAMADAS` — e, só no do agora, `CORTE` (o horário da foto).

- **Resolvidos até a faixa** = acumulado de `QTD_ATENDIMENTOS` − acumulado de `RECHAMADAS`. `RECHAMADAS` conta, na faixa em que aconteceu, a próxima ligação da mesma atividade **no mesmo dia**. Assim o histórico é visto como estava em cada horário e a comparação com o agora é justa.
- **Usabilidade** = `USOU_ANTES` ÷ `ELEGIVEIS` · **% Indevido** = `INDEVIDO` ÷ (`DEVIDO` + `INDEVIDO`) · **% CG** = `CG` ÷ `QTD_ATENDIMENTOS`.

## Para o servidor de produção (MAPI)
1. Converter o `01_select_agora_tempo_real.sql` para a linguagem do banco e trocar os nomes das 4 tabelas: `PORTALINTEGRA_TABULADOR_B2C`, `TB_REGRA_MAGIC_NEXUS` (cópia da tabela do IPTBM, sincronizada todo dia), `B2C_SUPORTE_MAGIC_M`, `ANALYT_COLABORADORES_HIST`.
2. Conferir o fuso do log do MagicTool: no IPTBM ele é gravado 3 horas à frente do Nexus (`- INTERVAL '3' HOUR`).
3. Conferir quando `VALIDADO` vira 1: só tabulações validadas entram (mesma regra da base central).
4. Conferência diária: rodar o SELECT do agora para o dia de ontem (DT_DIA = ontem, DT_CORTE = hoje 00:00) e comparar os totais com a `VM_ANALYT_NEXUS_CENTRAL` do mesmo dia. `RECHAMADAS` pode diferir, porque a base central considera rechamadas em dias seguintes.

## Exportar (teste)
TXT separado por tabulação, cabeçalho na 1ª linha: `agora.txt` (compactar como `agora.zip`) e `referencia.txt` (compactar como `referencia.zip`).

## Testes feitos (dados sintéticos, DuckDB)
- SELECT do agora (dia inteiro) = regra central agregada nas mesmas faixas.
- SELECT do agora com corte às 14:00 = regra central só com as ligações até 14:00.
- Acumulado do dia inteiro até 14:00 = extração com corte às 14:00 (inclusive rechamadas): o histórico "como estava no horário" bate com a foto do agora.
- Referência = conta independente; período de 56 dias, sem o dia simulado.
