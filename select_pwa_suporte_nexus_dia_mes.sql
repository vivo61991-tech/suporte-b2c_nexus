/* =====================================================================
   PWA Suporte Nexus — extração para o data.txt
   Fonte: VM_ANALYT_NEXUS_CENTRAL (IPTBM)

   Estrutura de datas igual ao PWA Dependência de Campo:
     PERIODO         DATA = um dia  |  MES = um mês (DATA no dia 1)
     DATA            o dia, ou o 1º dia do mês
     QUANTIDADE_DIAS DATA = 1  |  MES = dias do mês contados
                     (mês vigente = dias até a data de referência)

   Janela:
     DATA -> 60 dias, terminando na data de referência
     MES  -> 6 meses completos + o mês vigente
   Data de referência = maior data da base (não "ontem"), porque a
   base pode atrasar.

   Uma linha por período + combinação dos campos; QTD_ATENDIMENTOS =
   quantidade de tabulações (ID_TABULACAO) da combinação; CG = quantas
   delas acionaram o Centro de Gerência (ID_GPS preenchido).
   Exportar em TXT separado por tabulação, cabeçalho na 1ª linha.
   ===================================================================== */
WITH
REF AS (
    SELECT TRUNC(MAX(DATA_INICIO)) AS DT_REF
    FROM VM_ANALYT_NEXUS_CENTRAL
),
BASE AS (
    SELECT
        TRUNC(C.DATA_INICIO)  AS DIA,
        R.DT_REF,
        C.PRODUTO,
        C.DEFEITO,
        C.PROBLEMA,
        C.SOLUCAO,
        C.API,
        C.FUNCIONALIDADE,
        C.FUNCIONALIDADE_MAGIC,
        C.TIPO_OS,
        C.TIPO,
        C.CATEGORIA,
        C.CATEGORIA_DETALHE,
        C.REDE,
        C.RESOLUCAO,
        C.CO,
        /* Centro de Gerência: o operador acionou o CG quando preencheu o ID_GPS */
        CASE WHEN TRIM(C.ID_GPS) IS NOT NULL THEN 1 ELSE 0 END AS FLAG_CG
    FROM VM_ANALYT_NEXUS_CENTRAL C
    CROSS JOIN REF R
    WHERE C.DATA_INICIO >= TRUNC(ADD_MONTHS(R.DT_REF, -6), 'MM')
      AND C.DATA_INICIO <  R.DT_REF + 1
),
PERIODOS AS (
    /* Visão por dia: últimos 60 dias */
    SELECT
        'DATA'  AS PERIODO,
        B.DIA   AS DATA,
        1       AS QUANTIDADE_DIAS,
        B.PRODUTO, B.DEFEITO, B.PROBLEMA, B.SOLUCAO, B.API, B.FUNCIONALIDADE,
        B.FUNCIONALIDADE_MAGIC, B.TIPO_OS,
        B.TIPO, B.CATEGORIA, B.CATEGORIA_DETALHE, B.REDE,
        B.RESOLUCAO, B.CO, B.FLAG_CG
    FROM BASE B
    WHERE B.DIA >= B.DT_REF - 59

    UNION ALL

    /* Visão por mês: 6 meses completos + mês vigente */
    SELECT
        'MES'                 AS PERIODO,
        TRUNC(B.DIA, 'MM')    AS DATA,
        CASE
            WHEN TRUNC(B.DIA, 'MM') = TRUNC(B.DT_REF, 'MM')
            THEN EXTRACT(DAY FROM B.DT_REF)
            ELSE EXTRACT(DAY FROM LAST_DAY(B.DIA))
        END                   AS QUANTIDADE_DIAS,
        B.PRODUTO, B.DEFEITO, B.PROBLEMA, B.SOLUCAO, B.API, B.FUNCIONALIDADE,
        B.FUNCIONALIDADE_MAGIC, B.TIPO_OS,
        B.TIPO, B.CATEGORIA, B.CATEGORIA_DETALHE, B.REDE,
        B.RESOLUCAO, B.CO, B.FLAG_CG
    FROM BASE B
)
SELECT
    P.PERIODO,
    P.DATA,
    P.QUANTIDADE_DIAS,
    P.PRODUTO,
    P.DEFEITO,
    P.PROBLEMA,
    P.SOLUCAO,
    P.API,
    P.FUNCIONALIDADE,
    P.FUNCIONALIDADE_MAGIC,
    P.TIPO_OS,
    P.TIPO,
    P.CATEGORIA,
    P.CATEGORIA_DETALHE,
    P.REDE,
    P.RESOLUCAO,
    P.CO,
    COUNT(*) AS QTD_ATENDIMENTOS,
    SUM(P.FLAG_CG) AS CG
FROM PERIODOS P
GROUP BY
    P.PERIODO, P.DATA, P.QUANTIDADE_DIAS,
    P.PRODUTO, P.DEFEITO, P.PROBLEMA, P.SOLUCAO, P.API, P.FUNCIONALIDADE,
    P.FUNCIONALIDADE_MAGIC, P.TIPO_OS,
    P.TIPO, P.CATEGORIA, P.CATEGORIA_DETALHE, P.REDE,
    P.RESOLUCAO, P.CO
ORDER BY
    P.PERIODO, P.DATA
