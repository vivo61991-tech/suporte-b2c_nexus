/* =====================================================================
   PWA Suporte Nexus — REFERÊNCIA INTRADIÁRIA · VERSÃO DE SIMULAÇÃO
   Atualização: 1 vez por dia (D-1), junto com o data.zip
   Fonte: VM_ANALYT_NEXUS_CENTRAL (IPTBM), que já tem a regra aplicada

   Mesmas colunas do SELECT do AGORA, para os 56 dias anteriores ao
   DT_DIA (8 semanas). Com isso o app calcula, para qualquer filtro:
     - a mediana dos últimos 28 dias corridos e a das últimas 8 vezes
       do mesmo dia da semana;
     - o volume esperado em cada faixa e o acumulado esperado até agora;
     - a projeção do dia.

   Resolutividade "até o horário": cada dia é visto como estava naquele
   horário. A coluna RECHAMADAS conta, em cada faixa, as ligações que
   ganharam uma rechamada no MESMO dia naquela faixa; resolvidos até a
   faixa = acumulado de QTD - acumulado de RECHAMADAS.

   Parâmetro:
     DT_DIA   produção: TRUNC(SYSDATE)  (usa de DT_DIA-56 até ontem)
   ===================================================================== */
WITH
PARAMETRO AS (
    /* SIMULAÇÃO: referência dos 56 dias ANTES de 11/12/2026 (sem a própria sexta).
       Em produção volta a ser: TRUNC(SYSDATE) AS DT_DIA */
    SELECT DATE '2026-12-11' AS DT_DIA FROM DUAL
),

ATENDIMENTO AS (
    SELECT
        C.ID_TABULACAO,
        C.ATIVIDADE,
        C.DATA_INICIO,
        C.DATA_FIM,
        C.TIPO,
        C.FUNCIONALIDADE_MAGIC,
        CASE WHEN TRIM(C.ID_GPS) IS NOT NULL THEN 1 ELSE 0 END AS FLAG_CG,
        C.CO,
        C.REDE,
        C.PRODUTO,
        C.TIPO_OS
    FROM VM_ANALYT_NEXUS_CENTRAL C
    CROSS JOIN PARAMETRO P
    WHERE C.DATA_INICIO >= P.DT_DIA - 56
      AND C.DATA_INICIO <  P.DT_DIA
),

/* Rechamada no mesmo dia: a próxima ligação da mesma atividade */
RECHAMADA AS (
    SELECT
        A.ID_TABULACAO,
        GREATEST(MIN(B.DATA_INICIO), MIN(A.DATA_INICIO)) AS DT_RECHAMADA
    FROM ATENDIMENTO A
    JOIN ATENDIMENTO B
        ON B.ATIVIDADE = A.ATIVIDADE
       AND B.DATA_FIM > A.DATA_FIM
       AND TRUNC(B.DATA_INICIO) = TRUNC(A.DATA_INICIO)
    GROUP BY A.ID_TABULACAO
),

EVENTOS AS (
    SELECT
        TRUNC(A.DATA_INICIO) AS DIA,
        TRUNC(A.DATA_INICIO, 'HH24') + FLOOR(TO_NUMBER(TO_CHAR(A.DATA_INICIO, 'MI')) / 15) * 15 / 1440 AS FAIXA,
        A.CO, A.REDE, A.PRODUTO, A.TIPO_OS,
        1 AS QTD,
        CASE WHEN A.TIPO = 'DEVIDO' THEN 1 ELSE 0 END AS DEVIDO,
        CASE WHEN A.TIPO = 'INDEVIDO' THEN 1 ELSE 0 END AS INDEVIDO,
        CASE WHEN A.TIPO = 'IMPRODUTIVO' THEN 1 ELSE 0 END AS IMPRODUTIVO,
        CASE WHEN A.TIPO = 'INDEFINIDO' THEN 1 ELSE 0 END AS INDEFINIDO,
        CASE WHEN A.FUNCIONALIDADE_MAGIC <> '-' THEN 1 ELSE 0 END AS ELEGIVEIS,
        CASE WHEN A.FUNCIONALIDADE_MAGIC = 'Sim' THEN 1 ELSE 0 END AS USOU_ANTES,
        A.FLAG_CG AS CG,
        0 AS RECHAMADAS
    FROM ATENDIMENTO A

    UNION ALL

    SELECT
        TRUNC(R.DT_RECHAMADA) AS DIA,
        TRUNC(R.DT_RECHAMADA, 'HH24') + FLOOR(TO_NUMBER(TO_CHAR(R.DT_RECHAMADA, 'MI')) / 15) * 15 / 1440 AS FAIXA,
        A.CO, A.REDE, A.PRODUTO, A.TIPO_OS,
        0, 0, 0, 0, 0, 0, 0, 0,
        1 AS RECHAMADAS
    FROM RECHAMADA R
    JOIN ATENDIMENTO A
        ON A.ID_TABULACAO = R.ID_TABULACAO
)

SELECT
    TO_CHAR(E.DIA, 'YYYY-MM-DD')  AS DIA,
    TO_CHAR(E.FAIXA, 'HH24:MI')   AS FAIXA,
    E.CO,
    E.REDE,
    E.PRODUTO,
    E.TIPO_OS,
    SUM(E.QTD)          AS QTD_ATENDIMENTOS,
    SUM(E.DEVIDO)       AS DEVIDO,
    SUM(E.INDEVIDO)     AS INDEVIDO,
    SUM(E.IMPRODUTIVO)  AS IMPRODUTIVO,
    SUM(E.INDEFINIDO)   AS INDEFINIDO,
    SUM(E.ELEGIVEIS)    AS ELEGIVEIS,
    SUM(E.USOU_ANTES)   AS USOU_ANTES,
    SUM(E.CG)           AS CG,
    SUM(E.RECHAMADAS)   AS RECHAMADAS
FROM EVENTOS E
GROUP BY
    E.DIA, E.FAIXA, E.CO, E.REDE, E.PRODUTO, E.TIPO_OS
ORDER BY
    E.DIA, E.FAIXA, E.CO, E.REDE, E.PRODUTO, E.TIPO_OS
