/* =====================================================================
   PWA Suporte Nexus — ATENDIMENTOS EM FAIXAS DE 15 MINUTOS
   com a regra do MagicTool, a rechamada e o CG já aplicados

   UM SELECT SÓ, usado de dois jeitos (muda apenas o bloco PARAMETRO):
     AGORA        hoje até o horário atual          a cada 3 min
                  DT_INI = TRUNC(SYSDATE)  DT_FIM = TRUNC(SYSDATE) + 1  DT_CORTE = SYSDATE
     REFERÊNCIA   os 56 dias anteriores (8 semanas)  1 vez por dia
                  DT_INI = TRUNC(SYSDATE) - 56  DT_FIM = TRUNC(SYSDATE)  DT_CORTE = TRUNC(SYSDATE)

   Lê direto as tabelas de origem (não depende da base centralizada do
   IPTBM). Trocar pelos nomes do servidor onde a consulta rodar:
     PORTALINTEGRA_TABULADOR_B2C  tabulações do Nexus
     TB_REGRA_MAGIC_NEXUS         regras do MagicTool (~200 linhas; cópia da tabela do IPTBM)
     B2C_SUPORTE_MAGIC_M          log de uso do MagicTool
     ANALYT_COLABORADORES_HIST    colaboradores (para o CO do operador)
   A regra é a mesma da base centralizada (elegibilidade pelos 4 campos,
   Beatrix, primeira execução, 10 minutos, TIPO, rechamada, CG).
   O log do MagicTool é gravado 3 horas à frente do Nexus (ajuste de
   -3h em MAGIC_LOG); conferir o fuso no servidor de produção.

   Saída: uma linha por DIA + FAIXA (início da faixa de 15 min) + CO +
   REDE + PRODUTO + TIPO_OS + DEFEITO + PROBLEMA + SOLUCAO (o fluxo),
   com as quantidades:
     QTD_ATENDIMENTOS  tabulações que entraram na faixa
     DEVIDO, INDEVIDO, IMPRODUTIVO, INDEFINIDO   (TIPO da regra)
     ELEGIVEIS         fluxos com funcionalidade no MagicTool
     USOU_ANTES        elegíveis em que o técnico usou a funcionalidade antes de ligar
     CG                acionaram o Centro de Gerência (ID_GPS preenchido)
     RECHAMADAS        ligações que ganharam uma rechamada NESTA faixa (mesmo dia)
                       resolvidos até a faixa = acumulado de QTD - acumulado de RECHAMADAS
     CORTE             horário da foto
   ===================================================================== */
WITH
PARAMETRO AS (
    /* AGORA (padrão). Para a REFERÊNCIA, trocar pelas linhas comentadas abaixo. */
    SELECT
        TRUNC(SYSDATE)     AS DT_INI,
        TRUNC(SYSDATE) + 1 AS DT_FIM,
        SYSDATE            AS DT_CORTE
     /* TRUNC(SYSDATE) - 56 AS DT_INI,
        TRUNC(SYSDATE)      AS DT_FIM,
        TRUNC(SYSDATE)      AS DT_CORTE */
    FROM DUAL
),

/* Tabulações do período (validadas) com a funcionalidade exigida pela regra */
CONSULTA_BASE AS (
    SELECT *
    FROM (
        SELECT
            B2C.ID_TABULACAO,
            B2C.ATIVIDADE,
            B2C.DATA_INICIO,
            B2C.DATA_FIM,
            B2C.PRODUTO,
            B2C.DEFEITO,
            B2C.PROBLEMA,
            B2C.SOLUCAO,
            B2C.CRM,
            B2C.TIPO_OS,
            B2C.TIPO,
            B2C.REDE,
            B2C.ID_GPS,
            B2C.MATRICULA_OPERADOR,
            NEXUS.REGRA,

            CASE
                WHEN NEXUS.REGRA = 'Beatrix'
                     AND (
                         B2C.CRM <> 'NEXT'
                         OR B2C.TIPO_OS NOT IN ('Instalação', 'Alteração')
                     )
                THEN 'Sem Funcionalidade'
                ELSE NVL(NEXUS.FUNCIONALIDADE, 'Sem Funcionalidade')
            END AS API,

            ROW_NUMBER() OVER (
                PARTITION BY B2C.ID_TABULACAO
                ORDER BY
                    CASE WHEN NEXUS.FUNCIONALIDADE IS NOT NULL THEN 1 ELSE 2 END,
                    CASE WHEN NEXUS.REGRA = 'Beatrix' THEN 1 ELSE 2 END,
                    NEXUS.FUNCIONALIDADE,
                    NEXUS.REGRA
            ) AS RN

        FROM PORTALINTEGRA_TABULADOR_B2C B2C

        CROSS JOIN PARAMETRO P

        LEFT JOIN TB_REGRA_MAGIC_NEXUS NEXUS
            ON B2C.PRODUTO = NEXUS.PRODUTO
           AND B2C.DEFEITO = NEXUS.DEFEITO_RECLAMADO
           AND B2C.PROBLEMA = NEXUS.PROBLEMA_ENCONTRADO
           AND B2C.SOLUCAO = NEXUS.SOLUCAO_APLICADA

        WHERE
            B2C.DATA_INICIO >= P.DT_INI
            AND B2C.DATA_INICIO < P.DT_FIM
            AND B2C.DATA_INICIO < P.DT_CORTE
            AND B2C.VALIDADO = 1
    )
    WHERE RN = 1
),

/* Log do MagicTool só das atividades do período e só até o corte (o que ainda não aconteceu não conta) */
MAGIC_LOG AS (
    SELECT
        M.ACTIVITY_ID,
        M.FUNCIONALIDADE,
        M.DT_INICIO - INTERVAL '3' HOUR AS DT_INICIO,
        M.DT_FIM    - INTERVAL '3' HOUR AS DT_FIM
    FROM B2C_SUPORTE_MAGIC_M M
    CROSS JOIN PARAMETRO P
    WHERE M.ACTIVITY_ID IN (SELECT ATIVIDADE FROM CONSULTA_BASE)
      AND M.DT_INICIO - INTERVAL '3' HOUR < P.DT_CORTE
),

/* Menor data da funcionalidade utilizada na atividade */
MAGIC_DEDUP AS (
    SELECT ACTIVITY_ID, FUNCIONALIDADE, DT_INICIO, DT_FIM
    FROM (
        SELECT
            L.ACTIVITY_ID,
            L.FUNCIONALIDADE,
            L.DT_INICIO,
            L.DT_FIM,
            ROW_NUMBER() OVER (
                PARTITION BY L.ACTIVITY_ID, L.FUNCIONALIDADE
                ORDER BY L.DT_INICIO
            ) RN
        FROM MAGIC_LOG L
    )
    WHERE RN = 1
),

/* Utilizado apenas para validar se a atividade usou o MagicTool */
MAGIC_ATIVIDADE AS (
    SELECT DISTINCT ACTIVITY_ID
    FROM MAGIC_LOG
),

/* Colaborador (operador): uma linha por matrícula e mês */
COLABORADOR AS (
    SELECT *
    FROM (
        SELECT
            C.MATRICULA_ANTIGA,
            C.ANOMES,
            C.AREA_ATUACAO,
            C.CIDADE,
            ROW_NUMBER() OVER (
                PARTITION BY C.MATRICULA_ANTIGA, C.ANOMES
                ORDER BY
                    CASE WHEN C.STATUS_ATUAL = 'EM PRODUCAO' THEN 1 ELSE 2 END,
                    C.ID_COLAB DESC
            ) RN
        FROM ANALYT_COLABORADORES_HIST C
    )
    WHERE RN = 1
),

/* Uso do MagicTool (mesma ordem de checagem da base centralizada) */
CONSULTA_INTERMEDIARIA AS (
    SELECT
        BASE.ID_TABULACAO,
        BASE.ATIVIDADE,
        BASE.DATA_INICIO,
        BASE.DATA_FIM,
        BASE.DEFEITO,
        BASE.PROBLEMA,
        BASE.SOLUCAO,
        BASE.PRODUTO,
        BASE.TIPO_OS,
        BASE.REDE,
        BASE.ID_GPS,
        BASE.MATRICULA_OPERADOR,
        LOWER(BASE.API) AS API,

        CASE
            WHEN BASE.REGRA = 'Beatrix'
                 AND BASE.API = 'Sem Funcionalidade'
            THEN 'DEVIDO'
            ELSE BASE.TIPO
        END AS TIPO_ORIGINAL,

        CASE
            WHEN BASE.API = 'Sem Funcionalidade'
            THEN '-'

            WHEN MAGIC.ACTIVITY_ID IS NOT NULL
                 AND MAGIC.DT_FIM < BASE.DATA_INICIO
            THEN 'Sim'

            WHEN MAGIC.ACTIVITY_ID IS NOT NULL
                 AND BASE.DATA_INICIO >= MAGIC.DT_INICIO
                 AND BASE.DATA_INICIO < MAGIC.DT_INICIO + INTERVAL '10' MINUTE
            THEN 'Não Aguardou Tempo Mínimo'

            WHEN MAGIC.ACTIVITY_ID IS NOT NULL
                 AND BASE.DATA_INICIO >= MAGIC.DT_INICIO + INTERVAL '10' MINUTE
            THEN 'Sim'

            WHEN MAGIC.ACTIVITY_ID IS NOT NULL
                 AND BASE.DATA_INICIO < MAGIC.DT_INICIO
            THEN 'Utilizado Depois'

            WHEN MAGIC_ATIV.ACTIVITY_ID IS NOT NULL
            THEN 'Uso Incorreto'

            ELSE 'Não'
        END AS FUNCIONALIDADE_MAGIC

    FROM CONSULTA_BASE BASE

    LEFT JOIN MAGIC_DEDUP MAGIC
        ON BASE.ATIVIDADE = MAGIC.ACTIVITY_ID
       AND LOWER(BASE.API) = MAGIC.FUNCIONALIDADE

    LEFT JOIN MAGIC_ATIVIDADE MAGIC_ATIV
        ON BASE.ATIVIDADE = MAGIC_ATIV.ACTIVITY_ID
),

/* TIPO final, CO do operador e faixa de 15 minutos */
ATENDIMENTO AS (
    SELECT
        INT.ID_TABULACAO,
        INT.ATIVIDADE,
        INT.DATA_INICIO,
        INT.DATA_FIM,

        CASE
            WHEN INT.PROBLEMA = 'Atendente não concluiu registro'
              OR TRIM(INT.PROBLEMA) IS NULL
            THEN 'INDEFINIDO'
            WHEN INT.PROBLEMA IN ('Queda de ligação', 'Queda Ligação Durante Atendimento')
             AND INT.API = 'sem funcionalidade'
            THEN 'IMPRODUTIVO'
            WHEN INT.TIPO_ORIGINAL IS NOT NULL
                 AND INT.FUNCIONALIDADE_MAGIC = 'Sim'
            THEN 'DEVIDO'
            WHEN INT.TIPO_ORIGINAL IS NOT NULL
                 AND INT.FUNCIONALIDADE_MAGIC IN ('Não', 'Uso Incorreto', 'Utilizado Depois', 'Não Aguardou Tempo Mínimo')
            THEN 'INDEVIDO'
            ELSE INT.TIPO_ORIGINAL
        END AS TIPO,

        INT.FUNCIONALIDADE_MAGIC,
        CASE WHEN TRIM(INT.ID_GPS) IS NOT NULL THEN 1 ELSE 0 END AS FLAG_CG,

        CASE
            WHEN CLB.AREA_ATUACAO = 'SUPORTE TEL' THEN 'TEL'
            WHEN CLB.CIDADE = 'SAO PAULO' THEN 'SPO'
            WHEN CLB.CIDADE = 'CURITIBA' THEN 'CTA'
            ELSE CLB.CIDADE
        END AS CO,
        INT.REDE,
        INT.PRODUTO,
        INT.TIPO_OS,
        INT.DEFEITO,
        INT.PROBLEMA,
        INT.SOLUCAO

    FROM CONSULTA_INTERMEDIARIA INT

    LEFT JOIN COLABORADOR CLB
        ON CLB.MATRICULA_ANTIGA = INT.MATRICULA_OPERADOR
       AND TO_CHAR(CLB.ANOMES) = TO_CHAR(INT.DATA_INICIO, 'YYYYMM')
),

/* Rechamada: a próxima ligação da mesma atividade, no mesmo dia.
   Uma ligação deixa de ser "Resolvido" no horário em que a seguinte entra,
   então cada dia do histórico pode ser visto como estava em qualquer horário. */
RECHAMADA AS (
    SELECT
        A.ID_TABULACAO,
        /* não antes da própria entrada (ligações que se sobrepõem) */
        GREATEST(MIN(B.DATA_INICIO), MIN(A.DATA_INICIO)) AS DT_RECHAMADA
    FROM ATENDIMENTO A
    JOIN ATENDIMENTO B
        ON B.ATIVIDADE = A.ATIVIDADE
       AND B.DATA_FIM > A.DATA_FIM
       AND TRUNC(B.DATA_INICIO) = TRUNC(A.DATA_INICIO)
    GROUP BY A.ID_TABULACAO
),

/* Eventos por faixa: a entrada da tabulação e, quando houver, a rechamada */
EVENTOS AS (
    SELECT
        TRUNC(A.DATA_INICIO) AS DIA,
        TRUNC(A.DATA_INICIO, 'HH24') + FLOOR(TO_NUMBER(TO_CHAR(A.DATA_INICIO, 'MI')) / 15) * 15 / 1440 AS FAIXA,
        A.CO, A.REDE, A.PRODUTO, A.TIPO_OS, A.DEFEITO, A.PROBLEMA, A.SOLUCAO,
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
        A.CO, A.REDE, A.PRODUTO, A.TIPO_OS, A.DEFEITO, A.PROBLEMA, A.SOLUCAO,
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
    E.DEFEITO,
    E.PROBLEMA,
    E.SOLUCAO,
    SUM(E.QTD)          AS QTD_ATENDIMENTOS,
    SUM(E.DEVIDO)       AS DEVIDO,
    SUM(E.INDEVIDO)     AS INDEVIDO,
    SUM(E.IMPRODUTIVO)  AS IMPRODUTIVO,
    SUM(E.INDEFINIDO)   AS INDEFINIDO,
    SUM(E.ELEGIVEIS)    AS ELEGIVEIS,
    SUM(E.USOU_ANTES)   AS USOU_ANTES,
    SUM(E.CG)           AS CG,
    SUM(E.RECHAMADAS)   AS RECHAMADAS,
    MAX(TO_CHAR(P.DT_CORTE, 'YYYY-MM-DD HH24:MI:SS')) AS CORTE
FROM EVENTOS E
CROSS JOIN PARAMETRO P
GROUP BY
    E.DIA, E.FAIXA, E.CO, E.REDE, E.PRODUTO, E.TIPO_OS, E.DEFEITO, E.PROBLEMA, E.SOLUCAO
ORDER BY
    E.DIA, E.FAIXA, E.CO, E.REDE, E.PRODUTO, E.TIPO_OS, E.DEFEITO, E.PROBLEMA, E.SOLUCAO
