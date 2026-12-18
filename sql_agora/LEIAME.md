# Página AGORA — SELECT

**Um SELECT só** (`select_nexus_faixas_15min.sql`) monta, direto das tabelas de origem, os atendimentos em faixas de 15 minutos com a regra do MagicTool, a rechamada e o CG aplicados. Não depende da base centralizada do IPTBM. Ele é usado de dois jeitos; muda só o bloco `PARAMETRO`:

| Uso | DT_INI | DT_FIM | DT_CORTE | Atualização |
|---|---|---|---|---|
| **Agora** (padrão do arquivo) | `TRUNC(SYSDATE)` | `TRUNC(SYSDATE) + 1` | `SYSDATE` | a cada 3 min |
| **Referência** (8 semanas) | `TRUNC(SYSDATE) - 56` | `TRUNC(SYSDATE)` | `TRUNC(SYSDATE)` | 1 vez por dia |

## Tabelas (as 4 que o servidor de produção precisa ter)
- `PORTALINTEGRA_TABULADOR_B2C` — tabulações do Nexus
- `TB_REGRA_MAGIC_NEXUS` — regras do MagicTool (~200 linhas; importar do IPTBM e manter sincronizada)
- `B2C_SUPORTE_MAGIC_M` — log de uso do MagicTool
- `ANALYT_COLABORADORES_HIST` — colaboradores (CO do operador)

ETA e Regionais não são usadas.

## Simulação (teste no IPTBM)
- `SIMULACAO_1_agora_sexta_11-12.sql` — a sexta 11/12/2026 inteira, como se fosse hoje (o app corta no horário do relógio). Exportar como `agora.txt` → `agora.zip`.
- `SIMULACAO_2_referencia_antes_de_11-12.sql` — os 56 dias antes de 11/12/2026. Exportar como `referencia.txt` → `referencia.zip`.

TXT separado por tabulação, cabeçalho na 1ª linha.

## Colunas
`DIA` (AAAA-MM-DD) · `FAIXA` (HH:MI, início da faixa) · `CO` · `REDE` · `PRODUTO` · `TIPO_OS` · `DEFEITO` · `PROBLEMA` · `SOLUCAO` · `QTD_ATENDIMENTOS` · `DEVIDO` · `INDEVIDO` · `IMPRODUTIVO` · `INDEFINIDO` · `ELEGIVEIS` · `USOU_ANTES` · `CG` · `RECHAMADAS` · `CORTE`

- **Resolvidos até a faixa** = acumulado de `QTD_ATENDIMENTOS` − acumulado de `RECHAMADAS` (a rechamada é contada na faixa em que a próxima ligação da mesma atividade entrou, no mesmo dia). Assim cada dia do histórico é visto como estava em cada horário.
- **% Indevido** = `INDEVIDO` ÷ (`DEVIDO` + `INDEVIDO`) · **Usabilidade** = `USOU_ANTES` ÷ `ELEGIVEIS` · **% CG** = `CG` ÷ `QTD_ATENDIMENTOS`.

## Para o servidor de produção (MAPI)
1. Converter para a linguagem do banco e trocar os nomes das 4 tabelas.
2. Fuso do log do MagicTool: no IPTBM ele é gravado 3 horas à frente do Nexus (`- INTERVAL '3' HOUR` em `MAGIC_LOG`).
3. Só entram tabulações com `VALIDADO = 1` (mesma regra da base central): confirmar em que momento o campo vira 1.
4. Conferência: os totais de um dia passado devem bater com a `VM_ANALYT_NEXUS_CENTRAL` do IPTBM (exceto `RECHAMADAS`, que aqui é só do mesmo dia).

## Testes (dados sintéticos, DuckDB)
- Agora (dia inteiro) = regra central da base centralizada agregada nas mesmas faixas.
- Agora com corte às 14:00 = regra central só com as ligações até 14:00.
- Acumulado do dia inteiro até 14:00 = extração com corte às 14:00 (inclusive rechamadas).
- Referência (mesmo SELECT, 56 dias, tabelas de origem) = regra central; não inclui o dia simulado.
- Os dois arquivos de simulação, rodados como estão, dão os mesmos resultados.

### Versão com o fluxo (DEFEITO, PROBLEMA, SOLUCAO)
Os três SELECTs agora trazem também o fluxo, para o quadro **Por fluxo** da página Agora. Os totais não mudam (a mesma conta, só separada por fluxo); conferido com dados sintéticos contra a regra da base central.
O arquivo fica maior: quase cada atendimento vira uma linha (estimativa pela base D-1: ~3 mil linhas por dia, ~170 mil na referência de 56 dias, uns 25–30 MB em texto). Para subir no GitHub, mandar a referência **zipada**.
