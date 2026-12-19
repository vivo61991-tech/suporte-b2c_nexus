/* Suporte B2C Nexus — app: Painel · MagicTool · Fluxos
   Dados: data.zip (data.txt do SELECT select_pwa_suporte_nexus_dia_mes.sql, separado por tabulação) */
(function () {
  'use strict';
  const APP_VERSION = '1.7.1';
  window.SNexus = { versao: APP_VERSION };
  const $ = s => document.querySelector(s);

  // ---------------- Regras (ajustáveis) ----------------
  const JANELA = 7;          // colunas nos gráficos: 7 dias / semanas / meses
  const ATENCAO = 0.10;      // até 10% pior que a mediana = Em atenção; além disso = Crítico
  const POUCO = 20;          // abaixo disso o fluxo tem pouco volume e não entra nos desvios
  const DESVIO = 0.20;       // participação 20% acima (ou abaixo) da mediana = desvio
  const NI = 'Não identificado';
  const ehNI = nome => nome === NI ? 1 : 0;   // "Não identificado" fica sempre por último nas listas
  const OBRIG = ['PERIODO', 'DATA', 'QUANTIDADE_DIAS', 'DEFEITO', 'PROBLEMA', 'SOLUCAO', 'FUNCIONALIDADE', 'FUNCIONALIDADE_MAGIC', 'TIPO', 'RESOLUCAO', 'QTD_ATENDIMENTOS'];
  const CAMPOS = ['PRODUTO', 'DEFEITO', 'PROBLEMA', 'SOLUCAO', 'API', 'FUNCIONALIDADE', 'FUNCIONALIDADE_MAGIC', 'TIPO_OS', 'TIPO', 'CATEGORIA', 'CATEGORIA_DETALHE', 'REDE', 'RESOLUCAO', 'CO'];
  const UNIFICA = ['PRODUTO', 'TIPO_OS', 'REDE', 'CO', 'FUNCIONALIDADE'];   // mesma palavra em maiúsculas/minúsculas = um valor só

  // acionamento (campo TIPO)
  const TIPOS = ['DEVIDO', 'INDEVIDO', 'IMPRODUTIVO', 'INDEFINIDO'];
  const TIPO_NOME = ['Devido', 'Indevido', 'Improdutivo', 'Indefinido'];
  const TIPO_COR = ['#642A90', '#EC357D', '#FF9901', '#b9b0c6'];
  // uso do MagicTool (campo FUNCIONALIDADE_MAGIC); '-' = fluxo sem funcionalidade (não elegível)
  const USOS = ['SIM', 'NÃO AGUARDOU TEMPO MÍNIMO', 'UTILIZADO DEPOIS', 'USO INCORRETO', 'NÃO'];
  const USO_NOME = ['Usou antes de ligar', 'Não aguardou o tempo mínimo', 'Usou só depois da ligação', 'Usou outra funcionalidade', 'Não usou o MagicTool'];
  const USO_COR = ['#99CC33', '#FF9901', '#f58fb8', '#EC357D', '#642A90'];
  const SEM_FUNC = 'SEM FUNCIONALIDADE';

  // ---------------- Formatação ----------------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtInt = v => Math.round(v).toLocaleString('pt-BR');
  const pct = (x, c = 1) => x == null || !isFinite(x) ? '—' : (x * 100).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }) + '%';
  const pp = x => Math.abs(x * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' p.p.';
  const ppc = x => (x * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const MESES_NOME = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const WDP = ['domingos', 'segundas', 'terças', 'quartas', 'quintas', 'sextas', 'sábados'];
  const ymd = s => s.split('-').map(Number);
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const diasNoMes = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const wdDe = s => { const [y, m, d] = ymd(s); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
  const somaDias = (s, n) => { const [y, m, d] = ymd(s); const t = new Date(Date.UTC(y, m - 1, d + n)); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
  const ddmm = s => { const [, m, d] = ymd(s); return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`; };
  const fmtData = s => { const [y, m, d] = ymd(s); return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${String(y).slice(2)}`; };
  const fmtDT = ms => new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  const hojeIso = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();
  const IC = {
    l: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    r: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    dd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    tg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    ok: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#fff"/></svg>',
    al: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="M12 7v6M12 16.8v.2" stroke="#fff"/></svg>',
    ck: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'
  };
  let tt;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

  // ---------------- Leitura do data.zip ----------------
  async function unzip(buf, quer) {   // quer: regex do nome do arquivo desejado (padrão: data.txt ou o 1º .txt)
    const dv = new DataView(buf), u8 = new Uint8Array(buf);
    let eo = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65558); i--) if (dv.getUint32(i, true) === 0x06054b50) { eo = i; break; }
    if (eo < 0) throw new Error('o arquivo não é um zip válido');
    const n = dv.getUint16(eo + 10, true);
    let p = dv.getUint32(eo + 16, true), ent = null;
    const td = new TextDecoder();
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const e = { met: dv.getUint16(p + 10, true), cs: dv.getUint32(p + 20, true), us: dv.getUint32(p + 24, true), lh: dv.getUint32(p + 42, true) };
      const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
      e.nome = td.decode(u8.subarray(p + 46, p + 46 + nl));
      if (/\.(txt|tsv|csv)$/i.test(e.nome) && !/(^|\/)__MACOSX\//.test(e.nome) && (quer ? quer.test(e.nome) && !ent : (!ent || /(^|\/)data\.txt$/i.test(e.nome)))) ent = e;
      p += 46 + nl + el + cl;
    }
    if (!ent) throw new Error(quer ? 'o zip não tem o arquivo ' + quer.source : 'não há um arquivo .txt dentro do zip');
    if (ent.cs === 0xFFFFFFFF) throw new Error('zip grande demais (formato zip64)');
    const ini = ent.lh + 30 + dv.getUint16(ent.lh + 26, true) + dv.getUint16(ent.lh + 28, true);
    const dados = u8.slice(ini, ini + ent.cs);
    let out;
    if (ent.met === 0) out = dados.buffer;
    else if (ent.met === 8) {
      if (typeof DecompressionStream === 'undefined') throw new Error('este navegador não descompacta zip; atualize o navegador');
      out = await new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    } else throw new Error('método de compactação não suportado (' + ent.met + ')');
    return { texto: new TextDecoder('utf-8').decode(out), nome: ent.nome };
  }

  // ---------------- Processamento do texto ----------------
  function processar(texto) {
    if (texto.charCodeAt(0) === 0xFEFF) texto = texto.slice(1);
    const lin = texto.split('\n');
    const cab = lin[0].replace(/\r$/, '').split('\t').map(s => s.trim().toUpperCase());
    const ix = {}; cab.forEach((c, i) => { ix[c] = i; });
    const faltam = OBRIG.filter(c => !(c in ix));
    if (faltam.length) return { erros: ['Faltam colunas obrigatórias: ' + faltam.join(', ')] };
    const erros = [], avisos = [];
    const err = m => { if (erros.length < 8) erros.push(m); };
    const dic = {}; CAMPOS.forEach(c => { dic[c] = { m: new Map(), v: [] }; });
    const cod = (c, raw) => {
      let v = raw == null ? '' : raw.trim();
      if (!v || /^(null|none|\(null\))$/i.test(v)) v = NI;
      else if (c === 'CO' && !/^[A-Za-z]{2,4}$/.test(v)) v = NI;   // CO é sempre uma sigla (TEL, CTA, SPO); nome de cidade é falha de cadastro
      const d = dic[c]; let k = d.m.get(v);
      if (k === undefined) { k = d.v.length; d.m.set(v, k); d.v.push(v); }
      return k;
    };
    const N = lin.length;
    const C = {}; CAMPOS.forEach(c => { C[c] = new Uint16Array(N); });
    const RT = new Uint8Array(N), RD = new Uint16Array(N), Q = new Uint32Array(N), QD = new Uint8Array(N), CGQ = new Uint32Array(N);
    const temCG = 'CG' in ix;   // coluna opcional: atendimentos que acionaram o Centro de Gerência (ID_GPS preenchido)
    const dmap = new Map(), dstr = [];
    let n = 0;
    for (let i = 1; i < N; i++) {
      const l = lin[i].replace(/\r$/, '');
      if (!l.trim()) continue;
      const f = l.split('\t');
      const per = (f[ix.PERIODO] || '').trim().toUpperCase();
      if (per !== 'DATA' && per !== 'MES' && per !== 'DIA') { err(`Linha ${i + 1}: PERIODO "${f[ix.PERIODO] || ''}" (esperado DATA ou MES)`); continue; }
      const q = Number((f[ix.QTD_ATENDIMENTOS] || '').trim().replace(/\./g, '').replace(',', '.'));
      if (!Number.isInteger(q) || q < 0) { err(`Linha ${i + 1}: QTD_ATENDIMENTOS "${f[ix.QTD_ATENDIMENTOS] || ''}" não é número inteiro`); continue; }
      const qd = Number((f[ix.QUANTIDADE_DIAS] || '').trim());
      if (!Number.isInteger(qd) || qd < 1 || qd > 31) { err(`Linha ${i + 1}: QUANTIDADE_DIAS "${f[ix.QUANTIDADE_DIAS] || ''}" inválida`); continue; }
      let cg = 0;
      if (temCG) { cg = Number((f[ix.CG] || '0').trim().replace(/\./g, '') || 0); if (!Number.isInteger(cg) || cg < 0 || cg > q) { err(`Linha ${i + 1}: CG "${f[ix.CG] || ''}" inválido (deve ser inteiro entre 0 e QTD_ATENDIMENTOS)`); continue; } }
      const ds = (f[ix.DATA] || '').trim().split(/[ T]/)[0];
      let dk = dmap.get(ds); if (dk === undefined) { dk = dstr.length; dmap.set(ds, dk); dstr.push(ds); }
      RT[n] = per === 'MES' ? 1 : 0; RD[n] = dk; Q[n] = q; QD[n] = qd; CGQ[n] = cg;
      for (const c of CAMPOS) C[c][n] = cod(c, c in ix ? f[ix[c]] : '');
      n++;
    }
    if (erros.length) return { erros };
    if (!n) return { erros: ['O arquivo não tem linhas de dados.'] };

    // formato da data: dia/mês ou mês/dia (o SQL Developer pode exportar de um jeito ou de outro).
    // Nas linhas de MES o dia é sempre 1: a parte que é sempre 1 é o dia.
    const partes = dstr.map(s => {
      let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s); if (m) return { a: +m[3], b: +m[2], y: +m[1], ymd: true };
      m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(s); if (!m) return null;
      return { a: +m[1], b: +m[2], y: m[3].length === 2 ? 2000 + +m[3] : +m[3] };
    });
    const ruim = dstr.filter((s, k) => !partes[k]);
    if (ruim.length) return { erros: ['Datas em formato desconhecido: ' + ruim.slice(0, 3).join(', ')] };
    let mdy = null;
    const maxA = Math.max(...partes.filter(x => !x.ymd).map(x => x.a), 0), maxB = Math.max(...partes.filter(x => !x.ymd).map(x => x.b), 0);
    if (maxA > 12) mdy = false; else if (maxB > 12) mdy = true;
    else {
      const mesK = new Set(); for (let i = 0; i < n; i++) if (RT[i] === 1) mesK.add(RD[i]);
      const pm = [...mesK].map(k => partes[k]).filter(x => !x.ymd);
      if (pm.length && pm.every(x => x.a === 1) && !pm.every(x => x.b === 1)) mdy = false;
      else if (pm.length && pm.every(x => x.b === 1)) mdy = true;
      else mdy = false;
    }
    const isoK = partes.map(x => {
      const d = x.ymd ? x.a : mdy ? x.b : x.a, m = x.ymd ? x.b : mdy ? x.a : x.b;
      if (m < 1 || m > 12 || d < 1 || d > diasNoMes(x.y, m)) return null;
      return iso(x.y, m, d);
    });
    const inval = dstr.filter((s, k) => !isoK[k]);
    if (inval.length) return { erros: ['Datas inválidas: ' + inval.slice(0, 3).join(', ')] };

    // períodos
    const diasSet = new Set(), mesesMap = new Map();
    for (let i = 0; i < n; i++) {
      const s = isoK[RD[i]];
      if (RT[i] === 0) { if (QD[i] !== 1) { err(`Linha de ${fmtData(s)} (DATA) com QUANTIDADE_DIAS ${QD[i]}; o esperado é 1`); } diasSet.add(s); }
      else {
        if (s.slice(8) !== '01') err(`Linha de MES com data ${fmtData(s)}: a data do mês deve ser o dia 1`);
        const [y, m] = ymd(s);
        if (QD[i] > diasNoMes(y, m)) err(`Mês ${MES[m - 1]}/${y}: QUANTIDADE_DIAS ${QD[i]} maior que os dias do mês`);
        const o = mesesMap.get(s);
        if (o != null && o !== QD[i]) err(`Mês ${MES[m - 1]}/${y} com QUANTIDADE_DIAS diferentes (${o} e ${QD[i]})`);
        mesesMap.set(s, QD[i]);
      }
    }
    if (erros.length) return { erros };
    const dias = [...diasSet].sort().map(s => ({ tipo: 'DIA', ini: s, fim: s, dias: 1, parcial: false }));
    const meses = [...mesesMap.keys()].sort().map(s => { const [y, m] = ymd(s), q = mesesMap.get(s); return { tipo: 'MES', ini: s, fim: iso(y, m, q), dias: q, parcial: q < diasNoMes(y, m) }; });
    if (!dias.length && !meses.length) return { erros: ['Nenhum período encontrado.'] };
    const pDia = new Map(dias.map((p, k) => [p.ini, k])), pMes = new Map(meses.map((p, k) => [p.ini, k]));
    const RP = new Uint16Array(n);
    for (let i = 0; i < n; i++) RP[i] = RT[i] === 0 ? pDia.get(isoK[RD[i]]) : pMes.get(isoK[RD[i]]);

    // unifica a escrita (ex.: "DEFEITO" e "Defeito"): fica a forma que não está toda em maiúsculas
    const V = {}, R = {};
    CAMPOS.forEach(c => { V[c] = dic[c].v.slice(); R[c] = null; });
    for (const c of UNIFICA) {
      const grupos = new Map();
      V[c].forEach((v, k) => { const g = norm(v); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(k); });
      if (grupos.size === V[c].length) continue;
      const novo = [], remap = new Uint16Array(V[c].length);
      for (const ks of grupos.values()) {
        const nomes = ks.map(k => V[c][k]);
        const escolhido = nomes.find(s => s !== s.toUpperCase()) || (nomes[0].charAt(0) + nomes[0].slice(1).toLowerCase());
        ks.forEach(k => { remap[k] = novo.length; });
        novo.push(escolhido);
      }
      const col = C[c]; for (let i = 0; i < n; i++) col[i] = remap[col[i]];
      V[c] = novo;
    }

    // códigos usados nas contas
    const tipoK = V.TIPO.map(v => TIPOS.indexOf(norm(v)));
    const USOS_N = USOS.map(norm);
    const usoK = V.FUNCIONALIDADE_MAGIC.map(v => norm(v) === '-' ? -1 : USOS_N.indexOf(norm(v)));
    const resK = V.RESOLUCAO.map(v => norm(v) === 'RESOLVIDO' ? 1 : 0);
    const semF = V.FUNCIONALIDADE.map(v => norm(v) === SEM_FUNC);
    const TC = new Uint8Array(n), UC = new Int8Array(n), RS = new Uint8Array(n);
    let tipoOutro = 0, usoOutro = 0;
    for (let i = 0; i < n; i++) {
      const t = tipoK[C.TIPO[i]]; TC[i] = t < 0 ? 4 : t; if (t < 0) tipoOutro += Q[i];
      let u = usoK[C.FUNCIONALIDADE_MAGIC[i]];
      if (semF[C.FUNCIONALIDADE[i]]) u = -1;                       // sem funcionalidade = não elegível
      else if (u < 0 && norm(V.FUNCIONALIDADE_MAGIC[C.FUNCIONALIDADE_MAGIC[i]]) !== '-') { u = 4; usoOutro += Q[i]; }
      UC[i] = u; RS[i] = resK[C.RESOLUCAO[i]];
    }
    if (tipoOutro) avisos.push(`${fmtInt(tipoOutro)} atendimentos com TIPO fora de Devido/Indevido/Improdutivo/Indefinido (contam só no total).`);
    if (usoOutro) avisos.push(`${fmtInt(usoOutro)} atendimentos com uso do MagicTool desconhecido (contados como "não usou").`);

    // fluxos: Defeito › Problema › Solução
    const fmap = new Map(), FD = [], FP = [], FS = [], FLW = new Uint16Array(n);
    for (let i = 0; i < n; i++) {
      const k = C.DEFEITO[i] * 4194304 + C.PROBLEMA[i] * 2048 + C.SOLUCAO[i];
      let f = fmap.get(k); if (f === undefined) { f = FD.length; fmap.set(k, f); FD.push(C.DEFEITO[i]); FP.push(C.PROBLEMA[i]); FS.push(C.SOLUCAO[i]); }
      FLW[i] = f;
    }

    // conferências que só geram aviso
    if (dias.length > 1) {
      const falt = []; let s = dias[0].ini;
      while (s < dias[dias.length - 1].ini) { s = somaDias(s, 1); if (!pDia.has(s)) falt.push(fmtData(s)); }
      if (falt.length) avisos.push('Dias faltando na visão por dia: ' + falt.slice(0, 6).join(', ') + (falt.length > 6 ? '…' : ''));
    }
    const somaD = new Map(), somaM = new Map();
    for (let i = 0; i < n; i++) { const p = RT[i] === 0 ? dias[RP[i]] : meses[RP[i]]; const k = p.ini.slice(0, 7); const mp = RT[i] === 0 ? somaD : somaM; mp.set(k, (mp.get(k) || 0) + Q[i]); }
    for (const m of meses) {
      const k = m.ini.slice(0, 7), dd = dias.filter(d => d.ini.slice(0, 7) === k);
      if (dd.length && dd.length === m.dias && dd[0].ini.slice(8) === '01' && somaD.get(k) !== somaM.get(k))
        avisos.push(`A soma dos dias de ${MES[+k.slice(5) - 1]}/${k.slice(2, 4)} (${fmtInt(somaD.get(k))}) não bate com a linha do mês (${fmtInt(somaM.get(k))}).`);
    }
    // log do MagicTool sem carga: dia com muitos elegíveis e nenhum uso registrado
    const usoDia = new Map();
    for (let i = 0; i < n; i++) if (RT[i] === 0 && UC[i] >= 0) { const o = usoDia.get(RP[i]) || [0, 0]; o[0] += Q[i]; if (UC[i] !== 4) o[1] += Q[i]; usoDia.set(RP[i], o); }
    const semLog = [...usoDia.entries()].filter(([, o]) => o[0] >= 100 && o[1] / o[0] < 0.02).map(([k]) => dias[k].ini).sort();
    if (semLog.length) avisos.push(`Log do MagicTool parece não ter sido carregado em ${semLog.map(fmtData).join(', ')}: quase nenhum uso registrado, então quase todos os elegíveis aparecem como indevidos. Confira a carga do log antes de usar esses dias.`);
    const ref = [dias.length ? dias[dias.length - 1].fim : '', meses.length ? meses[meses.length - 1].fim : ''].sort().pop();
    let totMes = 0; for (let i = 0; i < n; i++) if (RT[i] === 1) totMes += Q[i];
    return { n, C, RT, RP, Q, CGQ, temCG, TC, UC, RS, FLW, FD, FP, FS, V, dias, meses, ref, avisos, linhas: n, totMes, formatoData: mdy ? 'mês/dia/ano' : 'dia/mês/ano' };
  }

  // ---------------- Cópia no aparelho (IndexedDB) ----------------
  const DB_NAME = 'sn-painel', STORE = 'dados';
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function idb(mode, fn) {
    try {
      const d = await db();
      return await new Promise((res, rej) => { const t = d.transaction(STORE, mode), st = t.objectStore(STORE), q = fn(st); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); });
    } catch (e) { return null; }
  }
  const salvarCopia = obj => idb('readwrite', st => st.put(obj, 'atual'));
  const lerCopia = () => idb('readonly', st => st.get('atual'));

  // ---------------- Estado ----------------
  // o app sempre abre na visão por Mês (o foco é o resultado mensal; os dias variam muito)
  let D = null, info = null, prob = null;
  const FIL0 = { CO: -1, REDE: -1, PRODUTO: -1, TIPO_OS: -1 };
  const FIL_NOME = { CO: 'CO', REDE: 'Rede', PRODUTO: 'Produto', TIPO_OS: 'Tipo OS' };
  const S = { pg: 'agora', per: 'MES', idx: { DIA: -1, SEMANA: -1, MES: -1 }, fil: { ...FIL0 }, wd: -1, menu: null, info: new Set(), gTab: 'CO', gMet: 'vol', fxTab: 'DEFEITO', fxMet: 'vol', fxOutros: false, aberto: new Set(), dTab: 'up', fOrd: 'vol', faixa: false, tabTodos: false };
  // o app sempre abre no Agora (página principal); no Painel, a visão por Mês. Nada da sessão anterior é lembrado.
  // ?pg=painel|magic|fluxos|agora abre direto numa página (links e testes)
  try { localStorage.removeItem('sn-estado'); } catch (e) { /* sem armazenamento */ }
  try { const pq = new URLSearchParams(location.search).get('pg'); if (['painel', 'magic', 'fluxos', 'agora'].includes(pq)) S.pg = pq; } catch (e) { /* ignora */ }

  // grupos com conta própria (lista "por grupo" e por funcionalidade)
  const GRUPOS = ['CO', 'PRODUTO', 'REDE', 'TIPO_OS', 'FUNCIONALIDADE'];
  const GS = 6;               // por valor: total, devido, indevido, resolvidos, elegíveis, usou a tempo
  let GOFF = {}, VL = 0, SEMANAS = null, CACHE = new Map(), TOT = null;
  // vetor de cada período: 0 total · 1-4 tipos · 5 resolvidos · 6 elegíveis · 7-11 usos · 12-15 tipos dos elegíveis · 16-19 tipos dos sem funcionalidade
  const NB = 21;             // 20 = acionaram o Centro de Gerência
  const FS = 4;              // por fluxo e período: total, resolvidos, indevidos, devidos
  function setD(d) {
    D = d; CACHE = new Map(); SEMANAS = null;
    let o = NB; GOFF = {}; for (const g of GRUPOS) { GOFF[g] = o; o += D.V[g].length * GS; } VL = o;
    TOT = {}; for (const g of Object.keys(FIL0)) { const t = new Float64Array(D.V[g].length); for (let i = 0; i < D.n; i++) if (D.RT[i] === 1) t[D.C[g][i]] += D.Q[i]; TOT[g] = t; }
    for (const k of ['DIA', 'SEMANA', 'MES']) { const L = lista(k); if (S.idx[k] < 0 || S.idx[k] >= L.length) S.idx[k] = L.length - 1; }
  }
  function semanas() {
    const out = [];
    D.dias.forEach((d, k) => {
      const w = wdDe(d.ini), seg = somaDias(d.ini, -((w + 6) % 7));
      let s = out[out.length - 1];
      if (!s || s.ini !== seg) { s = { tipo: 'SEMANA', ini: seg, fim: somaDias(seg, 6), dias: 0, idx: [] }; out.push(s); }
      s.dias++; s.idx.push(k);
    });
    out.forEach(s => { s.parcial = s.dias < 7; s.de = D.dias[s.idx[0]].ini; s.ate = D.dias[s.idx[s.idx.length - 1]].ini; });
    return out;
  }
  function lista(t) { if (!D) return []; if (t === 'SEMANA') return SEMANAS || (SEMANAS = semanas()); if (t === 'MES') return D.meses; return S.wd >= 0 ? diasWd(S.wd).L : D.dias; }
  // filtro "Só segundas…" (visão por dia): só os dias daquele dia da semana
  const WDC = new Map();
  function diasWd(w) { if (!WDC.has(w)) { const ix = []; D.dias.forEach((p, k) => { if (wdDe(p.ini) === w) ix.push(k); }); WDC.set(w, { ix, L: ix.map(k => D.dias[k]) }); } return WDC.get(w); }
  const filKey = f => Object.keys(FIL0).map(k => f[k]).join(',');
  const semFiltro = f => Object.keys(FIL0).every(k => f[k] < 0);

  // contas de todos os períodos de um tipo, com o filtro aplicado
  function calc(per, f = S.fil) {
    if (per !== 'DIA' || S.wd < 0) return calcBase(per, f);
    const key = 'WD' + S.wd + '|' + filKey(f);
    if (CACHE.has(key)) return CACHE.get(key);
    const b = calcBase('DIA', f), { ix, L } = diasWd(S.wd), nP = L.length, nF = D.FD.length;
    const V = new Float64Array(nP * VL), FL = new Float64Array(nF * nP * FS);
    ix.forEach((k, j) => V.set(b.V.subarray(k * VL, (k + 1) * VL), j * VL));
    for (let fl = 0; fl < nF; fl++) ix.forEach((k, j) => { const o = (fl * b.nP + k) * FS, o2 = (fl * nP + j) * FS; for (let x = 0; x < FS; x++) FL[o2 + x] = b.FL[o + x]; });
    const r = { L, V, FL, nP }; CACHE.set(key, r); return r;
  }
  function calcBase(per, f) {
    const key = per + '|' + filKey(f);
    if (CACHE.has(key)) return CACHE.get(key);
    let r;
    if (per === 'SEMANA') {
      const b = calcBase('DIA', f), W = lista('SEMANA'), nP = W.length, nF = D.FD.length;
      const V = new Float64Array(nP * VL), FL = new Float64Array(nF * nP * FS);
      W.forEach((w, j) => {
        for (const d of w.idx) {
          for (let x = 0; x < VL; x++) V[j * VL + x] += b.V[d * VL + x];
        }
      });
      const nPd = b.L.length;
      for (let fl = 0; fl < nF; fl++) W.forEach((w, j) => { for (const d of w.idx) { const o = (fl * nPd + d) * FS, o2 = (fl * nP + j) * FS; for (let x = 0; x < FS; x++) FL[o2 + x] += b.FL[o + x]; } });
      r = { L: W, V, FL, nP };
    } else {
      const L = per === 'MES' ? D.meses : D.dias, nP = L.length, tipo = per === 'MES' ? 1 : 0, nF = D.FD.length;
      const V = new Float64Array(nP * VL), FL = new Float64Array(nF * nP * FS);
      const { C, RT, RP, Q, CGQ, TC, UC, RS, FLW } = D;
      const fc = Object.keys(FIL0).filter(k => f[k] >= 0).map(k => [C[k], f[k]]);
      const gc = GRUPOS.map(g => [C[g], GOFF[g]]);
      for (let i = 0; i < D.n; i++) {
        if (RT[i] !== tipo) continue;
        let ok = true; for (const [col, v] of fc) if (col[i] !== v) { ok = false; break; }
        if (!ok) continue;
        const p = RP[i], q = Q[i], b = p * VL, t = TC[i], u = UC[i], rs = RS[i];
        V[b] += q; if (t < 4) V[b + 1 + t] += q; V[b + 20] += CGQ[i];
        if (rs) V[b + 5] += q;
        if (u >= 0) { V[b + 6] += q; V[b + 7 + u] += q; if (t < 4) V[b + 12 + t] += q; } else if (t < 4) V[b + 16 + t] += q;
        for (const [col, off] of gc) {
          const o = b + off + col[i] * GS; V[o] += q;
          if (t === 0) V[o + 1] += q; else if (t === 1) V[o + 2] += q;
          if (rs) V[o + 3] += q;
          if (u >= 0) { V[o + 4] += q; if (u === 0) V[o + 5] += q; }
        }
        const o = (FLW[i] * nP + p) * FS; FL[o] += q; if (rs) FL[o + 1] += q; if (t === 1) FL[o + 2] += q; else if (t === 0) FL[o + 3] += q;
      }
      r = { L, V, FL, nP };
    }
    CACHE.set(key, r);
    return r;
  }
  const vet = (r, j) => r.V.subarray(j * VL, (j + 1) * VL);

  // ---------------- Indicadores ----------------
  // maior: true = quanto maior, pior (ex.: % indevido)
  const IND = {
    indev: { nome: '% Indevido', curto: 'Indevido', maior: true, f: v => v[1] + v[2] > 0 ? v[2] / (v[1] + v[2]) : null, base: v => v[2], baseNome: 'acionamentos indevidos' },
    resol: { nome: 'Resolutividade', curto: 'Resolutiv.', maior: false, f: v => v[0] > 0 ? v[5] / v[0] : null, base: v => v[5], baseNome: 'acionamentos resolvidos' },
    usab: { nome: 'Usabilidade do MagicTool', curto: 'Usabilidade', maior: false, f: v => v[6] > 0 ? v[7] / v[6] : null, base: v => v[7], baseNome: 'usaram antes de ligar' },
    cg: { nome: 'Acionamento do Centro de Gerência', curto: 'CG', maior: true, f: v => D && D.temCG && v[0] > 0 ? v[20] / v[0] : null, base: v => v[20], baseNome: 'acionaram o Centro de Gerência' }
  };
  function mediana(a) { const s = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  // mediana dos demais períodos (sem o próprio e, se houver o bastante, sem os parciais)
  function medDemais(vals, L, j) {
    let o = vals.filter((x, k) => k !== j && x != null && !L[k].parcial);
    if (o.length < 3) o = vals.filter((x, k) => k !== j && x != null);
    return mediana(o);
  }
  function sta(v, med, maior) {
    if (v == null || med == null) return 'na';
    if (med === 0) return v === 0 ? 'ok' : maior ? 'bad' : 'ok';
    const pior = maior ? (v - med) / med : (med - v) / med;
    return pior <= 0 ? 'ok' : pior <= ATENCAO ? 'warn' : 'bad';
  }
  const STXT = { ok: 'Normal', warn: 'Em atenção', bad: 'Crítico', na: 'Sem dados' };
  const COR = { ok: '#99CC33', warn: '#FF9901', bad: '#EC357D', na: '#cfc6da' };
  const serie = (r, ind) => r.L.map((p, j) => IND[ind].f(vet(r, j)));

  // ---------------- Rótulos de período ----------------
  const unid = () => S.per === 'DIA' ? 'dia' : S.per === 'SEMANA' ? 'semana' : 'mês';
  const porUnid = () => S.per === 'DIA' && S.wd >= 0 ? `· só ${WDP[S.wd]}` : `por ${unid()}`;
  const demais = () => S.per === 'DIA' ? (S.wd >= 0 ? `das demais ${WDP[S.wd]}` : 'dos demais dias') : S.per === 'SEMANA' ? 'das demais semanas' : 'dos demais meses';
  const diaCurto = s => `${WD[wdDe(s)]}, ${+s.slice(8, 10)}/${MES[+s.slice(5, 7) - 1]}`;
  const rotulo = p => p.tipo === 'DIA' ? diaCurto(p.ini) : p.tipo === 'SEMANA' ? `${ddmm(p.ini)} a ${ddmm(p.fim)}` : `${MESES_NOME[+p.ini.slice(5, 7) - 1]}/${p.ini.slice(2, 4)}`;
  const rotuloCurto = p => p.tipo === 'DIA' ? `${+p.ini.slice(8, 10)}/${MES[+p.ini.slice(5, 7) - 1]}` : p.tipo === 'SEMANA' ? `${ddmm(p.ini)} a ${ddmm(p.fim)}` : `${MES[+p.ini.slice(5, 7) - 1]}/${p.ini.slice(2, 4)}`;
  const linhasX = p => p.tipo === 'DIA' ? [S.wd >= 0 ? ddmm(p.ini) : String(+p.ini.slice(8, 10)), WD[wdDe(p.ini)].toUpperCase()] : p.tipo === 'SEMANA' ? [ddmm(p.ini), 'a ' + ddmm(p.fim)] : [MES[+p.ini.slice(5, 7) - 1].toUpperCase(), p.ini.slice(0, 4)];
  const parcialTxt = p => !p.parcial ? '' : p.tipo === 'SEMANA' ? `parcial: ${p.dias} de 7 dias` : `parcial: ${p.dias} de ${diasNoMes(...ymd(p.ini).slice(0, 2))} dias`;
  const antTxt = () => S.per === 'DIA' ? (S.wd >= 0 ? 'mesmo dia da semana anterior' : 'dia anterior') : S.per === 'SEMANA' ? 'semana anterior' : 'mês anterior';

  // ---------------- Gráficos (SVG) ----------------
  const W = 338, PW = 300;
  function janela() { const L = lista(S.per), j = S.idx[S.per], k = Math.min(JANELA, L.length); let ini = Math.max(0, j - k + 1); if (ini + k > L.length) ini = L.length - k; return { ini, k, j }; }
  function geo(k) { const cw = PW / JANELA, larg = cw * k, x0 = (PW - larg) / 2; return { cw, bw: Math.min(30, cw * .56), cx: c => x0 + c * cw + cw / 2 }; }
  const halo = 'stroke="#fff" stroke-width="3" paint-order="stroke" stroke-linejoin="round"';
  const hach = id => `<defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.6" height="6" fill="#fff" opacity=".55"/></pattern></defs>`;
  function eixoX(L, ini, k, g, H, j, off = 0) {
    let s = '';
    for (let c = 0; c < k; c++) {
      const p = L[ini + c], [a, b] = linhasX(p), sel = ini + c === j, dom = p.tipo === 'DIA' && wdDe(p.ini) === 0;
      const cor = sel ? '#642A90' : dom ? '#c41a60' : '#5b5068';
      s += `<text x="${g.cx(c)}" y="${H + 15 + off}" text-anchor="middle" font-size="${p.tipo === 'SEMANA' ? 9.5 : 11.5}" font-weight="${sel ? 800 : 650}" fill="${cor}">${esc(a)}</text><text x="${g.cx(c)}" y="${H + 28 + off}" text-anchor="middle" font-size="9.5" font-weight="${sel ? 800 : 600}" fill="${sel ? '#642A90' : dom ? '#c41a60' : '#9a90a8'}">${esc(b)}</text>`;
    }
    return s;
  }
  function fundoSel(ini, k, g, H, j, off = 0) { const c = j - ini; if (c < 0 || c >= k) return ''; return `<rect x="${g.cx(c) - g.cw / 2 + 2}" y="0" width="${g.cw - 4}" height="${H + 34 + off}" rx="12" fill="#f3ecf9" stroke="#d5bfe7"/>`; }
  function toques(ini, k, g, H, off = 0) { let s = ''; for (let c = 0; c < k; c++) s += `<rect class="col" data-act="per" data-i="${ini + c}" x="${g.cx(c) - g.cw / 2}" y="0" width="${g.cw}" height="${H + 34 + off}" fill="transparent"/>`; return s; }
  const compacto = v => v >= 100000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil' : fmtInt(v);
  function passo(max, alvo) { const bruto = max / alvo || 1, p = Math.pow(10, Math.floor(Math.log10(bruto))), n = bruto / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }

  // barras empilhadas: devido · indevido · improdutivo · indefinido
  function chartTipos(r) {
    const { ini, k, j } = janela(), g = geo(k), H = 150, T = 20;
    const vals = []; for (let c = 0; c < k; c++) vals.push(vet(r, ini + c));
    const max = Math.max(1, ...vals.map(v => v[0]));
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H + 36}" role="img" aria-label="Acionamentos por ${unid()}">${hach('hT')}${fundoSel(ini, k, g, H, j)}`;
    vals.forEach((v, c) => {
      const p = r.L[ini + c]; let y = H; const x = g.cx(c) - g.bw / 2;
      [0, 1, 2, 3, 4].forEach(t => {
        const q = t < 4 ? v[1 + t] : v[0] - v[1] - v[2] - v[3] - v[4]; if (q <= 0) return;
        const h = q / max * (H - T); y -= h;
        s += `<rect class="bar" x="${x}" y="${y}" width="${g.bw}" height="${h}" fill="${t < 4 ? TIPO_COR[t] : '#e6e0ee'}"/>`;
        if (p.parcial) s += `<rect x="${x}" y="${y}" width="${g.bw}" height="${h}" fill="url(#hT)"/>`;
      });
      s += `<text x="${g.cx(c)}" y="${y - 5}" text-anchor="middle" font-size="9.5" font-weight="${ini + c === j ? 800 : 650}" fill="#1f1530" ${halo}>${compacto(v[0])}</text>`;
    });
    return s + eixoX(r.L, ini, k, g, H, j) + toques(ini, k, g, H) + '</svg>';
  }
  // barras de um percentual, coloridas pela situação, com a mediana tracejada
  function chartPct(r, ind, med) {
    const { ini, k, j } = janela(), g = geo(k), H = 140, T = 18, I = IND[ind];
    const vals = []; for (let c = 0; c < k; c++) vals.push(I.f(vet(r, ini + c)));
    const okv = vals.filter(v => v != null); const top = Math.max(med || 0, ...okv, 0.01);
    let lo = 0; const mn = Math.min(...okv, med == null ? 1 : med);
    if (!I.maior && mn > .35) lo = Math.max(0, Math.floor((mn - .12) * 10) / 10);   // percentuais altos: eixo começa mais perto
    const hi = Math.min(1, top + (top - lo) * .12), Y = v => H - (v - lo) / (hi - lo || 1) * (H - T);
    const OFF = 15;            // linha do volume na base das barras
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H + 36 + OFF}" role="img" aria-label="${esc(I.nome)} por ${unid()}">${hach('hP' + ind)}${fundoSel(ini, k, g, H, j, OFF)}`;
    const st = passo(hi - lo, 4);
    for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) { const y = Y(v); s += `<line x1="0" x2="${PW}" y1="${y}" y2="${y}" stroke="#eee8f4"/><text x="${PW + 6}" y="${y + 3.5}" font-size="9.5" fill="#9a90a8">${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: st < 0.01 ? 1 : 0 })}%</text>`; }
    vals.forEach((v, c) => {
      if (v == null) return;
      const p = r.L[ini + c], cor = COR[sta(v, med, I.maior)], y = Y(Math.max(lo, v)), x = g.cx(c) - g.bw / 2;
      s += `<rect class="bar" x="${x}" y="${y}" width="${g.bw}" height="${Math.max(1, H - y)}" rx="4" fill="${cor}"/>`;
      if (p.parcial) s += `<rect x="${x}" y="${y}" width="${g.bw}" height="${Math.max(1, H - y)}" rx="4" fill="url(#hP${ind})"/>`;
      s += `<text x="${g.cx(c)}" y="${y - 5}" text-anchor="middle" font-size="10" font-weight="${ini + c === j ? 800 : 700}" fill="#1f1530" ${halo}>${ppc(v)}</text>`;
    });
    if (med != null) { const y = Y(med); s += `<line x1="0" x2="${PW}" y1="${y}" y2="${y}" stroke="#3a2d4a" stroke-width="1.4" stroke-dasharray="5 4"/>`; }
    // quantidade do próprio indicador (o numerador do %) embaixo de cada barra
    for (let c = 0; c < k; c++) { const b = I.base(vet(r, ini + c)); s += `<text x="${g.cx(c)}" y="${H + 13}" text-anchor="middle" font-size="9.5" font-weight="${ini + c === j ? 800 : 650}" fill="#1f1530">${fmtInt(b)}</text>`; }
    return s + eixoX(r.L, ini, k, g, H, j, OFF) + toques(ini, k, g, H, OFF) + '</svg>';
  }
  // linha da participação de um fluxo (detalhe)
  function chartPart(vals, L, med) {
    const { ini, k, j } = janela(), g = geo(k), H = 120, T = 18;
    const w = vals.slice(ini, ini + k), top = Math.max(med || 0, ...w.filter(v => v != null), 0.001) * 1.18, Y = v => H - v / top * (H - T);
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H + 36}" role="img" aria-label="Participação do fluxo por ${unid()}">${hach('hF')}${fundoSel(ini, k, g, H, j)}`;
    w.forEach((v, c) => {
      if (v == null) return; const y = Y(v), x = g.cx(c) - g.bw / 2, p = L[ini + c];
      const rel = med ? (v - med) / med : 0, cor = rel > DESVIO ? '#EC357D' : rel < -DESVIO ? '#99CC33' : '#b48fd3';
      s += `<rect class="bar" x="${x}" y="${y}" width="${g.bw}" height="${Math.max(1, H - y)}" rx="4" fill="${cor}"/>`;
      if (p.parcial) s += `<rect x="${x}" y="${y}" width="${g.bw}" height="${Math.max(1, H - y)}" rx="4" fill="url(#hF)"/>`;
      s += `<text x="${g.cx(c)}" y="${y - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="#1f1530" ${halo}>${ppc(v)}</text>`;
    });
    if (med != null) { const y = Y(med); s += `<line x1="0" x2="${PW}" y1="${y}" y2="${y}" stroke="#3a2d4a" stroke-width="1.4" stroke-dasharray="5 4"/>`; }
    return s + eixoX(L, ini, k, g, H, j) + '</svg>';
  }

  // ---------------- Partes comuns ----------------
  const infoBtn = (k, html) => `<div class="info"><button class="bi${S.info.has(k) ? ' on' : ''}" data-act="info" data-k="${k}" aria-label="Como ler este cartão">i</button>${S.info.has(k) ? `<div class="hint dobra">${html}</div>` : ''}</div>`;
  function faixa() {
    const atual = D.ref >= hojeIso(-1);
    let cls = atual ? '' : 'warn', ic = atual ? IC.ok : IC.al, tx = atual ? 'Dados atualizados' : 'Base atrasada';
    if (info && info.origem === 'cópia') { cls = 'warn'; ic = IC.al; tx = 'Sem conexão: últimos dados salvos'; }
    if (prob) { cls = prob.tipo; ic = IC.al; tx = prob.titulo; }
    else if (D.avisos.length && !cls) { cls = 'warn'; ic = IC.al; tx = 'Dados com avisos'; }
    let det = '';
    if (S.faixa) {
      const d0 = D.dias[0], d1 = D.dias[D.dias.length - 1], m0 = D.meses[0], m1 = D.meses[D.meses.length - 1];
      det = `<div class="det">
        <div class="lin"><span>Dados até</span><b>${fmtData(D.ref)}</b></div>
        <div class="lin"><span>Visão por dia</span><b>${d0 ? `${fmtData(d0.ini)} a ${fmtData(d1.ini)} (${D.dias.length} dias)` : '—'}</b></div>
        <div class="lin"><span>Visão por mês</span><b>${m0 ? `${MES[+m0.ini.slice(5, 7) - 1]}/${m0.ini.slice(2, 4)} a ${MES[+m1.ini.slice(5, 7) - 1]}/${m1.ini.slice(2, 4)} (${D.meses.length} meses)` : '—'}</b></div>
        <div class="lin"><span>Acionamentos (visão por mês)</span><b>${fmtInt(D.totMes)}</b></div>
        <div class="lin"><span>Linhas do arquivo</span><b>${fmtInt(D.linhas)}</b></div>
        <div class="lin"><span>Formato da data no arquivo</span><b>${D.formatoData}</b></div>
        <div class="lin"><span>Origem</span><b>${info && info.origem === 'cópia' ? 'cópia salva no aparelho' : 'arquivo publicado'}${info && info.quando ? '<br><small>' + fmtDT(info.quando) + '</small>' : ''}</b></div>
        ${prob ? `<div class="lin"><span>${esc(prob.titulo)}</span></div><ul>${prob.itens.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${D.avisos.length ? `<div class="lin"><span>Avisos</span></div><ul>${D.avisos.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      </div>`;
    }
    return `<div class="bstrip ${cls}"><button data-act="faixa" aria-expanded="${S.faixa}">${ic}<span class="tx">${esc(tx)}</span><span class="ate">dados até ${ddmm(D.ref)}</span>${IC.chev}</button>${det}</div>`;
  }
  function navBar() {
    const L = lista(S.per), j = S.idx[S.per], p = L[j], dom = p.tipo === 'DIA' && wdDe(p.ini) === 0;
    return `<div class="navrow"><div class="nav">
      <button class="a" data-act="ant" ${j <= 0 ? 'disabled' : ''} aria-label="${esc(antTxt())}">${IC.l}</button>
      <button class="dbt${dom ? ' dom' : ''}" data-act="cal" aria-label="Escolher o período"><span>${esc(rotulo(p))}</span>${p.parcial ? `<small>${esc(parcialTxt(p))}</small>` : ''}</button>
      <button class="a" data-act="prox" ${j >= L.length - 1 ? 'disabled' : ''} aria-label="Próximo período">${IC.r}</button>
    </div>${S.per === 'DIA' ? wdMenu() : ''}</div>`;
  }
  function wdMenu() {
    const tem = new Set(D.dias.map(p => wdDe(p.ini)));
    return `<div class="wdbox"><button class="chip${S.wd >= 0 ? ' on' : ''}" data-act="menu" data-k="WD" aria-haspopup="menu" aria-expanded="${S.menu === 'WD'}">${S.wd < 0 ? 'Todos os dias' : 'Só ' + WDP[S.wd]} ${IC.dd}</button>
      ${S.menu === 'WD' ? `<div class="menu" role="menu"><button data-act="wd" data-v="-1" class="${S.wd < 0 ? 'on' : ''}">Todos os dias${S.wd < 0 ? IC.ck : ''}</button><hr>${[1, 2, 3, 4, 5, 6, 0].filter(w => tem.has(w)).map(w => `<button data-act="wd" data-v="${w}" class="${S.wd === w ? 'on' : ''}">Só ${WDP[w]}${S.wd === w ? IC.ck : ''}</button>`).join('')}</div>` : ''}</div>`;
  }
  function capsulas() {
    const caps = Object.keys(FIL0).map(k => {
      const v = S.fil[k], on = v >= 0, txt = on ? D.V[k][v] : FIL_NOME[k];
      let menu = '';
      if (S.menu === k) {
        const ord = D.V[k].map((nome, i) => ({ nome, i, t: TOT[k][i] })).sort((a, b) => ehNI(a.nome) - ehNI(b.nome) || b.t - a.t);
        menu = `<div class="menu" role="menu"><button data-act="fil" data-k="${k}" data-v="-1" class="${on ? '' : 'on'}">Todos</button><hr>${ord.map(o => `<button data-act="fil" data-k="${k}" data-v="${o.i}" class="${o.i === v ? 'on' : ''}">${esc(o.nome)}<small>${compacto(o.t)}</small></button>`).join('')}</div>`;
      }
      return `<div class="fcap"><button class="cap${on ? ' on' : ''}" data-act="menu" data-k="${k}" aria-expanded="${S.menu === k}" aria-label="Filtro ${FIL_NOME[k]}"><span>${esc(txt)}</span>${IC.dd}</button>${menu}</div>`;
    }).join('');
    const ativos = Object.keys(FIL0).filter(k => S.fil[k] >= 0);
    const fx = ativos.length ? `<button class="filtro" data-act="semfil"><span class="ft"><small>Filtro aplicado em todas as páginas</small><b>${ativos.map(k => esc(D.V[k][S.fil[k]])).join(' · ')}</b></span><span class="fx" aria-label="Tirar filtros">✕</span></button>` : '';
    return `<div class="fcaps">${caps}</div>${fx}`;
  }
  function trilho(v, med, maior, lo = 0, hi = 1) {
    if (v == null) return '';
    const pos = x => Math.max(0, Math.min(100, (x - lo) / (hi - lo) * 100));
    return `<div class="mtrack"><div class="mfill" style="width:${pos(v)}%;background:${COR[sta(v, med, maior)]}"></div>${med != null ? `<div class="mmark" style="left:${pos(med)}%"></div>` : ''}</div>
      <div class="mleg"><span style="left:0">${Math.round(lo * 100)}%</span>${med != null ? `<span style="left:${pos(med)}%;transform:translateX(-50%)">mediana ${pct(med)}</span>` : ''}<span style="right:0">${Math.round(hi * 100)}%</span></div>`;
  }
  function comparacao(v, ant, med, maior) {
    const sv = (a, b) => { const d = a - b; if (Math.abs(d) < 0.0005) return '<span class="neu">= </span>'; const pior = maior ? d > 0 : d < 0; return `<b class="${pior ? 'dn' : 'up'}">${d > 0 ? '▲' : '▼'} ${pp(d)}</b>`; };
    const partes = [];
    if (ant != null && v != null) partes.push(`${sv(v, ant)} vs ${antTxt()}`);
    if (med != null && v != null) { const d = v - med; partes.push(Math.abs(d) < 0.0005 ? 'na mediana' : `<b class="${(maior ? d > 0 : d < 0) ? 'dn' : 'up'}">${pp(d)} ${d > 0 ? 'acima' : 'abaixo'}</b> da mediana`); }
    return partes.length ? `<div class="vs">${partes.join(' · ')}</div>` : '';
  }
  // variação de volume: em períodos parciais compara a média por dia
  function varVol(r, j) {
    if (j <= 0) return '';
    const a = vet(r, j)[0], b = vet(r, j - 1)[0], pa = r.L[j], pb = r.L[j - 1];
    const porDia = pa.parcial || pb.parcial || pa.dias !== pb.dias;
    const x = porDia ? a / pa.dias : a, y = porDia ? b / pb.dias : b;
    if (!y) return '';
    const d = x / y - 1;
    return `<b>${d > 0.0005 ? '▲' : d < -0.0005 ? '▼' : '='} ${pct(Math.abs(d))}</b> ${porDia ? 'na média por dia ' : ''}vs ${antTxt()}`;
  }

  // ---------------- Página: Painel ----------------
  function cardAcionamentos(r) {
    const j = S.idx[S.per], v = vet(r, j), tot = v[0];
    const partes = TIPOS.map((t, k) => ({ k, q: v[1 + k] }));
    const pb = tot > 0 ? partes.map(x => `<i style="width:${x.q / tot * 100}%;background:${TIPO_COR[x.k]}"></i>`).join('') : '';
    return `<div class="card" id="cAcion">
      ${navBar()}${capsulas()}
      <div class="divi" style="margin-top:10px"><div class="lbl2"><span class="lbl">Acionamentos do CO</span><span class="lbl lsum">${S.per === 'DIA' ? '' : fmtInt(tot / r.L[j].dias) + ' por dia'}</span></div>
      <div class="hero"><span class="big num">${fmtInt(tot)}</span></div>
      <div class="vs" style="margin:2px 0 0">${varVol(r, j)}</div>
      <div class="comp">${pb}</div>
      <div class="tipos4">${partes.map(x => `<div style="border-top-color:${TIPO_COR[x.k]}"><span>${TIPO_NOME[x.k]}</span><b>${fmtInt(x.q)}</b><em style="color:${x.k === 3 ? '#5b5068' : TIPO_COR[x.k]}">${pct(tot ? x.q / tot : null)}</em></div>`).join('')}</div></div>
      <div class="divi"><div class="lbl2"><span class="lbl">Acionamentos ${porUnid()}</span></div>
      ${chartTipos(r)}
      <div class="leg">${TIPOS.map((t, k) => `<span><i style="background:${TIPO_COR[k]}"></i>${TIPO_NOME[k]}</span>`).join('')}</div></div>
      ${infoBtn('acion', `<p><b>Devido:</b> o técnico precisava do CO. <b>Indevido:</b> o técnico poderia ter resolvido sem ligar (não usou o MagicTool quando devia, ou foi um processo de campo). <b>Improdutivo:</b> queda de ligação sem funcionalidade. <b>Indefinido:</b> o atendente não concluiu o registro.</p><p>Nos fluxos com funcionalidade no MagicTool, devido ou indevido vem da regra do MagicTool. Nos fluxos <b>Sem Funcionalidade</b>, vale a classificação do próprio atendente.</p><p>${S.per === 'DIA' ? '' : 'Períodos parciais aparecem hachurados; a variação usa a média por dia. '}Toque numa coluna para ir àquele ${unid()}.</p>`)}
    </div>`;
  }
  function cardIndicador(r, ind, id, titulo, extra, infoHtml, hi = 1) {
    const I = IND[ind], j = S.idx[S.per], vals = serie(r, ind), v = vals[j], med = medDemais(vals, r.L, j), st = sta(v, med, I.maior);
    return `<div class="card" id="${id}">
      <div class="ch"><h2>${titulo} <small>· ${esc(rotuloCurto(r.L[j]))}</small></h2></div>
      <div class="hero"><span class="big md num">${pct(v)}</span><span class="pill ${st}">${STXT[st]}</span></div>
      ${comparacao(v, j > 0 ? vals[j - 1] : null, med, I.maior)}
      ${trilho(v, med, I.maior, 0, hi)}
      ${extra || ''}
      <div class="divi"><div class="lbl2"><span class="lbl">${esc(I.nome)} ${porUnid()}</span></div>
      ${chartPct(r, ind, med)}
      <div class="leg"><span><i style="background:#99CC33"></i>Normal</span><span><i style="background:#FF9901"></i>Em atenção</span><span><i style="background:#EC357D"></i>Crítico</span><span><i class="tr"></i>mediana ${demais()}</span></div>
      <div class="hint" style="margin-top:4px">Número embaixo da barra: quantidade (${esc(I.baseNome)}).</div></div>
      ${infoBtn(id, infoHtml)}
    </div>`;
  }
  function cardIndevido(r) {
    const v = vet(r, S.idx[S.per]);
    const extra = `<div class="stats"><div class="st"><div class="k">Devido</div><div class="v">${fmtInt(v[1])}</div></div><div class="st"><div class="k">Indevido</div><div class="v">${fmtInt(v[2])}</div></div><div class="st"><div class="k">Fora da conta</div><div class="v">${fmtInt(v[3] + v[4])}</div><div class="x" style="color:var(--ink3)">improd. + indef.</div></div></div>`;
    return cardIndicador(r, 'indev', 'cIndev', 'Acionamento indevido', extra,
      `<p><b>% Indevido = indevidos ÷ (devidos + indevidos).</b> Improdutivos e indefinidos ficam fora da conta, porque não dizem se o técnico precisava ligar.</p><p>Quanto <b>menor</b>, melhor. A cor compara com a mediana ${demais()}: até 10% acima é <b>Em atenção</b>; mais que isso, <b>Crítico</b>.</p>`);
  }
  function cardResol(r) {
    const v = vet(r, S.idx[S.per]);
    const extra = `<div class="stats"><div class="st"><div class="k">Resolvidos</div><div class="v">${fmtInt(v[5])}</div></div><div class="st"><div class="k">Rechamou</div><div class="v">${fmtInt(v[0] - v[5])}</div></div><div class="st"><div class="k">Acionamentos</div><div class="v">${fmtInt(v[0])}</div></div></div>`;
    return cardIndicador(r, 'resol', 'cResol', 'Resolutividade', extra,
      `<p><b>Resolutividade = atendimentos resolvidos ÷ total de acionamentos</b> (campo RESOLUÇÃO: Resolvido ou Rechamou).</p><p>Quanto <b>maior</b>, melhor. A cor compara com a mediana ${demais()}: até 10% abaixo é <b>Em atenção</b>; mais que isso, <b>Crítico</b>.</p>`);
  }
  function cardCG(r) {
    const j = S.idx[S.per], v = vet(r, j), vals = serie(r, 'cg'), med = medDemais(vals, r.L, j);
    const topo = Math.max(med || 0, ...vals.filter(x => x != null), 0.01) * 1.25;
    const hi = Math.min(1, Math.ceil(topo * 100) / 100);       // escala da barra: percentuais baixos ficam visíveis
    const extra = `<div class="stats"><div class="st"><div class="k">Acionaram o CG</div><div class="v">${fmtInt(v[20])}</div></div><div class="st"><div class="k">Sem CG</div><div class="v">${fmtInt(v[0] - v[20])}</div></div><div class="st"><div class="k">Acionamentos</div><div class="v">${fmtInt(v[0])}</div></div></div>`;
    return cardIndicador(r, 'cg', 'cCG', 'Acionamento Centro de Gerência', extra,
      `<p><b>% CG = atendimentos em que o operador acionou o Centro de Gerência ÷ total de acionamentos.</b> Conta como acionamento do CG quando o ID_GPS foi preenchido.</p><p>Quanto <b>menor</b>, melhor. A cor compara com a mediana ${demais()}: até 10% acima é <b>Em atenção</b>; mais que isso (muito acima da mediana), <b>Crítico</b>.</p>`, hi);
  }
  const GTAB = [['CO', 'CO'], ['PRODUTO', 'Produto'], ['REDE', 'Rede'], ['TIPO_OS', 'Tipo de OS']];
  const GMET = [['vol', 'Acionamentos'], ['resol', 'Resolutividade'], ['indev', '% Indevido']];
  function cardGrupos(r) {
    const j = S.idx[S.per], g = S.gTab, off = GOFF[g], v = vet(r, j), I = IND[S.gMet];
    const metr = o => S.gMet === 'vol' ? v[o] : S.gMet === 'indev' ? (v[o + 1] + v[o + 2] > 0 ? v[o + 2] / (v[o + 1] + v[o + 2]) : null) : (v[o] > 0 ? v[o + 3] / v[o] : null);
    const geral = S.gMet === 'vol' ? null : I.f(v);
    const itens = D.V[g].map((nome, i) => ({ nome, i, o: off + i * GS })).filter(x => v[x.o] > 0).map(x => ({ ...x, n: v[x.o], m: metr(x.o) }));
    itens.sort((a, b) => ehNI(a.nome) - ehNI(b.nome) || (S.gMet === 'vol' ? b.n - a.n : (b.m ?? -1) - (a.m ?? -1) || b.n - a.n));   // % indevido e resolutividade: do maior para o menor
    const max = Math.max(1, ...itens.map(x => S.gMet === 'vol' ? x.n : x.m || 0));
    const escala = S.gMet === 'vol' ? max : Math.min(1, Math.max(max, geral || 0) * 1.1);
    const lin = itens.map(x => {
      const sel = S.fil[g] === x.i, pouco = x.n < POUCO;
      const st = S.gMet === 'vol' ? 'na' : pouco ? 'na' : sta(x.m, geral, I.maior);
      const val = S.gMet === 'vol' ? fmtInt(x.n) : pct(x.m);
      const larg = S.gMet === 'vol' ? x.n / escala : (x.m || 0) / escala;
      return `<button class="gi${sel ? ' sel' : ''}" data-act="gsel" data-k="${g}" data-v="${x.i}"><span class="gt"><span class="gn"><b>${esc(x.nome)}</b><small>${S.gMet === 'vol' ? pct(v[0] ? x.n / v[0] : null) + ' do total' : fmtInt(x.n) + ' acion.'}</small></span><span class="gv c-${S.gMet === 'vol' ? 'na' : st}" style="${S.gMet === 'vol' ? 'color:var(--ink)' : ''}">${val}</span></span>
        <span class="gtr"><i style="width:${larg * 100}%;background:${S.gMet === 'vol' ? '#b48fd3' : COR[st]}"></i>${geral != null ? `<em class="gref" style="left:${geral / escala * 100}%"></em>` : ''}</span></button>`;
    }).join('');
    return `<div class="card" id="cGrupos">
      <div class="ch"><h2>Por grupo <small>· ${esc(rotuloCurto(r.L[j]))}</small></h2></div>
      <div class="seg abas">${GTAB.map(([k, n]) => `<button data-act="gtab" data-k="${k}" class="${S.gTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="met"><div class="seg mini">${GMET.map(([k, n]) => `<button data-act="gmet" data-k="${k}" class="${S.gMet === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="gl">${lin || '<div class="vazio2">Sem acionamentos neste período.</div>'}</div>
      ${geral != null ? `<div class="gleg"><i></i>${esc(I.nome)} geral: ${pct(geral)}</div>` : ''}
      ${infoBtn('grupos', `<p>Compara os grupos no mesmo período. A linha preta é o valor geral (com os filtros aplicados). A cor compara cada grupo com o geral; grupos com menos de ${POUCO} acionamentos ficam cinza.</p><p>Toque num grupo para filtrar o app inteiro por ele.</p>`)}
    </div>`;
  }
  // ---- Por fluxo: Defeito, Problema ou Solução (cada um somado em todos os fluxos) ----
  const FXTAB = [['DEFEITO', 'Defeito'], ['PROBLEMA', 'Problema'], ['SOLUCAO', 'Solução']];
  const FXNOME = { DEFEITO: 'Defeito', PROBLEMA: 'Problema', SOLUCAO: 'Solução' };
  const FXTOP = 7;           // mostra os 7 primeiros; o resto fica em "Outros"
  function porDim(r, dim) {  // valor -> [total, resolvidos, indevidos, devidos] por período
    r.dims = r.dims || {};
    if (r.dims[dim]) return r.dims[dim];
    const arr = dim === 'DEFEITO' ? D.FD : dim === 'PROBLEMA' ? D.FP : D.FS, m = new Map(), len = r.nP * FS;
    for (let f = 0; f < arr.length; f++) {
      let a = m.get(arr[f]); if (!a) { a = new Float64Array(len); m.set(arr[f], a); }
      const o = f * len; for (let x = 0; x < len; x++) a[x] += r.FL[o + x];
    }
    return (r.dims[dim] = m);
  }
  function cardFluxo(r) {
    const j = S.idx[S.per], dim = S.fxTab, met = S.fxMet, v = vet(r, j), I = IND[met];
    const conta = x => met === 'vol' ? x.n : met === 'indev' ? (x.dev + x.ind > 0 ? x.ind / (x.dev + x.ind) : null) : (x.n > 0 ? x.res / x.n : null);
    const itens = [...porDim(r, dim).entries()].map(([k, a]) => { const o = j * FS; return { k, n: a[o], res: a[o + 1], ind: a[o + 2], dev: a[o + 3] }; })
      .filter(x => x.n > 0).map(x => ({ ...x, m: conta(x) }));
    // nos percentuais, quem tem pouco volume vai para o fim (evita 100% de 1 acionamento no topo)
    itens.sort((a, b) => {
      const ni = ehNI(D.V[dim][a.k]) - ehNI(D.V[dim][b.k]); if (ni) return ni;   // vai para o fim (cai em Outros)
      if (met === 'vol') return b.n - a.n;
      const ra = a.n >= POUCO, rb = b.n >= POUCO; if (ra !== rb) return ra ? -1 : 1;
      if (a.m == null || b.m == null) return a.m == null ? 1 : -1;
      return (b.m - a.m) || b.n - a.n;   // do maior para o menor
    });
    const geral = met === 'vol' ? null : I.f(v);
    const top = itens.slice(0, FXTOP), resto = itens.slice(FXTOP);
    const out = resto.reduce((s, x) => ({ n: s.n + x.n, res: s.res + x.res, ind: s.ind + x.ind, dev: s.dev + x.dev }), { n: 0, res: 0, ind: 0, dev: 0 });
    out.m = conta(out);
    const vis = top.concat(S.fxOutros ? resto : []);
    const escala = met === 'vol' ? Math.max(1, ...vis.map(x => x.n), out.n) : Math.min(1, Math.max(geral || 0, ...vis.map(x => x.m || 0), out.m || 0) * 1.1) || 1;
    const linha = (x, attrs, nome, extra = '') => {
      const st = met === 'vol' || x.n < POUCO ? 'na' : sta(x.m, geral, I.maior);
      const larg = met === 'vol' ? x.n / escala : (x.m || 0) / escala;
      return `<button class="gi${extra}" ${attrs}><span class="gt"><span class="gn"><b>${nome}</b><small>${met === 'vol' ? pct(v[0] ? x.n / v[0] : null) + ' do total' : fmtInt(x.n) + ' acion.'}</small></span><span class="gv c-${st}" style="${met === 'vol' ? 'color:var(--ink)' : ''}">${met === 'vol' ? fmtInt(x.n) : pct(x.m)}</span></span>
        <span class="gtr"><i style="width:${larg * 100}%;background:${met === 'vol' ? '#b48fd3' : COR[st]}"></i>${geral != null ? `<em class="gref" style="left:${geral / escala * 100}%"></em>` : ''}</span></button>`;
    };
    let h = top.map(x => linha(x, `data-act="fluxo" data-n="x:${dim}:${x.k}"`, esc(D.V[dim][x.k]))).join('');
    if (resto.length) {
      h += linha(out, `data-act="fxoutros" aria-expanded="${S.fxOutros}"`, `<span class="oc">${IC.tg}</span>Outros <span class="oq">(${resto.length})</span>`, ' outros' + (S.fxOutros ? ' aberto' : ''));
      if (S.fxOutros) h += resto.map(x => linha(x, `data-act="fluxo" data-n="x:${dim}:${x.k}"`, esc(D.V[dim][x.k]), ' sub')).join('') + `<button class="chip recolhe" data-act="fxoutros">Recolher os outros</button>`;
    }
    return `<div class="card" id="cFluxo">
      <div class="ch"><h2>Por fluxo <small>· ${esc(rotuloCurto(r.L[j]))}</small></h2></div>
      <div class="seg abas">${FXTAB.map(([k, n]) => `<button data-act="fxtab" data-k="${k}" class="${S.fxTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="met"><div class="seg mini">${GMET.map(([k, n]) => `<button data-act="fxmet" data-k="${k}" class="${S.fxMet === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="gl">${h || '<div class="vazio2">Sem acionamentos neste período.</div>'}</div>
      ${geral != null ? `<div class="gleg"><i></i>${esc(I.nome)} geral: ${pct(geral)}</div>` : ''}
      ${infoBtn('fluxo', `<p>Cada ${FXNOME[dim].toLowerCase()} somado em todos os fluxos de atendimento do ${unid()}. Aparecem os ${FXTOP} primeiros${met === 'vol' ? ' em volume' : met === 'indev' ? ' com maior % indevido' : ' com maior resolutividade'}; o restante fica somado em <b>Outros</b> (sempre por último), que abre a lista completa. Os itens abertos de Outros aparecem mais claros: eles são a composição do Outros.</p><p>${met === 'vol' ? '' : `Quem tem menos de ${POUCO} acionamentos fica no fim da lista e cinza. `}A linha preta é o valor geral. Toque num item para ver a evolução.</p>`)}
    </div>`;
  }
  function cardTabela(r) {
    const L = r.L, j = S.idx[S.per];
    const ids = L.map((p, i) => i).reverse(), mostra = S.tabTodos ? ids : ids.filter(i => Math.abs(i - j) < 4 || i >= L.length - 7).slice(0, 10);
    const sI = serie(r, 'indev'), sR = serie(r, 'resol'), sU = serie(r, 'usab');
    const mI = medDemais(sI, L, -1), mR = medDemais(sR, L, -1), mU = medDemais(sU, L, -1);
    const cel = (v, m, maior) => `<span class="pill ${sta(v, m, maior)}">${pct(v)}</span>`;
    const nome = S.per === 'DIA' ? 'Dias' : S.per === 'SEMANA' ? 'Semanas' : 'Meses';
    return `<div class="card" id="cTab">
      <div class="ch"><h2>${nome}</h2><button class="chip" data-act="todos">${S.tabTodos ? 'Ver menos' : `Ver todos (${L.length})`}</button></div>
      <table><thead><tr><th>${S.per === 'DIA' ? 'Dia' : S.per === 'SEMANA' ? 'Semana' : 'Mês'}</th><th>Acion.</th><th>Indev.</th><th>Resol.</th><th>Usab.</th></tr></thead><tbody>
      ${mostra.map(i => { const p = L[i]; return `<tr data-act="per" data-i="${i}" class="${i === j ? 'sel' : ''}"><td>${esc(rotuloCurto(p))}${p.tipo === 'DIA' ? ` <small>${WD[wdDe(p.ini)]}</small>` : p.parcial ? ' <small class="parc">parcial</small>' : ''}</td><td>${fmtInt(vet(r, i)[0])}</td><td>${cel(sI[i], mI, true)}</td><td>${cel(sR[i], mR, false)}</td><td>${cel(sU[i], mU, false)}</td></tr>`; }).join('')}
      </tbody></table>
      ${infoBtn('tab', `<p><b>Indev.</b> = % de acionamento indevido · <b>Resol.</b> = resolutividade · <b>Usab.</b> = uso do MagicTool nos fluxos elegíveis. As cores comparam com a mediana de todos os ${S.per === 'DIA' ? 'dias' : S.per === 'SEMANA' ? 'semanas' : 'meses'} da tabela. Toque numa linha para ir àquele período.</p>`)}
    </div>`;
  }
  function pgPainel() {
    const r = calc(S.per);
    return faixa() + cardAcionamentos(r) + cardIndevido(r) + cardResol(r) + (D.temCG ? cardCG(r) : '') + cardGrupos(r) + cardFluxo(r) + cardTabela(r);
  }

  // ---------------- Página: MagicTool ----------------
  function cardUsab(r) {
    const I = IND.usab, j = S.idx[S.per], v = vet(r, j), vals = serie(r, 'usab'), u = vals[j], med = medDemais(vals, r.L, j), st = sta(u, med, false);
    const eleg = v[6];
    const usos = USOS.map((x, k) => ({ k, q: v[7 + k] })).sort((a, b) => b.q - a.q || a.k - b.k);   // do maior volume para o menor
    const linhas = usos.map(x => `<div class="uso"><div class="gt"><b><i style="background:${USO_COR[x.k]}"></i>${USO_NOME[x.k]}</b><span class="gv">${fmtInt(x.q)} <small style="display:inline;color:var(--ink3)">· ${pct(eleg ? x.q / eleg : null)}</small></span></div><div class="gtr"><i style="width:${eleg ? x.q / eleg * 100 : 0}%;background:${USO_COR[x.k]}"></i></div></div>`).join('');
    return `<div class="card" id="cUsab">
      ${navBar()}${capsulas()}
      <div class="divi" style="margin-top:10px"><div class="lbl2"><span class="lbl">Usabilidade do MagicTool</span><span class="lbl lsum">${fmtInt(eleg)} elegíveis</span></div>
      <div class="hero"><span class="big num">${pct(u)}</span><span class="pill ${st}">${STXT[st]}</span></div>
      ${comparacao(u, j > 0 ? vals[j - 1] : null, med, false)}
      ${trilho(u, med, false, 0, 1)}
      <div class="vs" style="margin-top:4px">${fmtInt(v[7])} de ${fmtInt(eleg)} acionamentos elegíveis usaram a funcionalidade antes de ligar · ${pct(v[0] ? eleg / v[0] : null)} dos acionamentos são elegíveis</div></div>
      <div class="divi"><div class="lbl2"><span class="lbl">Como o técnico usou</span><span class="lbl lsum">% dos elegíveis</span></div><div class="usos">${linhas}</div></div>
      <div class="divi"><div class="lbl2"><span class="lbl">Usabilidade ${porUnid()}</span></div>
      ${chartPct(r, 'usab', med)}
      <div class="leg"><span><i style="background:#99CC33"></i>Normal</span><span><i style="background:#FF9901"></i>Em atenção</span><span><i style="background:#EC357D"></i>Crítico</span><span><i class="tr"></i>mediana ${demais()}</span></div>
      <div class="hint" style="margin-top:4px">Número embaixo da barra: quantidade (usaram antes de ligar).</div></div>
      ${infoBtn('usab', `<p>A regra: nos fluxos <b>elegíveis</b> (que têm funcionalidade no MagicTool), o técnico deve usar a ferramenta <b>antes</b> de acionar o CO. Só depois de tentar ele liga.</p><p><b>Usabilidade = usou antes de ligar ÷ acionamentos elegíveis.</b> "Usou antes" inclui a funcionalidade que travou, se ele esperou 10 minutos ou mais. Os fluxos Sem Funcionalidade não entram nesta conta.</p><p>Quanto <b>maior</b>, melhor. A cor compara com a mediana ${demais()}.</p>`)}
    </div>`;
  }
  function ladoHtml(titulo, sub, v4, nota, parte) {
    const tot = v4.reduce((a, b) => a + b, 0), den = v4[0] + v4[1], ind = den ? v4[1] / den : null;
    return `<div class="lado"><h3><span>${titulo}</span><em title="Quanto representa do total de acionamentos">${pct(parte)}</em></h3><p>${sub}</p><span class="big num">${pct(ind)}</span><div style="font-size:11px;color:var(--ink3);font-weight:650">indevido</div>
      <div class="comp">${tot ? v4.map((q, k) => `<i style="width:${q / tot * 100}%;background:${TIPO_COR[k]}"></i>`).join('') : ''}</div>
      ${v4.map((q, k) => `<div class="ln"><span><i style="background:${TIPO_COR[k]}"></i>${TIPO_NOME[k]}</span><b>${fmtInt(q)}</b></div>`).join('')}
      <div class="ln" style="border-top:1px solid var(--line);margin-top:3px;padding-top:4px"><span>Total</span><b>${fmtInt(tot)}</b></div>${nota ? `<p style="margin:6px 0 0">${nota}</p>` : ''}</div>`;
  }
  function cardQuemDefine(r) {
    const j = S.idx[S.per], v = vet(r, j);
    return `<div class="card" id="cQuem">
      <div class="ch"><h2>Quem define o acionamento <small>· ${esc(rotuloCurto(r.L[j]))}</small></h2></div>
      <div class="duas">${ladoHtml('Fluxos elegíveis', 'Regra do MagicTool: usou a tempo = devido', [v[12], v[13], v[14], v[15]], '', v[0] ? v[6] / v[0] : null)}${ladoHtml('Sem Funcionalidade', 'Definido pelo próprio atendente', [v[16], v[17], v[18], v[19]], '', v[0] ? (v[0] - v[6]) / v[0] : null)}</div>
      ${infoBtn('quem', `<p>Nos <b>fluxos elegíveis</b>, o acionamento é devido quando o técnico usou a funcionalidade antes de ligar; quando não usou, é indevido (Indevido Uso MagicTool), salvo queda de ligação ou registro não concluído.</p><p>Nos fluxos <b>Sem Funcionalidade</b> não há ferramenta para exigir: devido ou indevido é a classificação feita pelo atendente na tabulação.</p><p>O percentual ao lado de cada nome é quanto aquele grupo representa do total de acionamentos do período; os dois somam 100%.</p>`)}
    </div>`;
  }
  function cardFuncs(r) {
    const j = S.idx[S.per], v = vet(r, j), off = GOFF.FUNCIONALIDADE;
    const L = r.L, geral = IND.usab.f(v);
    const itens = D.V.FUNCIONALIDADE.map((nome, i) => ({ nome, i, o: off + i * GS })).filter(x => norm(x.nome) !== SEM_FUNC && v[x.o + 4] > 0)
      .map(x => {
        const u = v[x.o + 5] / v[x.o + 4];
        const hist = L.map((p, k) => { const w = vet(r, k); return w[x.o + 4] > 0 ? w[x.o + 5] / w[x.o + 4] : null; });
        const med = medDemais(hist, L, j), ant = j > 0 ? hist[j - 1] : null;
        return { ...x, n: v[x.o + 4], u, med, ant };
      }).sort((a, b) => ehNI(a.nome) - ehNI(b.nome) || b.n - a.n);
    const lin = itens.map(x => {
      const st = x.n < POUCO ? 'na' : sta(x.u, x.med, false);
      const dv = x.ant != null ? x.u - x.ant : null;
      return `<div class="gi"><span class="gt"><span class="gn"><b>${esc(x.nome)}</b><small>${fmtInt(x.n)} elegíveis</small></span><span class="gv c-${st}">${pct(x.u)}${dv != null ? `<small class="${Math.abs(dv) < .0005 ? 'neu' : dv > 0 ? 'up' : 'dn'}">${dv > 0 ? '▲' : dv < 0 ? '▼' : '='} ${pp(dv)}</small>` : ''}</span></span>
        <span class="gtr"><i style="width:${x.u * 100}%;background:${COR[st]}"></i>${x.med != null ? `<em class="gref" style="left:${x.med * 100}%"></em>` : ''}</span></div>`;
    }).join('');
    return `<div class="card" id="cFuncs">
      <div class="ch"><h2>Por funcionalidade <small>· ${esc(rotuloCurto(L[j]))}</small></h2></div>
      <div class="gl">${lin || '<div class="vazio2">Sem acionamentos elegíveis neste período.</div>'}</div>
      ${geral != null ? `<div class="gleg"><i></i>mediana ${demais()} de cada funcionalidade</div>` : ''}
      ${infoBtn('funcs', `<p>Usabilidade de cada funcionalidade do MagicTool: quantos dos acionamentos que exigiam aquela funcionalidade usaram antes de ligar. A variação é contra o ${antTxt()}; a linha preta e a cor comparam com a mediana ${demais()}.</p>`)}
    </div>`;
  }
  function pgMagic() {
    const r = calc(S.per);
    return faixa() + cardUsab(r) + cardQuemDefine(r) + cardFuncs(r);
  }

  // ---------------- Página: Fluxos ----------------
  // séries por nó da árvore (defeito, defeito+problema, fluxo completo) — [qtd, resolvidos, indevidos] por período
  function arvore(r) {
    if (r.arv) return r.arv;
    const nP = r.nP, nF = D.FD.length, def = new Map(), dp = new Map();
    for (let f = 0; f < nF; f++) {
      const kd = D.FD[f], kp = kd + ',' + D.FP[f];
      if (!def.has(kd)) def.set(kd, new Float64Array(nP * FS));
      if (!dp.has(kp)) dp.set(kp, new Float64Array(nP * FS));
      const a = def.get(kd), b = dp.get(kp), o = f * nP * FS;
      for (let x = 0; x < nP * FS; x++) { const q = r.FL[o + x]; a[x] += q; b[x] += q; }
    }
    r.arv = { def, dp, flw: f => r.FL.subarray(f * nP * FS, (f + 1) * nP * FS) };
    return r.arv;
  }
  // participação de um nó em cada período e a comparação com a mediana dos demais
  function analisa(r, s, j) {
    const L = r.L, part = L.map((p, k) => { const t = vet(r, k)[0]; return t > 0 ? s[k * FS] / t : null; });
    const med = medDemais(part, L, j), n = s[j * FS], tot = vet(r, j)[0], di = s[j * FS + 3] + s[j * FS + 2];
    const at = part[j], dif = at != null && med != null ? at - med : null, rel = dif != null && med > 0 ? dif / med : (at > 0 && med === 0 ? Infinity : null);
    const relev = Math.max(n, (med || 0) * tot) >= POUCO;
    const tend = !relev || rel == null ? 'eq' : rel > DESVIO ? 'up' : rel < -DESVIO ? 'dn' : 'eq';
    return { part, med, n, at, dif, rel, tend, res: n ? s[j * FS + 1] / n : null, ind: di ? s[j * FS + 2] / di : null, tot };
  }
  const nomeDef = k => D.V.DEFEITO[k], nomeProb = k => D.V.PROBLEMA[k], nomeSol = k => D.V.SOLUCAO[k];
  function cardDesvios(r) {
    const j = S.idx[S.per], A = arvore(r), L = r.L;
    const todos = [];
    for (let f = 0; f < D.FD.length; f++) { const a = analisa(r, A.flw(f), j); if (a.tend !== 'eq') todos.push({ f, a }); }
    const up = todos.filter(x => x.a.tend === 'up').sort((x, y) => y.a.dif - x.a.dif), dn = todos.filter(x => x.a.tend === 'dn').sort((x, y) => x.a.dif - y.a.dif);
    const l = (S.dTab === 'up' ? up : dn).slice(0, 12);
    const itens = l.map(({ f, a }) => `<button class="dv ${a.tend}" data-act="fluxo" data-n="f:${f}">
        <span class="cm">${esc(nomeDef(D.FD[f]))} › ${esc(nomeProb(D.FP[f]))}</span><b>${esc(nomeSol(D.FS[f]))}</b>
        <span class="ds">${fmtInt(a.n)} acionamentos · ${pct(a.at)} do total (mediana ${pct(a.med)})</span>
        <span class="vl"><strong>${a.dif > 0 ? '▲' : '▼'} ${pp(a.dif)}</strong><small>${a.rel === Infinity ? 'novo' : (a.rel > 0 ? '+' : '') + Math.round(a.rel * 100) + '% vs mediana'}</small></span></button>`).join('');
    return `<div class="card" id="cDesv">
      ${navBar()}${capsulas()}
      <div class="divi" style="margin-top:10px"><div class="lbl2"><span class="lbl">Desvios nos fluxos de atendimento</span><span class="lbl lsum">${fmtInt(vet(r, j)[0])} acion.</span></div>
      <div class="seg abas"><button data-act="dtab" data-k="up" class="${S.dTab === 'up' ? 'on' : ''}">Subiram (${up.length})</button><button data-act="dtab" data-k="dn" class="${S.dTab === 'dn' ? 'on' : ''}">Caíram (${dn.length})</button></div>
      <div class="dsv">${itens || `<div class="vazio2">Nenhum fluxo ${S.dTab === 'up' ? 'subiu' : 'caiu'} mais de ${Math.round(DESVIO * 100)}% em relação à mediana ${demais()}.</div>`}</div>
      ${(S.dTab === 'up' ? up : dn).length > 12 ? `<div class="hint">Mostrando os 12 maiores de ${(S.dTab === 'up' ? up : dn).length}.</div>` : ''}</div>
      ${infoBtn('desv', `<p>Cada fluxo é a combinação <b>Defeito › Problema › Solução</b>. Para cada um, comparamos a <b>participação</b> no total de acionamentos do ${unid()} com a mediana ${demais()}.</p><p>Aparece aqui quando a participação ficou mais de ${Math.round(DESVIO * 100)}% acima (subiu) ou abaixo (caiu) da mediana, e o fluxo tem pelo menos ${POUCO} acionamentos. A ordem é pela diferença em pontos percentuais. Toque num fluxo para ver a evolução.</p>`)}
    </div>`;
  }
  function linhaFluxo(nivel, chave, nome, a, aberto, maxPart, temFilhos) {
    const tg = temFilhos ? `<button class="tg" data-act="abre" data-n="${chave}" aria-expanded="${aberto}" aria-label="Abrir">${IC.tg}</button>` : '<span class="tgv"></span>';
    const pill = a.tend === 'eq' ? 'p-eq' : 'p-' + a.tend;
    const difTxt = a.dif == null ? '' : `<small class="${a.tend === 'up' ? 'c-up' : a.tend === 'dn' ? 'c-dn' : 'neu'}">${Math.abs(a.dif) < .0005 ? '= mediana' : (a.dif > 0 ? '▲' : '▼') + ' ' + pp(a.dif)}</small>`;
    return `<div class="fr n${nivel}">${tg}<button class="bd" data-act="fluxo" data-n="${chave}">
        <span class="nm"><b>${esc(nome)}</b><small>${fmtInt(a.n)}</small></span>
        <span class="sb">resol. ${pct(a.res, 0)} · indev. ${pct(a.ind, 0)}${a.med != null ? ` · mediana ${pct(a.med)}` : ''}</span>
        <span class="hb"><i style="width:${maxPart ? (a.at || 0) / maxPart * 100 : 0}%"></i>${a.med != null && maxPart ? `<em style="left:${Math.min(100, a.med / maxPart * 100)}%"></em>` : ''}</span></button>
      <span class="dc"><span class="pill ${pill}">${pct(a.at)}</span>${difTxt}</span></div>`;
  }
  function cardArvore(r) {
    const j = S.idx[S.per], A = arvore(r);
    const ord = (l, nm) => l.sort((x, y) => ehNI(nm(x)) - ehNI(nm(y)) || (S.fOrd === 'vol' ? y.a.n - x.a.n : Math.abs(y.a.dif || 0) - Math.abs(x.a.dif || 0)));
    const defs = ord([...A.def.entries()].map(([k, s]) => ({ k, a: analisa(r, s, j) })).filter(x => x.a.n > 0 || (x.a.med || 0) > 0), x => nomeDef(x.k));
    const maxPart = Math.max(0.0001, ...defs.map(x => Math.max(x.a.at || 0, x.a.med || 0)));
    let h = '';
    for (const d of defs) {
      const cd = 'd:' + d.k, ab = S.aberto.has(cd);
      h += linhaFluxo(1, cd, nomeDef(d.k), d.a, ab, maxPart, true);
      if (!ab) continue;
      const probs = ord([...A.dp.entries()].filter(([k]) => +k.split(',')[0] === d.k).map(([k, s]) => ({ k, p: +k.split(',')[1], a: analisa(r, s, j) })).filter(x => x.a.n > 0 || (x.a.med || 0) > 0), x => nomeProb(x.p));
      for (const p of probs) {
        const cp = 'p:' + p.k, abp = S.aberto.has(cp);
        h += linhaFluxo(2, cp, nomeProb(p.p), p.a, abp, maxPart, true);
        if (!abp) continue;
        const sols = [];
        for (let f = 0; f < D.FD.length; f++) if (D.FD[f] === d.k && D.FP[f] === p.p) { const a = analisa(r, A.flw(f), j); if (a.n > 0 || (a.med || 0) > 0) sols.push({ f, a }); }
        for (const s of ord(sols, x => nomeSol(D.FS[x.f]))) h += linhaFluxo(3, 'f:' + s.f, nomeSol(D.FS[s.f]), s.a, false, maxPart, false);
      }
    }
    return `<div class="card" id="cArv">
      <div class="ch"><h2>Fluxos de atendimento <small>· ${esc(rotuloCurto(r.L[j]))}</small></h2></div>
      <div class="ford"><div class="seg mini"><button data-act="ford" data-k="vol" class="${S.fOrd === 'vol' ? 'on' : ''}">Maior volume</button><button data-act="ford" data-k="var" class="${S.fOrd === 'var' ? 'on' : ''}">Maior variação</button></div></div>
      <div class="fcab"><span></span><span>Defeito › Problema › Solução</span><span>% do total</span></div>
      ${h || '<div class="vazio2">Sem acionamentos neste período.</div>'}
      ${infoBtn('arv', `<p>Abra cada <b>defeito</b> para ver os <b>problemas</b> e, dentro deles, as <b>soluções</b>. O número ao lado do nome é a quantidade de acionamentos; à direita, a participação no total do ${unid()} e a diferença para a mediana ${demais()}.</p><p><b class="c-up">Rosa</b>: subiu mais de ${Math.round(DESVIO * 100)}% · <b class="c-dn">Verde</b>: caiu mais de ${Math.round(DESVIO * 100)}% (só com ${POUCO} acionamentos ou mais). A barra mostra a participação e o traço preto, a mediana. Toque no nome para ver a evolução.</p>`)}
    </div>`;
  }
  function pgFluxos() {
    const r = calc(S.per);
    return faixa() + cardDesvios(r) + cardArvore(r);
  }
  // detalhe de um nó (janela)
  function abrirFluxo(chave) {
    const r = calc(S.per), A = arvore(r), j = S.idx[S.per];
    const [t, k] = [chave.slice(0, 1), chave.slice(2)];
    let s, titulo, cam;
    if (t === 'd') { s = A.def.get(+k); titulo = nomeDef(+k); cam = 'Defeito'; }
    else if (t === 'p') { s = A.dp.get(k); const [d, p] = k.split(',').map(Number); titulo = nomeProb(p); cam = 'Defeito ' + nomeDef(d) + ' › Problema'; }
    else if (t === 'x') { const [dim, ix] = k.split(':'); s = porDim(r, dim).get(+ix); titulo = D.V[dim][+ix]; cam = FXNOME[dim] + ' · todos os fluxos'; }
    else { const f = +k; s = A.flw(f); titulo = nomeSol(D.FS[f]); cam = nomeDef(D.FD[f]) + ' › ' + nomeProb(D.FP[f]) + ' › Solução'; }
    if (!s) return;
    const a = analisa(r, s, j);
    const bg = document.createElement('div'); bg.className = 'sheet-bg';
    bg.innerHTML = `<div class="sheet" role="dialog" aria-label="Evolução do fluxo"><div class="stop"><h3><small>${esc(cam)}</small>${esc(titulo)}</h3><button class="sx" data-x>Fechar</button></div>
      <div class="dres"><div><b>${fmtInt(a.n)}</b><span>acionamentos</span></div><div><b>${pct(a.at)}</b><span>do total</span></div><div><b class="${a.tend === 'up' ? 'c-up' : a.tend === 'dn' ? 'c-dn' : ''}">${a.dif == null ? '—' : (a.dif > 0 ? '▲' : a.dif < 0 ? '▼' : '') + ' ' + pp(a.dif)}</b><span>vs mediana</span></div></div>
      <div class="dres" style="margin-top:0"><div><b>${pct(a.res)}</b><span>resolutividade</span></div><div><b>${pct(a.ind)}</b><span>indevido</span></div><div><b>${pct(a.med)}</b><span>mediana</span></div></div>
      <div class="lbl" style="margin:10px 0 6px">Participação no total ${porUnid()} · ${esc(rotuloCurto(r.L[j]))}</div>
      ${chartPart(a.part, r.L, a.med)}
      <div class="leg"><span><i style="background:#EC357D"></i>subiu</span><span><i style="background:#99CC33"></i>caiu</span><span><i style="background:#b48fd3"></i>perto da mediana</span><span><i class="tr"></i>mediana ${demais()}</span></div>
      <table style="margin-top:10px"><thead><tr><th>${S.per === 'DIA' ? 'Dia' : S.per === 'SEMANA' ? 'Semana' : 'Mês'}</th><th>Acion.</th><th>% total</th><th>Resol.</th></tr></thead><tbody>
      ${r.L.map((p, i) => i).reverse().slice(0, 14).map(i => `<tr class="${i === j ? 'sel' : ''}" style="cursor:default"><td>${esc(rotuloCurto(r.L[i]))}</td><td>${fmtInt(s[i * FS])}</td><td>${pct(a.part[i])}</td><td>${s[i * FS] ? pct(s[i * FS + 1] / s[i * FS]) : '—'}</td></tr>`).join('')}
      </tbody></table></div>`;
    bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-x]')) bg.remove(); });
    document.body.appendChild(bg);
  }

  // ---------------- Escolha do período ----------------
  function abrirPeriodo() {
    const L = lista(S.per), j = S.idx[S.per];
    const bg = document.createElement('div'); bg.className = 'sheet-bg';
    const fechar = () => bg.remove();
    if (S.per !== 'DIA') {
      bg.innerHTML = `<div class="sheet" role="dialog"><div class="stop"><h3>Escolha ${S.per === 'MES' ? 'o mês' : 'a semana'}</h3><button class="sx" data-x>Fechar</button></div><div class="plist">${L.map((p, i) => i).reverse().map(i => `<button data-i="${i}" class="${i === j ? 'on' : ''}">${esc(rotulo(L[i]))}<small>${L[i].parcial ? esc(parcialTxt(L[i])) : ''}</small></button>`).join('')}</div></div>`;
    } else {
      const meses = [...new Set(L.map(p => p.ini.slice(0, 7)))];
      let mi = meses.indexOf(L[j].ini.slice(0, 7));
      const desenha = () => {
        const mk = meses[mi], [y, m] = mk.split('-').map(Number), pri = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), nd = diasNoMes(y, m);
        const tem = new Map(L.map((p, i) => [p.ini, i]));
        let cel = WD.map((w, k) => `<i class="${k === 0 ? 'dom' : ''}">${w}</i>`).join('');
        for (let k = 0; k < pri; k++) cel += '<span></span>';
        for (let d = 1; d <= nd; d++) {
          const s = iso(y, m, d), i = tem.get(s), dom = new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0;
          cel += i == null ? `<span class="cd off">${d}</span>` : `<button class="cd${dom ? ' dom' : ''}${i === j ? ' on' : ''}" data-i="${i}">${d}</button>`;
        }
        bg.innerHTML = `<div class="sheet" role="dialog"><div class="stop"><h3>Escolha o dia</h3><button class="sx" data-x>Fechar</button></div>
          <div class="calnav"><button class="a" data-m="-1" ${mi <= 0 ? 'disabled' : ''} aria-label="Mês anterior">${IC.l}</button><b>${MESES_NOME[m - 1]} de ${y}</b><button class="a" data-m="1" ${mi >= meses.length - 1 ? 'disabled' : ''} aria-label="Próximo mês">${IC.r}</button></div>
          <div class="calg">${cel}</div><div class="hint">${S.wd >= 0 ? `Filtro "Só ${WDP[S.wd]}" ligado: só esses dias podem ser escolhidos.` : 'Só os dias que existem no arquivo podem ser escolhidos.'}</div></div>`;
      };
      desenha();
      bg.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { mi += +b.dataset.m; desenha(); e.stopPropagation(); } }, true);
    }
    bg.addEventListener('click', e => {
      if (e.target === bg || e.target.closest('[data-x]')) return fechar();
      const b = e.target.closest('[data-i]'); if (b) { S.idx[S.per] = +b.dataset.i; fechar(); render(); }
    });
    document.body.appendChild(bg);
  }

  // =====================================================================
  // ---------------- Página: Agora (tempo real) ----------------
  // Dados: AG_ARQ (hoje até o corte) e REF_ARQ (56 dias anteriores), ambos
  // do SELECT sql_agora/select_nexus_faixas_15min.sql, em faixas de 15 min.
  // Se o dia do arquivo não é hoje, é SIMULAÇÃO: o corte é o horário do relógio.
  // =====================================================================
  // os dois arquivos vêm no mesmo zip (a referência passa de 25 MB em texto)
  const AG_ZIP = 'SIMULACAO.zip';
  const AG_ARQ = 'SIMULACAO_1 (agora)', REF_ARQ = 'SIMULACAO_2 (referência)';
  const AG_QUER = /(^|\/)SIMULACAO_1[^/]*\.txt$/i, REF_QUER = /(^|\/)SIMULACAO_2[^/]*\.txt$/i;
  const AG_MED = ['QTD_ATENDIMENTOS', 'DEVIDO', 'INDEVIDO', 'IMPRODUTIVO', 'INDEFINIDO', 'ELEGIVEIS', 'USOU_ANTES', 'CG', 'RECHAMADAS'];
  const NM = AG_MED.length, NF = 96;                     // 9 quantidades · 96 faixas de 15 min
  const AG_DIM = ['CO', 'REDE', 'PRODUTO', 'TIPO_OS'];          // filtros do app (posições 0 a 3)
  const AG_FX = ['DEFEITO', 'PROBLEMA', 'SOLUCAO'];             // fluxo (posições 4 a 6)
  const AG_DIMS = [...AG_DIM, ...AG_FX];
  const AG_SEM = 8, AG_CORR = 28;                        // últimas 8 vezes do mesmo dia da semana · últimos 28 dias
  let AG = null, AGcarga = null, AGerro = null, agTimer = null;
  S.ag = { base: 'sem', modo: 'faixa', gran: 60, corteSel: null };   // corteSel: horário escolhido ao tocar numa barra/linha anterior

  async function lerArquivo(url) {
    const res = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    if (/\.zip$/i.test(url)) return (await unzip(await res.arrayBuffer())).texto;
    return await res.text();
  }
  // normaliza como a base D-1: vazio/NONE = Não identificado; CO só sigla; maiúsculas/minúsculas unificadas
  function agValor(c, v, uni) {
    v = (v || '').trim();
    if (!v || /^(null|none|\(null\))$/i.test(v)) return norm(NI);
    if (c === 'CO' && !/^[A-Za-z]{2,4}$/.test(v)) return norm(NI);
    const k = norm(v), u = uni[c];
    if (!u.has(k) || (u.get(k) === u.get(k).toUpperCase() && v !== v.toUpperCase())) u.set(k, v);
    return k;
  }
  function agLer(texto, nome, uni) {
    if (texto.charCodeAt(0) === 0xFEFF) texto = texto.slice(1);
    const lin = texto.split('\n'), cab = lin[0].replace(/\r$/, '').split('\t').map(s => s.trim().toUpperCase()), ix = {};
    cab.forEach((c, i) => { ix[c] = i; });
    const falta = ['DIA', 'FAIXA', ...AG_DIMS, ...AG_MED].filter(c => !(c in ix));
    if (falta.length) throw new Error(`${nome}: faltam colunas ${falta.join(', ')}`);
    const dias = [], dmap = new Map(), F = [], Dd = [], dims = AG_DIMS.map(() => []), M = [];
    let corte = '';
    for (let i = 1; i < lin.length; i++) {
      const l = lin[i].replace(/\r$/, ''); if (!l.trim()) continue;
      const f = l.split('\t'), dia = (f[ix.DIA] || '').trim().slice(0, 10), fx = /^(\d{1,2}):(\d{2})/.exec((f[ix.FAIXA] || '').trim());
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !fx) throw new Error(`${nome}, linha ${i + 1}: DIA ou FAIXA inválidos`);
      const fi = Math.floor((+fx[1] * 60 + +fx[2]) / 15);
      if (fi < 0 || fi >= NF) throw new Error(`${nome}, linha ${i + 1}: faixa fora do dia`);
      let d = dmap.get(dia); if (d === undefined) { d = dias.length; dmap.set(dia, d); dias.push(dia); }
      F.push(fi); Dd.push(d);
      AG_DIMS.forEach((c, k) => dims[k].push(agValor(c, f[ix[c]], uni)));
      for (const c of AG_MED) { const v = Number((f[ix[c]] || '0').trim()); if (!Number.isFinite(v) || v < 0) throw new Error(`${nome}, linha ${i + 1}: ${c} inválido`); M.push(v); }
      if ('CORTE' in ix && f[ix.CORTE] && f[ix.CORTE] > corte) corte = f[ix.CORTE].trim();
    }
    return { dias, F, Dd, dims, M: Float64Array.from(M), n: F.length, corte };
  }
  function agCarregar() {
    if (AGcarga) return AGcarga;
    AGerro = null;
    AGcarga = (async () => {
      try {
        const res = await fetch(AG_ZIP + '?t=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) throw new Error(`${AG_ZIP}: HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        const ta = (await unzip(buf, AG_QUER)).texto, tr = (await unzip(buf, REF_QUER)).texto;
        const uni = {}; AG_DIMS.forEach(c => { uni[c] = new Map(); });
        const a = agLer(ta, AG_ARQ, uni), r = agLer(tr, REF_ARQ, uni);
        if (!a.dias.length) throw new Error(`${AG_ARQ} não tem linhas (o dia ainda não começou?)`);
        const dia = [...a.dias].sort().pop();
        const refDias = r.dias.slice().sort().filter(d => d < dia);
        if (!refDias.length) throw new Error(`${REF_ARQ} não tem dias anteriores a ${fmtData(dia)}`);
        AG = { a, r, dia, refDias, uni, quando: Date.now(), cache: new Map() };
        AGerro = null;
      } catch (e) { AGerro = e.message; if (AG) AG.quando = Date.now(); }   // se já havia dados, continua mostrando os últimos válidos
      AGcarga = null;
      if (S.pg === 'agora') render();
    })();
    return AGcarga;
  }
  // corte em minutos desde 00:00 e se é simulação
  function agCorte() {
    const sim = AG.dia !== hojeIso(0);
    if (sim) { const d = new Date(); return { sim, min: Math.min(24 * 60 - 1, d.getHours() * 60 + d.getMinutes()) }; }
    const m = /(\d{2}):(\d{2})/.exec(AG.a.corte.slice(11) || ''); const d = new Date();
    return { sim, min: m ? +m[1] * 60 + +m[2] : d.getHours() * 60 + d.getMinutes() };
  }
  // soma por faixa com o filtro (pelo nome do valor, para valer o mesmo filtro das outras páginas)
  function agSoma(ds, nDias) {
    const fn = AG_DIM.map(c => S.fil[c] >= 0 ? norm(D.V[c][S.fil[c]]) : null);
    const key = (ds === AG.a ? 'A' : 'R') + fn.join('|');
    if (AG.cache.has(key)) return AG.cache.get(key);
    const out = new Float64Array(nDias * NF * NM), { F, Dd, dims, M } = ds;
    for (let i = 0; i < ds.n; i++) {
      let ok = true; for (let k = 0; k < 4; k++) if (fn[k] !== null && dims[k][i] !== fn[k]) { ok = false; break; }
      if (!ok) continue;
      const o = (Dd[i] * NF + F[i]) * NM, m = i * NM;
      for (let x = 0; x < NM; x++) out[o + x] += M[m + x];
    }
    AG.cache.set(key, out);
    return out;
  }
  // vetor de 9 quantidades de um dia, somando as faixas [f0, f1); com corte: a faixa aberta entra proporcional
  function agVet(arr, d, f0, f1, corte) {
    const v = new Float64Array(NM);
    for (let f = f0; f < f1; f++) {
      let p = 1;
      if (corte) { const ini = f * 15; if (ini >= corte.min) break; if (ini + 15 > corte.min) p = (corte.min - ini) / 15; }
      const o = (d * NF + f) * NM; for (let x = 0; x < NM; x++) v[x] += arr[o + x] * p;
    }
    return v;
  }
  const AGI = {
    vol: { nome: 'Acionamentos', maior: true, n: true, f: v => v[0] },
    indev: { nome: 'Acionamento indevido', maior: true, f: v => v[1] + v[2] > 0 ? v[2] / (v[1] + v[2]) : null, q: v => v[2], qn: 'Indevidos' },
    resol: { nome: 'Resolutividade', maior: false, f: v => v[0] > 0 ? (v[0] - v[8]) / v[0] : null, q: v => v[0] - v[8], qn: 'Resolvidos' },
    usab: { nome: 'Usabilidade do MagicTool', maior: false, f: v => v[5] > 0 ? v[6] / v[5] : null, q: v => v[6], qn: 'Usaram antes' },
    cg: { nome: 'Acionamento Centro de Gerência', maior: true, f: v => v[0] > 0 ? v[7] / v[0] : null, q: v => v[7], qn: 'Acionaram o CG' }
  };
  // métrica do gráfico: na visão por faixa, a resolutividade mostra as rechamadas da faixa
  function agMetr(k, acum) {
    if (k === 'resol' && !acum) return { maior: true, n: true, f: v => v[8], rot: 'Rechamadas' };
    const I = AGI[k]; return { maior: I.maior, n: !!I.n, f: I.f, rot: I.n ? 'Acionamentos' : I.nome };
  }
  function agDias() {
    const dw = wdDe(AG.dia), L = AG.refDias;
    const sel = S.ag.base === 'sem' ? L.filter(d => wdDe(d) === dw).slice(-AG_SEM) : L.slice(-AG_CORR);
    return sel.map(d => AG.r.dias.indexOf(d));
  }
  const fmtHM = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const agBaseTxt = () => S.ag.base === 'sem' ? `mediana das últimas ${AG_SEM} ${WDP[wdDe(AG.dia)]}` : `mediana dos últimos ${AG_CORR} dias`;
  // todas as contas da página para o filtro, a base e o corte atuais
  function agContas() {
    const vivo = agCorte(), sel = S.ag.corteSel != null && S.ag.corteSel < vivo.min;
    const corte = sel ? { sim: vivo.sim, min: S.ag.corteSel, sel: true } : vivo, A = agSoma(AG.a, AG.a.dias.length), R = agSoma(AG.r, AG.r.dias.length), dA = AG.a.dias.indexOf(AG.dia), ds = agDias();
    // hoje: em simulação a faixa aberta entra proporcional; em produção os dados já são parciais
    const hojeCorte = corte.sim || corte.sel ? corte : { min: corte.min + 15 - (corte.min % 15) };
    // último intervalo com tempo antes do corte; se o corte cai na virada, ele está completo (não fica hachurado)
    const g = S.ag.gran, b = g / 15, nB = NF / b, ob = Math.max(0, Math.ceil(corte.min / g) - 1), frac = (corte.min - ob * g) / g;
    // com um horário escolhido, os intervalos entre ele e o agora continuam aparecendo (mais claros) para dar para voltar
    const hojeVivo = vivo.sim ? vivo : { min: vivo.min + 15 - (vivo.min % 15) }, obV = sel ? Math.max(0, Math.ceil(vivo.min / g) - 1) : ob;
    const bins = [];
    for (let i = 0; i < nB; i++) {
      const f0 = i * b, f1 = f0 + b, ult = i === ob, aberto = ult && frac < 1, futuro = i > obV, apos = i > ob && !futuro, vivoUlt = apos && i === obV;
      const lim = ult ? hojeCorte : vivoUlt ? hojeVivo : null, limR = ult ? corte : vivoUlt ? vivo : null;
      const hj = futuro ? null : agVet(A, dA, f0, f1, lim);
      const hjAc = futuro ? null : agVet(A, dA, 0, f1, lim);
      const ref = ds.map(d => agVet(R, d, f0, f1, limR)), refCheio = aberto || vivoUlt ? ds.map(d => agVet(R, d, f0, f1, null)) : ref;
      const refAc = ds.map(d => agVet(R, d, 0, f1, limR)), refAcCheio = aberto || vivoUlt ? ds.map(d => agVet(R, d, 0, f1, null)) : refAc;
      bins.push({ i, ini: i * g, fim: i * g + g, ult, aberto, futuro, apos, vivoUlt, hj, hjAc, ref, refCheio, refAc, refAcCheio });
    }
    // faixa visível: do primeiro ao último intervalo com movimento (hoje ou na referência)
    const temMov = x => (x.hj && x.hj[0] > 0) || x.refCheio.some(v => v[0] > 0);
    let i0 = bins.findIndex(temMov), i1 = bins.length - 1 - [...bins].reverse().findIndex(temMov);
    if (i0 < 0) { i0 = 0; i1 = bins.length - 1; }
    i0 = Math.min(i0, ob); i1 = Math.max(i1, Math.min(obV, bins.length - 1));
    const hoje = agVet(A, dA, 0, NF, hojeCorte), refCorte = ds.map(d => agVet(R, d, 0, NF, corte)), refDia = ds.map(d => agVet(R, d, 0, NF, null));
    return { corte, vivo, hojeCorte, dA, ds, bins: bins.slice(i0, i1 + 1), ob, frac, hoje, refCorte, refDia, nDias: ds.length };
  }
  const medDe = (vs, f) => mediana(vs.map(f).filter(x => x != null && isFinite(x)));

  function agFaixa(c) {
    const tx = c.corte.sim ? `Simulação: ${diaCurto(AG.dia)} como se fosse hoje` : 'Ao vivo';
    if (c.corte.sel) return `<div class="agsel"><span>Vendo até <b>${fmtHM(c.corte.min)}</b>, como se fosse esse horário</span><button class="chip" data-act="agcorte" data-m="-1">Voltar para agora</button></div>`;
    if (AGerro) return `<div class="bstrip bad"><button>${IC.al}<span class="tx">Atualização falhou: mostrando a última foto</span><span class="ate">${fmtHM(c.corte.min)}</span></button></div>`;
    return `<div class="bstrip ${c.corte.sim ? 'warn' : ''}"><button data-act="faixa" aria-expanded="false">${c.corte.sim ? IC.al : IC.ok}<span class="tx">${esc(tx)}</span><span class="ate">foto às ${fmtHM(c.corte.min)}</span></button></div>`;
  }
  function agControles() {
    const sb = [['sem', 'Mesmo dia da semana'], ['corr', 'Dias corridos']], sm = [['faixa', 'Por faixa'], ['acum', 'Acumulado']], sg = [[15, '15 min'], [30, '30 min'], [60, '1 hora']];
    return `<div class="agctl"><div class="seg">${sb.map(([k, n]) => `<button data-act="agbase" data-k="${k}" class="${S.ag.base === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="agctl2"><div class="seg mini">${sm.map(([k, n]) => `<button data-act="agmodo" data-k="${k}" class="${S.ag.modo === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="seg mini">${sg.map(([k, n]) => `<button data-act="aggran" data-k="${k}" class="${S.ag.gran === k ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>`;
  }
  function agFmt(v, n) { return v == null || !isFinite(v) ? '—' : n ? fmtInt(v) : ppc(v); }
  // gráfico de um indicador: barras de hoje coloridas pela mediana da faixa; depois do agora, o esperado em barras claras
  function agChart(c, k) {
    const acum = S.ag.modo === 'acum', mt = agMetr(k, acum), bs = c.bins, n = bs.length;
    const cw = Math.max(300 / n, 21), PWc = cw * n, Wc = PWc + 38, H = 140, T = 20, bw = Math.min(26, cw * .62);
    const vals = bs.map(x => {
      const hv = x.futuro ? null : mt.f(acum ? x.hjAc : x.hj);
      const med = medDe(acum ? x.refAc : x.ref, mt.f), medCheio = medDe(acum ? x.refAcCheio : x.refCheio, mt.f);
      return { x, hv, med, medCheio };
    });
    const top = Math.max(...vals.map(v => Math.max(v.hv || 0, v.medCheio || 0, v.med || 0)), mt.n ? 1 : 0.01) * 1.15, Y = v => H - v / top * (H - T);
    const rotulos = S.ag.gran === 60;   // em 15 e 30 min só a faixa aberta leva número (os demais encavalariam)
    let s = `<svg class="chart" viewBox="0 0 ${Wc} ${H + 34}" style="width:${Wc > W ? Wc / W * 100 + '%' : '100%'}" role="img" aria-label="${esc(AGI[k].nome)} ${acum ? 'acumulado' : 'por faixa'}">${hach('hA' + k)}`;
    const pts = [];
    vals.forEach((v, j) => {
      const cx = j * cw + cw / 2, x = v.x;
      if (x.futuro) {
        if (v.medCheio != null) s += `<rect x="${cx - bw / 2}" y="${Y(v.medCheio)}" width="${bw}" height="${Math.max(1, H - Y(v.medCheio))}" rx="3" fill="#f3ecf9" stroke="#d5bfe7" stroke-dasharray="3 2"/>`;
      } else if (v.hv != null) {
        const st = sta(v.hv, v.med, mt.maior);
        // depois do horário escolhido: a barra fica clara (mantém a cor) e continua tocável para avançar de novo
        s += `<g${x.apos ? ' class="apos" opacity=".3"' : ''}><rect class="bar" x="${cx - bw / 2}" y="${Y(v.hv)}" width="${bw}" height="${Math.max(1, H - Y(v.hv))}" rx="3" fill="${COR[st]}"/>`;
        if (x.aberto || (x.vivoUlt && (c.vivo.min % S.ag.gran))) s += `<rect x="${cx - bw / 2}" y="${Y(v.hv)}" width="${bw}" height="${Math.max(1, H - Y(v.hv))}" rx="3" fill="url(#hA${k})"/>`;
        if (rotulos || x.aberto) s += `<text x="${cx}" y="${Y(v.hv) - 4}" text-anchor="middle" font-size="${cw < 26 ? 7.5 : 8.5}" font-weight="${x.aberto ? 800 : 650}" fill="#1f1530" ${halo}>${agFmt(v.hv, mt.n)}</text>`;
        s += '</g>';
      }
      if (v.medCheio != null) pts.push(`${cx},${Y(v.medCheio)}`);
      if (!x.futuro) s += `<rect class="col" data-act="agcorte" data-m="${x.fim}" x="${j * cw}" y="0" width="${cw}" height="${H + 20}" fill="transparent"/>`;
      const rot = S.ag.gran === 60 ? `${x.ini / 60}h` : fmtHM(x.ini);
      if (S.ag.gran === 60 || x.ini % 60 === 0 || x.ult || x.vivoUlt) s += `<text x="${cx}" y="${H + 14}" text-anchor="middle" font-size="9.5" font-weight="${x.ult ? 800 : 600}" fill="${x.ult ? '#642A90' : x.apos ? '#b3a9c0' : '#5b5068'}">${rot}</text>`;
    });
    if (pts.length > 1) s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#3a2d4a" stroke-width="1.4" stroke-dasharray="5 4"/>`;
    const jA = vals.findIndex(v => v.x.ult);
    if (jA >= 0) {
      // com horário escolhido: faixa lilás sobre o intervalo escolhido e uma linha tracejada clara no agora
      if (c.corte.sel) {
        s += `<rect x="${jA * cw + 1}" y="0" width="${cw - 2}" height="${H + 20}" rx="4" fill="#642A90" opacity=".08"/>`;
        const jV = vals.findIndex(v => v.x.vivoUlt);
        if (jV >= 0) { const xv = jV * cw + cw * ((c.vivo.min - vals[jV].x.ini) / S.ag.gran); s += `<line x1="${xv}" x2="${xv}" y1="16" y2="${H}" stroke="#b48fd3" stroke-width="1.2" stroke-dasharray="3 3"/>`; }
      }
      const xa = jA * cw + cw * c.frac, esq = xa > (n * cw) - 80; s += `<line x1="${xa}" x2="${xa}" y1="4" y2="${H}" stroke="#642A90" stroke-width="1.5"/><text x="${esq ? xa - 3 : xa + 3}" y="12" font-size="9" font-weight="800" fill="#642A90" text-anchor="${esq ? 'end' : 'start'}" ${halo}>${c.corte.sel ? 'vendo até' : 'agora'} ${fmtHM(c.corte.min)}</text>`;
    }
    s += '</svg>';
    return `<div class="agscroll">${s}</div>`;
  }
  const agLeg = () => `<div class="leg"><span><i style="background:#99CC33"></i>Normal</span><span><i style="background:#FF9901"></i>Em atenção</span><span><i style="background:#EC357D"></i>Crítico</span>${S.ag.corteSel != null ? '<span><i style="background:#c9b3dd"></i>depois do horário escolhido (toque para avançar)</span>' : ''}<span><i style="background:#f3ecf9;border:1px dashed #b48fd3"></i>ainda vai acontecer</span><span><i class="tr"></i>${esc(agBaseTxt())}</span></div>`;
  function agComp(v, med, I) {
    if (v == null || med == null) return '';
    if (I.n) { const d = med ? v / med - 1 : 0; return `<div class="vs"><b class="${d > 0.0005 ? 'dn' : 'up'}">${d > 0 ? '▲' : '▼'} ${pct(Math.abs(d), 0)}</b> vs esperado até agora (<b>${fmtInt(med)}</b>, ${esc(agBaseTxt())})</div>`; }
    const d = v - med, pior = I.maior ? d > 0 : d < 0;
    return `<div class="vs"><b class="${Math.abs(d) < .0005 ? 'neu' : pior ? 'dn' : 'up'}">${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${pp(d)}</b> vs esperado até agora (<b>${pct(med)}</b>, ${esc(agBaseTxt())})</div>`;
  }
  function agCardVol(c) {
    const I = AGI.vol, v = c.hoje[0], med = medDe(c.refCorte, I.f), medDia = medDe(c.refDia, I.f), st = sta(v, med, true);
    const proj = med ? v * medDia / med : null;
    const tipos = [1, 2, 3, 4].map((x, k) => ({ k, q: c.hoje[x], e: medDe(c.refCorte, w => w[x]) }));
    const acum = S.ag.modo === 'acum';
    return `<div class="card" id="cAgVol">
      <div class="navrow" style="justify-content:space-between"><b style="font-size:18px">${esc(diaCurto(AG.dia))} · ${fmtHM(c.corte.min)}</b><span class="livre${c.corte.sim ? ' sim' : ''}"><i></i>${c.corte.sim ? 'Simulação' : 'Ao vivo'}</span></div>
      ${capsulas()}
      <div class="divi" style="margin-top:10px"><div class="lbl2"><span class="lbl">Acionamentos até ${c.corte.sel ? fmtHM(c.corte.min) : 'agora'}</span></div>
      <div class="hero"><span class="big num">${fmtInt(v)}</span><span class="pill ${st}">${STXT[st]}</span></div>
      ${agComp(v, med, I)}
      ${proj != null ? `<div class="prog"><i style="width:${Math.min(100, v / Math.max(proj, medDia || 0) * 100)}%;background:${COR[st]}"></i><em style="left:${Math.min(100, med / Math.max(proj, medDia || 0) * 100)}%"></em></div>` : ''}
      <div class="stats"><div class="st"><div class="k">Projeção do dia</div><div class="v">${proj != null ? fmtInt(proj) : '—'}</div>${proj != null && medDia ? `<div class="x ${proj > medDia ? 'c-bad' : 'c-ok'}">${proj >= medDia ? '+' : '−'}${pct(Math.abs(proj / medDia - 1), 0)}</div>` : ''}</div><div class="st"><div class="k">Esperado do dia</div><div class="v">${medDia != null ? fmtInt(medDia) : '—'}</div></div><div class="st"><div class="k">Falta para fechar</div><div class="v">${proj != null ? fmtInt(Math.max(0, proj - v)) : '—'}</div></div></div></div>
      <div class="divi"><div class="lbl2"><span class="lbl">Acionamentos · ${acum ? 'acumulado' : S.ag.gran === 60 ? 'por hora' : `a cada ${S.ag.gran} min`}</span></div>${agChart(c, 'vol')}${agLeg()}</div>
      <div class="divi"><div class="lbl2"><span class="lbl">Por tipo até ${fmtHM(c.corte.min)}</span><span class="lbl lsum">traço = esperado</span></div>
      <div class="gl">${(() => { const esc_ = Math.max(1, ...tipos.map(t => Math.max(t.q, t.e || 0))) * 1.08; return tipos.map(t => { const stt = sta(t.q, t.e, true); return `<div class="gi"><span class="gt"><span class="gn"><b><i class="tdot" style="background:${TIPO_COR[t.k]}"></i>${TIPO_NOME[t.k]}</b><small>esperado ${t.e != null ? fmtInt(t.e) : '—'}</small></span><span class="gv c-${stt}">${fmtInt(t.q)}<small>${t.e ? (t.q >= t.e ? '+' : '−') + pct(Math.abs(t.q / t.e - 1), 0) : ''}</small></span></span><span class="gtr"><i style="width:${t.q / esc_ * 100}%;background:${COR[stt]}"></i>${t.e != null ? `<em class="gref" style="left:${t.e / esc_ * 100}%"></em>` : ''}</span></div>`; }).join(''); })()}</div></div>
      ${infoBtn('agvol', `<p><b>Esperado até agora</b> = ${esc(agBaseTxt())}, cada dia somado até o mesmo horário (a faixa em andamento entra proporcional aos minutos já passados).</p><p><b>Projeção do dia</b> = acionamentos até agora × (esperado do dia ÷ esperado até agora). Se o dia está 10% acima do normal neste horário, a projeção fecha 10% acima.</p><p>Mais acionamentos que o esperado é pior: até 10% acima é Em atenção; mais que isso, Crítico. Vale também para cada tipo.</p><p><b>Toque numa barra ou linha anterior</b> para ver a página como estava no fim daquele intervalo; "Voltar para agora" retorna ao horário atual.</p>`)}
    </div>`;
  }
  function agCardInd(c, k) {
    const I = AGI[k], acum = S.ag.modo === 'acum', v = I.f(c.hoje), med = medDe(c.refCorte, I.f), st = sta(v, med, I.maior), mt = agMetr(k, acum);
    const rot = k === 'resol' && !acum ? `Rechamadas ${S.ag.gran === 60 ? 'por hora' : `a cada ${S.ag.gran} min`}` : `${I.nome} · ${acum ? 'acumulado' : S.ag.gran === 60 ? 'por hora' : `a cada ${S.ag.gran} min`}`;
    const info = {
      indev: '<p><b>% Indevido = indevidos ÷ (devidos + indevidos)</b>, com a regra do MagicTool. Quanto menor, melhor.</p>',
      resol: '<p><b>Resolutividade até o horário = ligações sem rechamada ÷ ligações do dia.</b> Uma ligação deixa de contar como resolvida quando a mesma atividade liga de novo no mesmo dia; o histórico é visto como estava no mesmo horário. Quanto maior, melhor.</p><p>Na visão <b>por faixa</b> aparecem as rechamadas que aconteceram em cada intervalo (quanto mais, pior), para achar os picos.</p>',
      usab: '<p><b>Usabilidade = usaram o MagicTool antes de ligar ÷ acionamentos elegíveis</b> (fluxos com funcionalidade). Quanto maior, melhor.</p>',
      cg: '<p><b>% CG = acionaram o Centro de Gerência (ID_GPS preenchido) ÷ acionamentos.</b> Quanto menor, melhor.</p>'
    }[k];
    return `<div class="card" id="cAg_${k}">
      <div class="ch"><h2>${esc(I.nome)} <small>· até ${fmtHM(c.corte.min)}</small></h2></div>
      <div class="hero"><span class="big md num">${pct(v)}</span><span class="pill ${st}">${STXT[st]}</span></div>
      ${agComp(v, med, I)}
      <div class="stats"><div class="st"><div class="k">${I.qn}</div><div class="v">${fmtInt(I.q(c.hoje))}</div></div><div class="st"><div class="k">Esperado até agora</div><div class="v">${pct(med)}</div></div></div>
      <div class="divi"><div class="lbl2"><span class="lbl">${rot}</span></div>${agChart(c, k)}${agLeg()}</div>
      ${infoBtn('ag' + k, info + `<p>A cor de cada barra compara com a ${esc(agBaseTxt())} naquele mesmo intervalo: até 10% pior é Em atenção; mais que isso, Crítico. A faixa em andamento aparece hachurada.</p>`)}
    </div>`;
  }
  // ---- Por grupo (Agora): cada CO / Produto / Rede / Tipo de OS até o corte × o esperado do grupo no mesmo horário ----
  S.agG = { tab: 'CO', met: 'vol', st: '' };
  function agPorValor(ds, k, dias, corte) {           // valor -> um vetor de 9 quantidades por dia, até o corte
    const fn = AG_DIM.map(c => S.fil[c] >= 0 ? norm(D.V[c][S.fil[c]]) : null), pos = new Map(dias.map((d, i) => [d, i])), out = new Map();
    const { F, Dd, dims, M } = ds;
    for (let i = 0; i < ds.n; i++) {
      const di = pos.get(Dd[i]); if (di === undefined) continue;
      let ok = true; for (let q = 0; q < 4; q++) if (fn[q] !== null && dims[q][i] !== fn[q]) { ok = false; break; }
      if (!ok) continue;
      const ini = F[i] * 15; if (ini >= corte.min) continue;
      const p = ini + 15 > corte.min ? (corte.min - ini) / 15 : 1, v = dims[k][i];
      let a = out.get(v); if (!a) { a = new Float64Array(dias.length * NM); out.set(v, a); }
      const o = di * NM, m = i * NM; for (let x = 0; x < NM; x++) a[o + x] += M[m + x] * p;
    }
    return out;
  }
  // cápsulas que filtram a lista pelo status; tocar de novo (ou em Todos) mostra tudo
  function agStCaps(act, itens, sel) {
    const n = { ok: 0, warn: 0, bad: 0 }; itens.forEach(x => { if (x.st in n) n[x.st]++; });
    const b = (k, nome, q) => `<button class="stc${sel === k ? ' on' : ''}${k ? ' ' + k : ''}" data-act="${act}" data-k="${k}" aria-pressed="${sel === k}">${k ? `<i style="background:${COR[k]}"></i>` : ''}${nome}${k ? ` <b>${q}</b>` : ''}</button>`;
    return `<div class="stcaps">${b('', 'Todos')}${b('ok', 'Normal', n.ok)}${b('warn', 'Em atenção', n.warn)}${b('bad', 'Crítico', n.bad)}</div>`;
  }
  const agStVazio = st => `<div class="vazio2">Nenhum item ${STXT[st].toLowerCase()} até este horário.</div>`;
  function agGrupos(c) {
    const g = S.agG, k = AG_DIM.indexOf(g.tab), I = g.met === 'vol' ? AGI.vol : AGI[g.met];
    const hj = agPorValor(AG.a, k, [c.dA], c.hojeCorte), rf = agPorValor(AG.r, k, c.ds, c.corte);
    const nomeDe = key => key === norm(NI) ? NI : (AG.uni[g.tab].get(key) || key);
    const itens = [...new Set([...hj.keys(), ...rf.keys()])].map(key => {
      const h = hj.get(key) || new Float64Array(NM), r = rf.get(key), refs = r ? c.ds.map((d, i) => r.subarray(i * NM, (i + 1) * NM)) : [];
      const v = I.f(h), med = refs.length ? medDe(refs, I.f) : null, nome = nomeDe(key);
      return { key, nome, n: h[0], v, med, idx: D.V[g.tab].findIndex(x => norm(x) === key) };
    }).filter(x => x.n > 0 || (x.med || 0) > 0);
    itens.sort((a, b) => ehNI(a.nome) - ehNI(b.nome) || (g.met === 'vol' ? b.n - a.n : (b.v ?? -1) - (a.v ?? -1) || b.n - a.n));
    itens.forEach(x => { x.st = g.met !== 'vol' && x.n < POUCO ? 'na' : sta(x.v, x.med, I.maior); });
    const vis = g.st ? itens.filter(x => x.st === g.st) : itens;
    const escala = Math.max(...vis.map(x => Math.max(x.v || 0, x.med || 0)), g.met === 'vol' ? 1 : 0.01) * 1.08;
    const lin = vis.map(x => {
      const st = x.st, sel = x.idx >= 0 && S.fil[g.tab] === x.idx;
      const val = g.met === 'vol' ? fmtInt(x.n) : pct(x.v), esp = x.med == null ? '—' : g.met === 'vol' ? fmtInt(x.med) : pct(x.med);
      const dif = x.med == null || x.v == null ? '' : g.met === 'vol' ? (x.med ? `${x.v >= x.med ? '+' : '−'}${pct(Math.abs(x.v / x.med - 1), 0)}` : '') : `${x.v >= x.med ? '▲' : '▼'} ${pp(x.v - x.med)}`;
      const tag = x.idx >= 0 ? `button class="gi${sel ? ' sel' : ''}" data-act="gsel" data-k="${g.tab}" data-v="${x.idx}"` : 'div class="gi"';
      return `<${tag}><span class="gt"><span class="gn"><b>${esc(x.nome)}</b><small>esperado ${esp}${g.met !== 'vol' ? ` · ${fmtInt(x.n)} acion.` : ''}</small></span><span class="gv c-${st}">${val}<small>${dif}</small></span></span>
        <span class="gtr"><i style="width:${(x.v || 0) / escala * 100}%;background:${COR[st]}"></i>${x.med != null ? `<em class="gref" style="left:${x.med / escala * 100}%"></em>` : ''}</span></${tag.split(' ')[0]}>`;
    }).join('');
    return `<div class="card" id="cAgGrupos">
      <div class="ch"><h2>Por grupo <small>· até ${fmtHM(c.corte.min)}</small></h2></div>
      <div class="seg abas">${GTAB.map(([kk, n]) => `<button data-act="aggtab" data-k="${kk}" class="${g.tab === kk ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="met"><div class="seg mini">${GMET.map(([kk, n]) => `<button data-act="aggmet" data-k="${kk}" class="${g.met === kk ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      ${agStCaps('aggst', itens, g.st)}
      <div class="gl">${lin || (g.st ? agStVazio(g.st) : '<div class="vazio2">Sem acionamentos até este horário.</div>')}</div>
      <div class="gleg"><i></i>traço = esperado do grupo neste horário (${esc(agBaseTxt())})</div>
      ${infoBtn('aggrupos', `<p>Cada grupo até ${fmtHM(c.corte.min)} comparado com o <b>próprio esperado</b> no mesmo horário (${esc(agBaseTxt())}). A cor segue a regra do app: até 10% pior que o esperado é Em atenção; mais que isso, Crítico. Em Acionamentos, mais que o esperado é pior.</p><p>${g.met === 'vol' ? '' : `Grupos com menos de ${POUCO} acionamentos ficam cinza. `}Toque num grupo para filtrar o app inteiro por ele.</p><p>As cápsulas <b>Normal, Em atenção e Crítico</b> mostram só os grupos daquele status. Toque de novo ou em <b>Todos</b> para ver todos.</p>`)}
    </div>`;
  }
  // ---- Por fluxo (Agora): Defeito / Problema / Solução até o corte × o esperado de cada um no mesmo horário ----
  S.agF = { tab: 'DEFEITO', met: 'vol', outros: false, st: '' };
  function agFluxo(c) {
    const g = S.agF, k = AG_DIMS.indexOf(g.tab), I = g.met === 'vol' ? AGI.vol : AGI[g.met], nd = c.ds.length;
    const hj = agPorValor(AG.a, k, [c.dA], c.hojeCorte), rf = agPorValor(AG.r, k, c.ds, c.corte);
    const nomeDe = key => key === norm(NI) ? NI : (AG.uni[g.tab].get(key) || key);
    const conta = (h, r) => {                       // r: vetor de nd dias × NM
      const refs = r ? Array.from({ length: nd }, (_, i) => r.subarray(i * NM, (i + 1) * NM)) : [];
      return { n: h[0], v: I.f(h), med: refs.length ? medDe(refs, I.f) : null };
    };
    const itens = [...new Set([...hj.keys(), ...rf.keys()])].map(key => {
      const h = hj.get(key) || new Float64Array(NM), r = rf.get(key);
      return { key, nome: nomeDe(key), h, r, ...conta(h, r) };
    }).filter(x => x.n > 0 || (x.med || 0) >= 1);    // some o que não aconteceu hoje e quase nunca acontece neste horário
    const pouco = x => g.met === 'vol' ? x.n < POUCO && (x.med || 0) < POUCO : x.n < POUCO;
    itens.sort((a, b) => {
      const ni = ehNI(a.nome) - ehNI(b.nome); if (ni) return ni;
      if (g.met === 'vol') return b.n - a.n || (b.med || 0) - (a.med || 0);
      const ra = !pouco(a), rb = !pouco(b); if (ra !== rb) return ra ? -1 : 1;
      if (a.v == null || b.v == null) return a.v == null ? (b.v == null ? b.n - a.n : 1) : -1;
      return (b.v - a.v) || b.n - a.n;
    });
    itens.forEach(x => { x.st = pouco(x) ? 'na' : sta(x.v, x.med, I.maior); });
    // com um status escolhido aparecem TODOS os itens daquele status (sem agrupar em Outros)
    const filt = g.st ? itens.filter(x => x.st === g.st) : null;
    const top = filt || itens.slice(0, FXTOP), resto = filt ? [] : itens.slice(FXTOP);
    let out = null;
    if (resto.length) {                              // Outros: soma do resto, hoje e em cada dia de referência
      const h = new Float64Array(NM), r = new Float64Array(nd * NM);
      for (const x of resto) { for (let q = 0; q < NM; q++) h[q] += x.h[q]; if (x.r) for (let q = 0; q < r.length; q++) r[q] += x.r[q]; }
      out = { nome: 'Outros', h, r, ...conta(h, r) };
      out.st = pouco(out) ? 'na' : sta(out.v, out.med, I.maior);
    }
    const vis = top.concat(out ? [out] : [], out && g.outros ? resto : []);
    const escala = Math.max(...vis.map(x => Math.max(x.v || 0, x.med || 0)), g.met === 'vol' ? 1 : 0.01) * 1.08;
    const linha = (x, attrs, nome, extra = '') => {
      const st = x.st;
      const val = x.v == null ? '—' : g.met === 'vol' ? fmtInt(x.n) : pct(x.v), esp = x.med == null ? '—' : g.met === 'vol' ? fmtInt(x.med) : pct(x.med);
      const dif = x.med == null || x.v == null ? '' : g.met === 'vol' ? (x.med >= 1 ? `${x.v >= x.med ? '+' : '−'}${pct(Math.abs(x.v / x.med - 1), 0)}` : 'novo') : `${x.v >= x.med ? '▲' : '▼'} ${pp(x.v - x.med)}`;
      return `<${attrs ? `button class="gi${extra}" ${attrs}` : `div class="gi${extra}"`}><span class="gt"><span class="gn"><b>${nome}</b><small>esperado ${esp}${g.met !== 'vol' ? ` · ${fmtInt(x.n)} acion.` : ''}</small></span><span class="gv c-${st}">${val}<small>${dif}</small></span></span>
        <span class="gtr"><i style="width:${(x.v || 0) / escala * 100}%;background:${COR[st]}"></i>${x.med != null ? `<em class="gref" style="left:${x.med / escala * 100}%"></em>` : ''}</span></${attrs ? 'button' : 'div'}>`;
    };
    const abre = x => { const i = D && D.V[g.tab] ? D.V[g.tab].findIndex(v => norm(v) === x.key) : -1; return i >= 0 ? `data-act="fluxo" data-n="x:${g.tab}:${i}"` : ''; };
    let h = top.map(x => linha(x, abre(x), esc(x.nome))).join('');
    if (out) {
      h += linha(out, `data-act="agfxoutros" aria-expanded="${g.outros}"`, `<span class="oc">${IC.tg}</span>Outros <span class="oq">(${resto.length})</span>`, ' outros' + (g.outros ? ' aberto' : ''));
      if (g.outros) h += resto.map(x => linha(x, abre(x), esc(x.nome), ' sub')).join('') + `<button class="chip recolhe" data-act="agfxoutros">Recolher os outros</button>`;
    }
    return `<div class="card" id="cAgFluxo">
      <div class="ch"><h2>Por fluxo <small>· até ${fmtHM(c.corte.min)}</small></h2></div>
      <div class="seg abas">${FXTAB.map(([kk, n]) => `<button data-act="agfxtab" data-k="${kk}" class="${g.tab === kk ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="met"><div class="seg mini">${GMET.map(([kk, n]) => `<button data-act="agfxmet" data-k="${kk}" class="${g.met === kk ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      ${agStCaps('agfxst', itens, g.st)}
      <div class="gl">${h || (g.st ? agStVazio(g.st) : '<div class="vazio2">Sem acionamentos até este horário.</div>')}</div>
      <div class="gleg"><i></i>traço = esperado de cada item neste horário (${esc(agBaseTxt())})</div>
      ${infoBtn('agfluxo', `<p>Cada ${FXNOME[g.tab].toLowerCase()} até ${fmtHM(c.corte.min)} comparado com o <b>próprio esperado</b> no mesmo horário (${esc(agBaseTxt())}). A cor segue a regra do app: até 10% pior que o esperado é Em atenção; mais que isso, Crítico. Em Acionamentos, mais que o esperado é pior; <b>novo</b> = item que normalmente não aparece neste horário.</p><p>Aparecem os ${FXTOP} primeiros${g.met === 'vol' ? ' em volume' : g.met === 'indev' ? ' com maior % indevido' : ' com maior resolutividade'}; o restante fica somado em <b>Outros</b>, que abre a lista completa. Itens com menos de ${POUCO} acionamentos${g.met === 'vol' ? ' (hoje e no esperado)' : ''} ficam cinza. O filtro de CO, Rede, Produto e Tipo de OS vale aqui também. Toque num item para ver a evolução dele nos dias fechados.</p><p>As cápsulas <b>Normal, Em atenção e Crítico</b> mostram só os itens daquele status (todos, sem agrupar em Outros), com a quantidade de cada um. Toque de novo ou em <b>Todos</b> para ver a lista completa.</p>`)}
    </div>`;
  }
  function agTabela(c) {
    const acum = false, linhas = c.bins.filter(x => !x.futuro).reverse();
    const cel = (v, med, maior, n) => v == null ? '—' : `<span class="pill ${sta(v, med, maior)}">${n ? fmtInt(v) : pct(v)}</span>`;
    return `<div class="card" id="cAgTab"><div class="ch"><h2>${S.ag.gran === 60 ? 'Hora a hora' : `A cada ${S.ag.gran} minutos`}</h2></div>
      <table><thead><tr><th>Faixa</th><th>Hoje</th><th>Esperado</th><th>Indev.</th><th>Usab.</th><th>CG</th></tr></thead><tbody>
      ${linhas.map(x => {
        const e = medDe(x.ref, AGI.vol.f), hv = x.hj[0];
        return `<tr data-act="agcorte" data-m="${x.fim}" class="${x.ult ? 'sel' : x.apos ? 'apos' : ''}"><td>${S.ag.gran === 60 ? x.ini / 60 + 'h' : fmtHM(x.ini)}${x.ult ? ` <small class="parc">${c.corte.sel ? 'vendo até' : 'agora'}</small>` : x.vivoUlt ? ' <small class="parc">agora</small>' : ''}</td><td>${cel(hv, e, true, true)}</td><td>${e != null ? fmtInt(e) : '—'}</td><td>${cel(AGI.indev.f(x.hj), medDe(x.ref, AGI.indev.f), true)}</td><td>${cel(AGI.usab.f(x.hj), medDe(x.ref, AGI.usab.f), false)}</td><td>${cel(AGI.cg.f(x.hj), medDe(x.ref, AGI.cg.f), true)}</td></tr>`;
      }).join('')}
      </tbody></table>${infoBtn('agtab', `<p>Cada linha é um intervalo de hoje, comparado com a ${esc(agBaseTxt())} no mesmo intervalo. A linha "agora" é a faixa em andamento: o esperado dela é proporcional aos minutos já passados.</p><p>Toque numa linha para ver a página como estava no fim daquele intervalo. As linhas depois do horário escolhido ficam mais claras; toque nelas para avançar de novo (a linha "agora" volta para o horário atual).</p>`)}</div>`;
  }
  function pgAgora() {
    if (!AG) {
      if (AGerro) return `<div class="card vazio"><p><b>Não foi possível carregar os dados do Agora.</b></p><p class="hint">${esc(AGerro)}</p><button class="btn" data-act="agrecarregar">Tentar de novo</button></div>`;
      agCarregar();
      return '<div class="card vazio carregando"><i></i>Carregando os dados do Agora…</div>';
    }
    const c = agContas();
    if (!c.nDias) return agControles() + '<div class="card vazio">Sem dias de referência para comparar.</div>';
    return agControles() + agFaixa(c) + agCardVol(c) + agCardInd(c, 'indev') + agCardInd(c, 'resol') + agCardInd(c, 'usab') + agCardInd(c, 'cg') + agGrupos(c) + agFluxo(c) + agTabela(c);
  }
  // leva a rolagem dos gráficos largos (15 e 30 min) até o agora
  function agRolar() {
    document.querySelectorAll('.agscroll').forEach(el => { const ln = el.querySelector('line'); if (!ln) return; const svg = el.querySelector('svg'), x = +ln.getAttribute('x1'), vb = svg.viewBox.baseVal.width; el.scrollLeft = Math.max(0, x / vb * svg.getBoundingClientRect().width - el.clientWidth * .7); });
  }
  // atualização: em simulação o relógio anda (redesenha a cada minuto); em produção, busca os dados a cada 3 minutos
  function agRelogio() {
    clearInterval(agTimer);
    agTimer = setInterval(() => {
      if (S.pg !== 'agora' || !AG || document.querySelector('.sheet-bg,.prev-bg') || S.menu) return;
      const sim = AG.dia !== hojeIso(0);
      if (!sim && Date.now() - AG.quando > 3 * 60 * 1000) { AG.cache = new Map(); agRecarregar(); }
      else render();
    }, 60 * 1000);
  }
  function agRecarregar() { AGcarga = null; agCarregar(); }

  // ---------------- Desenho e eventos ----------------
  let primeira = true;
  function render(anima) {
    if (!D) return;
    document.body.className = 'pg-' + S.pg;
    document.querySelectorAll('#segPer button').forEach(b => b.classList.toggle('on', b.dataset.per === S.per));
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.pg === S.pg));
    const L = lista(S.per);
    // o botão de limpar também vale para o Agora: horário escolhido e cápsulas de status (Por grupo / Por fluxo)
    $('#bLimpar').disabled = semFiltro(S.fil) && S.wd < 0 && S.idx[S.per] === L.length - 1 && S.ag.corteSel == null && !S.agG.st && !S.agF.st;
    const m = $('#main');
    const html = (S.pg === 'agora' ? pgAgora() : S.pg === 'magic' ? pgMagic() : S.pg === 'fluxos' ? pgFluxos() : pgPainel()) + `<div class="footer">Suporte B2C Nexus v${APP_VERSION} · dados até ${fmtData(D.ref)}</div>`;
    m.classList.toggle('anima', !!anima || primeira); primeira = false;
    m.innerHTML = html;
    if (S.pg === 'agora') agRolar();
  }
  function trocaWd(w) {
    S.menu = null;
    if (w === S.wd) { render(); return; }
    const atual = lista('DIA')[S.idx.DIA];
    S.wd = w;
    const L = lista('DIA'); let k = -1;
    L.forEach((p, i) => { if (!atual || p.ini <= atual.ini) k = i; });
    if (k < 0) k = L.length - 1;
    S.idx.DIA = k; render(true);
    if (w >= 0) toast(`Só ${WDP[w]}: comparando com as demais ${WDP[w]}`);
  }
  function irPer(i) { const L = lista(S.per); S.idx[S.per] = Math.max(0, Math.min(L.length - 1, i)); render(); }
  // mantém o mesmo momento ao trocar Dia/Semana/Mês
  function trocaPer(novo) {
    if (novo === S.per) return;
    if (S.wd >= 0) { const d = lista('DIA')[S.idx.DIA]; S.wd = -1; S.idx.DIA = Math.max(0, D.dias.findIndex(x => d && x.ini === d.ini)); }
    const p = lista(S.per)[S.idx[S.per]], ref = p ? p.fim < D.ref ? p.fim : D.ref : D.ref, L = lista(novo);
    let k = -1; L.forEach((x, i) => { if (x.ini <= ref) k = i; });
    if (k < 0) k = 0;
    S.per = novo; S.idx[novo] = k; S.menu = null; render(true);
  }
  $('#segPer').addEventListener('click', e => { const b = e.target.closest('[data-per]'); if (b && D) trocaPer(b.dataset.per); });
  $('#nav').addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (!b || !D) return; S.pg = b.dataset.pg; S.menu = null; render(true); window.scrollTo(0, 0); });
  $('#bLimpar').addEventListener('click', () => {
    S.fil = { ...FIL0 }; S.wd = -1; S.ag.corteSel = null; S.agG.st = ''; S.agF.st = ''; S.agF.outros = false; S.menu = null;
    for (const k of ['DIA', 'SEMANA', 'MES']) S.idx[k] = lista(k).length - 1;
    render(true); toast(S.pg === 'agora' ? 'Filtros limpos: horário atual' : 'Filtros limpos: data mais recente');
  });
  $('#main').addEventListener('click', e => {
    e.stopPropagation();       // o clique já foi tratado aqui (o redesenho tira o alvo da página)
    const b = e.target.closest('[data-act]'); if (!b) { if (S.menu) { S.menu = null; render(); } return; }
    const a = b.dataset.act, k = b.dataset.k;
    if (a !== 'menu' && a !== 'fil' && S.menu) S.menu = null;
    switch (a) {
      case 'ant': irPer(S.idx[S.per] - 1); break;
      case 'prox': irPer(S.idx[S.per] + 1); break;
      case 'per': irPer(+b.dataset.i); break;
      case 'cal': abrirPeriodo(); break;
      case 'faixa': S.faixa = !S.faixa; render(); break;
      case 'menu': S.menu = S.menu === k ? null : k; render(); break;
      case 'fil': S.fil[k] = +b.dataset.v; S.menu = null; render(); break;
      case 'wd': trocaWd(+b.dataset.v); break;
      case 'semfil': S.fil = { ...FIL0 }; render(); break;
      case 'gsel': S.fil[k] = S.fil[k] === +b.dataset.v ? -1 : +b.dataset.v; render(); toast(S.fil[k] >= 0 ? `Filtro: ${D.V[k][S.fil[k]]}` : 'Filtro retirado'); break;
      case 'gtab': S.gTab = k; render(); break;
      case 'gmet': S.gMet = k; render(); break;
      case 'fxtab': S.fxTab = k; S.fxOutros = false; render(); break;
      case 'fxmet': S.fxMet = k; S.fxOutros = false; render(); break;
      case 'fxoutros': S.fxOutros = !S.fxOutros; render(); if (!S.fxOutros) { const c = document.getElementById('cFluxo'); if (c && c.getBoundingClientRect().top < 0) c.scrollIntoView({ block: 'start' }); } break;
      case 'info': S.info.has(k) ? S.info.delete(k) : S.info.add(k); render(); break;
      case 'todos': S.tabTodos = !S.tabTodos; render(); break;
      case 'dtab': S.dTab = k; render(); break;
      case 'ford': S.fOrd = k; render(); break;
      case 'abre': { const n = b.dataset.n; S.aberto.has(n) ? S.aberto.delete(n) : S.aberto.add(n); render(); break; }
      case 'fluxo': abrirFluxo(b.dataset.n); break;
      case 'agbase': S.ag.base = k; render(); break;
      case 'aggtab': S.agG.tab = k; render(); break;
      case 'aggmet': S.agG.met = k; render(); break;
      case 'agfxtab': S.agF.tab = k; S.agF.outros = false; render(); break;
      case 'agfxmet': S.agF.met = k; S.agF.outros = false; render(); break;
      case 'agfxoutros': S.agF.outros = !S.agF.outros; render(); break;
      case 'aggst': S.agG.st = S.agG.st === k ? '' : k; render(); break;
      case 'agfxst': S.agF.st = S.agF.st === k ? '' : k; S.agF.outros = false; render(); break;
      case 'agmodo': S.ag.modo = k; render(); break;
      case 'aggran': S.ag.gran = +k; render(); break;
      case 'agcorte': { const mm = +b.dataset.m; S.ag.corteSel = mm < 0 || !AG || mm >= agCorte().min ? null : mm; render(); if (S.ag.corteSel != null) toast(`Vendo até ${fmtHM(mm)}`); break; }
      case 'agrecarregar': AGerro = null; agCarregar(); render(); break;
    }
  });
  document.addEventListener('click', e => { if (S.menu && !e.target.closest('#main')) { S.menu = null; render(); } });
  document.addEventListener('keydown', e => {
    if (!D || S.pg === 'agora' || document.querySelector('.sheet-bg,.prev-bg') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft') irPer(S.idx[S.per] - 1); else if (e.key === 'ArrowRight') irPer(S.idx[S.per] + 1);
    else if (e.key === 'Escape' && S.menu) { S.menu = null; render(); }
  });
  // arrastar o primeiro cartão para o lado troca o período
  let tx0 = null, ty0 = 0;
  $('#main').addEventListener('touchstart', e => { const c = e.target.closest('#cAcion,#cUsab,#cDesv'); if (!c || e.target.closest('.menu')) { tx0 = null; return; } tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, { passive: true });
  $('#main').addEventListener('touchend', e => { if (tx0 == null) return; const dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0; tx0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) irPer(S.idx[S.per] + (dx < 0 ? 1 : -1)); }, { passive: true });

  // ---------------- Botão voltar do celular ----------------
  // O voltar não fecha o app: primeiro fecha o que estiver aberto (janela, imagem, lista de opções),
  // depois volta para o Painel e, no último caso, pergunta se quer sair.
  let saindo = false;
  function guarda() { try { history.pushState({ sn: 'guarda' }, ''); } catch (e) { /* sem histórico */ } }
  function perguntaSair() {
    const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.dataset.sair = '1';
    bg.innerHTML = `<div class="sheet sair" role="alertdialog" aria-label="Sair do app"><h3>Sair do Suporte B2C Nexus?</h3><p>Você está na tela inicial. Deseja fechar o app?</p><div class="acoes"><button class="btn sec" data-fica>Ficar</button><button class="btn" data-sai>Sair</button></div></div>`;
    bg.addEventListener('click', e => {
      if (e.target.closest('[data-sai]')) { saindo = true; bg.remove(); history.go(-2); setTimeout(() => { try { window.close(); } catch (er) { /* ignora */ } }, 400); }
      else if (e.target === bg || e.target.closest('[data-fica]')) bg.remove();
    });
    document.body.appendChild(bg);
  }
  window.addEventListener('popstate', () => {
    if (saindo) return;
    guarda();                                                   // continua dentro do app
    const aberto = document.querySelector('.prev-bg, .sheet-bg');
    if (aberto) { aberto.remove(); return; }                    // janela, calendário, imagem ou a própria pergunta
    if (S.menu) { S.menu = null; render(); return; }            // lista de opções aberta
    if (!D) { perguntaSair(); return; }
    if (S.pg !== 'agora') { S.pg = 'agora'; render(true); window.scrollTo(0, 0); return; }   // a página principal é o Agora
    perguntaSair();
  });
  try { history.replaceState({ sn: 'base' }, ''); } catch (e) { /* ignora */ }
  guarda();

  // ---------------- Compartilhar a imagem da página ----------------
  function carregaScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('não carregou ' + src)); document.head.appendChild(s); }); }
  $('#fabShare').addEventListener('click', async () => {
    if (!D) return;
    const fab = $('#fabShare'); fab.classList.add('ocupado');
    try {
      if (!window.html2canvas) await carregaScript('html2canvas.min.js?v=1.4.1');
      S.menu = null; render();
      const cv = await window.html2canvas($('#main'), { backgroundColor: '#f5f3f8', scale: Math.min(2, window.devicePixelRatio || 1.5), useCORS: true, logging: false, ignoreElements: el => el.classList && (el.classList.contains('info') || el.classList.contains('footer')) });
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      const nome = `suporte-nexus-${S.pg}-${lista(S.per)[S.idx[S.per]].ini}.png`;
      const file = new File([blob], nome, { type: 'image/png' }), url = URL.createObjectURL(blob);
      const bg = document.createElement('div'); bg.className = 'prev-bg';
      const podeShare = navigator.canShare && navigator.canShare({ files: [file] });
      bg.innerHTML = `<div class="prev"><div class="im"><img src="${url}" alt="Prévia da imagem"></div><div class="acoes"><button class="btn sec" data-x>Fechar</button>${podeShare ? '<button class="btn" data-sh>Compartilhar</button>' : ''}<a class="btn" href="${url}" download="${nome}" style="text-decoration:none">Baixar</a></div></div>`;
      bg.addEventListener('click', async e => {
        if (e.target === bg || e.target.closest('[data-x]')) { bg.remove(); URL.revokeObjectURL(url); }
        else if (e.target.closest('[data-sh]')) { try { await navigator.share({ files: [file], title: 'Suporte B2C Nexus' }); } catch (er) { /* cancelado */ } }
      });
      document.body.appendChild(bg);
    } catch (er) { toast('Não foi possível gerar a imagem: ' + er.message); }
    fab.classList.remove('ocupado');
  });

  // ---------------- Início ----------------
  function mostraErro(titulo, itens) {
    $('#main').innerHTML = `<div class="card vazio"><p><b>${esc(titulo)}</b></p>${itens.length ? `<ul style="text-align:left">${itens.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<button class="btn" onclick="location.reload()">Tentar de novo</button></div>`;
  }
  async function iniciar() {
    $('#main').innerHTML = '<div class="card vazio carregando"><i></i>Carregando os dados…</div>';
    let buf = null, erroRede = null;
    try {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 45000);
      const res = await fetch('data.zip?t=' + Date.now(), { cache: 'no-store', signal: ctl.signal });
      clearTimeout(to);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      buf = await res.arrayBuffer();
    } catch (e) { erroRede = e; }
    if (buf) {
      try {
        const { texto } = await unzip(buf);
        const d = processar(texto);
        if (d.erros) { prob = { tipo: 'bad', titulo: 'Arquivo publicado com erro', itens: d.erros }; }
        else { setD(d); info = { origem: 'publicado', quando: Date.now() }; await salvarCopia({ buf, quando: info.quando, versao: APP_VERSION }); render(true); return; }
      } catch (e) { prob = { tipo: 'bad', titulo: 'Arquivo publicado com erro', itens: [e.message] }; }
    }
    const c = await lerCopia();
    if (c && c.buf) {
      try {
        const { texto } = await unzip(c.buf); const d = processar(texto);
        if (!d.erros) { setD(d); info = { origem: 'cópia', quando: c.quando }; if (prob) prob.itens.push('Mostrando os últimos dados válidos, salvos no aparelho.'); render(true); return; }
      } catch (e) { /* cópia ruim */ }
    }
    if (prob) mostraErro(prob.titulo, prob.itens);
    else mostraErro('Não foi possível carregar os dados.', [erroRede ? 'Sem conexão ou arquivo data.zip não encontrado (' + erroRede.message + ').' : 'Arquivo data.zip não encontrado.']);
  }
  // testes automáticos e conferência
  window.SNexus.interno = { processar, unzip, calc: (per, f) => calc(per, f || S.fil), IND, vet, S, get D() { return D; }, render, lista, agContas: () => agContas(), get AG() { return AG; }, AGI, medDe };
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js?v=' + APP_VERSION).catch(() => {});
  agRelogio();
  iniciar();
})();
