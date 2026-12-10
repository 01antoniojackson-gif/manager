// Teste da importação da análise física do solo (v0.18.0), no modo local: laudos de exemplo em CSV (g/kg), Excel (% e carbono)
// e PDF (areia grossa + fina, g/kg), classe textural da SBCS, textura por camada no perfil físico, Excel e modelo.
// Uso: TZ=America/Sao_Paulo node tools/testes/t_solo_textura.js   (com SHOTS=pasta salva as telas)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const APP = 'file://' + path.resolve(__dirname, '../../index.html');
const DIR = path.join(__dirname, 'dados', 'solo');
const SH = process.env.SHOTS || '';
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }
const perto = (a, b, t) => a != null && Math.abs(a - b) <= (t || 0.05);
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }
async function foto(pg, nome, op) { if (SH) await pg.screenshot(Object.assign({ path: path.join(SH, nome + '.png') }, op || {})); }
function arq(nome) { return { nome, b64: fs.readFileSync(path.join(DIR, nome)).toString('base64') }; }
async function importa(pg, lista) {
  await pg.evaluate(L => { const fs_ = L.map(x => { const bin = atob(x.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new File([u], x.nome); }); return window.__im.slTexImportar(fs_); }, lista);
  await pg.waitForTimeout(300);
}

(async () => {
  const nav = await chromium.launch(); const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, timezoneId: 'America/Sao_Paulo' });
  const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700);

  // triângulo textural (SBCS / USDA)
  const C = await pg.evaluate(() => { const f = window.__im.slClasse; return [f(92, 3), f(85, 8), f(82, 12), f(64, 20), f(40, 20), f(10, 30), f(30, 35), f(5, 10), f(50, 40), f(10, 50), f(20, 70)]; });
  confere('classe textural: areia, areia franca, franco-arenosa, franco-argiloarenosa, franca, franco-argilossiltosa, franco-argilosa, silte, argiloarenosa, argilossiltosa, muito argilosa',
    C.join('|') === 'Areia|Areia franca|Franco-arenosa|Franco-argiloarenosa|Franca|Franco-argilossiltosa|Franco-argilosa|Silte|Argiloarenosa|Argilossiltosa|Muito argilosa', C.join('|'));
  const G = await pg.evaluate(() => { const g = window.__im.slGrupo; return [g(85, 8), g(64, 20), g(30, 45), g(10, 70), g(10, 20)]; });
  confere('grupamento textural do SiBCS: arenosa, média, argilosa, muito argilosa, siltosa', G.join('|') === 'arenosa|média|argilosa|muito argilosa|siltosa', G.join('|'));

  // laudo em CSV, g/kg
  await vai(pg, 'solo'); await pg.waitForTimeout(150);
  await pg.click('[data-sls="fis"]'); await pg.waitForTimeout(150);
  confere('Perfil físico do solo: quadro "Análise física" com Importar e Baixar modelo', (await pg.textContent('main')).includes('Análise física · textura por talhão') && !!(await pg.$('[data-act="slTexImp"]')) && !!(await pg.$('[data-act="slTexModelo"]')));
  await foto(pg, 'tx_vazio', { fullPage: true });
  await importa(pg, [arq('laudo_gkg.csv')]);
  const V = await pg.evaluate(() => window.__im.S.slTx.itens.map(R => R.erro ? 'ERRO:' + R.erro : (R.key || '-') + '#' + R.cam + ':' + R.are + '/' + R.sil + '/' + R.arg + ':' + R.mo + ':' + R.cls));
  confere('CSV em g/kg: RU54 0-20 = 85/7/8%, MO 0,95%, areia franca', V[0] === 'p09|RU54#0:85/7/8:0.95:Areia franca', V[0]);
  confere('CSV: RU54 20-40 franco-arenosa pelo triângulo (laudo dizia areia franca) e 40-60 franco-arenosa', V[1] === 'p09|RU54#1:82/6/12:0.71:Franco-arenosa' && V[2].endsWith(':Franco-arenosa'), V[1] + ' · ' + V[2]);
  confere('CSV: "RU 56" e "0 a 20" reconhecidos; franco-argiloarenosa', V[3] === 'p09|RU56#0:64/16/20:1.2:Franco-argiloarenosa', V[3]);
  confere('CSV: talhão desconhecido (Lote 99) fica para escolher; linha sem argila dá erro', V[4].startsWith('-#0:') && V[5].startsWith('ERRO:sem argila'), V[4] + ' · ' + V[5]);
  const md = await pg.textContent('#modal');
  confere('prévia: classe e "no laudo: Areia franca", "Escolha" e botão Salvar 4 camadas', md.includes('no laudo: Areia franca') && md.includes('Escolha') && (await pg.textContent('#slTxOk')).includes('Salvar 4 camadas'), (await pg.textContent('#slTxOk')));
  await foto(pg, 'tx_previa');
  await pg.selectOption('[data-sltxk="4"]', 'p10|RU58'); await pg.waitForTimeout(150);
  confere('escolher o talhão na prévia libera a linha: Salvar 5 camadas', (await pg.textContent('#slTxOk')).includes('Salvar 5 camadas'));
  await pg.click('#slTxOk'); await pg.waitForTimeout(400);
  const T = await pg.evaluate(() => { const t = (window.__im.D.cfg.solo || {}).tal || {}; return { r54: (t['p09|RU54'] || {}).tex, r58: (t['p10|RU58'] || {}).tex }; });
  confere('salvo: RU54 com 3 camadas de laudo e RU58 com a de 0-20', T.r54 && T.r54.filter(Boolean).length === 3 && T.r58 && T.r58[0] && T.r58[0].cls === 'Franco-arenosa');
  const P = await pg.evaluate(() => window.__im.slPerfil('p09|RU54').cam.map(o => ({ cc: o.cc, pmp: o.pmp, sat: o.sat, cls: o.tex && o.tex.cls, src: o.src.cc })));
  const sx = await pg.evaluate(() => window.__im.slEstTex(8, 85, 0.95));
  confere('perfil do RU54: CC (10 kPa, textura arenosa) e PMP da 0-20 pela textura do laudo (Saxton & Rawls com MO do laudo)', perto(P[0].cc, sx.cc, 1e-9) && perto(P[0].pmp, sx.pmp, 1e-9) && sx.kpa === 10 && sx.cc > sx.cc33 && P[0].src === 'estimado' && P[0].cls === 'Areia franca', (P[0].cc * 100).toFixed(1) + '% · ' + (P[0].pmp * 100).toFixed(1) + '%');
  const k33 = await pg.evaluate(() => window.__im.slEstTex(50, 20, 2));
  confere('solo argiloso (argila 50%): CC a 33 kPa', k33.kpa === 33 && k33.cc33 == null);
  confere('camada 60-80 sem laudo continua com a textura informada do talhão', P[3].cls == null);

  // Excel (.xlsx compactado, em %, com carbono e densidade de partículas)
  await importa(pg, [arq('laudo_pct.xlsx'), arq('laudo_embrapa.pdf')]);
  const W = await pg.evaluate(() => window.__im.S.slTx.itens.map(R => R.erro ? 'ERRO:' + R.erro : R.arq.slice(-4) + ':' + R.key + '#' + R.cam + ':' + R.are + '/' + R.sil + '/' + R.arg + ':' + R.mo + ':' + R.dp + ':' + R.cls));
  confere('Excel: RU37 0-20 = 88/5/7%, MO = C 4,1 g/kg × 1,724 = 0,71%, Dp 2,65, areia franca', W[0] === 'xlsx:p01|RU37#0:88/5/7:0.71:2.65:Areia franca', W[0]);
  confere('Excel: 4 linhas (RU37 nas 3 camadas e RU38)', W.filter(x => x.startsWith('xlsx:')).length === 4 && W[3].startsWith('xlsx:p01|RU38#0'), W.slice(0, 4).join(' | '));
  const pd = W.filter(x => x.startsWith('.pdf:'));
  confere('PDF: areia grossa + fina somadas (850 g/kg), argila natural ignorada: RU39 0-20 = 85/7/8% areia franca', pd[0] === '.pdf:p01|RU39#0:85/7/8:null:null:Areia franca', pd.join(' | '));
  confere('PDF: as 3 camadas do RU39', pd.length === 3 && pd[2].includes('#2:') && pd[2].endsWith('Franco-arenosa'), pd.length);
  await pg.click('#slTxOk'); await pg.waitForTimeout(400);
  const sat = await pg.evaluate(() => { const p = window.__im.slPerfil('p01|RU37'); return p.cam[0].sat; });
  confere('RU37 sem análise de umidade: SAT pela equação (sem densidade medida)', sat > 0.3 && sat < 0.5, (sat * 100).toFixed(1));

  // tela: quadro e coluna Textura
  await pg.waitForTimeout(150);
  const tq = await pg.textContent('main');
  confere('quadro "textura por talhão" com RU37, RU38, RU39, RU54, RU56 e RU58', ['RU37', 'RU38', 'RU39', 'RU54', 'RU56', 'RU58'].every(t => tq.includes(t)) && tq.includes('6 talhões com laudo'), (tq.match(/\d+ talhões com laudo/) || [''])[0]);
  await pg.click('[data-act="slTexVer"][data-id="p09|RU54"]'); await pg.waitForTimeout(250);
  const pt = await pg.textContent('main');
  confere('perfil do talhão: coluna Textura com "laudo · areia 85% · argila 8%" e botão Apagar', pt.includes('laudo · areia 85% · argila 8%') && !!(await pg.$('[data-act="slTexLimpar"]')));
  await foto(pg, 'tx_perfil', { fullPage: true });
  // salvar o perfil do talhão não apaga o laudo
  await pg.click('[data-act="slFisSalvar"][data-id="p09|RU54"]'); await pg.waitForTimeout(300);
  confere('salvar o perfil do talhão mantém a textura do laudo', await pg.evaluate(() => (window.__im.D.cfg.solo.tal['p09|RU54'].tex || []).filter(Boolean).length === 3));

  // v0.18.2: laudo em lista (um PDF por amostra, como o do IBRA / Megalab) e análise química
  await importa(pg, [arq('laudo_lista_RU54.pdf'), arq('laudo_lista_quimica.pdf')]);
  const LQ = await pg.evaluate(() => window.__im.S.slTx.itens.map(R => R.erro ? 'ERRO:' + R.erro : { key: R.key, cam: R.cam, are: R.are, sil: R.sil, arg: R.arg, cls: R.cls, so: !!R.soQuim, am: R.amostra, q: R.quim }));
  const a1 = LQ[0], a2 = LQ[1];
  confere('lista: "Nome da Gleba RU54 A" → RU54, "0 a 20 cm" → 0-20, amostra 900001/26 (2 páginas, 1 amostra)', LQ.length === 2 && a1.key === 'p09|RU54' && a1.cam === 0 && a1.am === '900001/26', JSON.stringify(LQ.map(x => x.key + '#' + x.cam)));
  confere('lista: granulometria 890/48/62 g/kg → 89/4,8/6,2% areia', a1.are === 89 && a1.sil === 4.8 && a1.arg === 6.2 && a1.cls === 'Areia', a1.are + '/' + a1.sil + '/' + a1.arg + ' ' + a1.cls);
  confere('lista: química pH 5,6, MO 0,9%, P 18,4, K 1,8, CTC 34,8, V 60%, Al "< LQ" = 0, B 0,21, Zn 0,9 (sem "% de K na CTC" nem pH SMP)', a1.q && a1.q.ph === 5.6 && a1.q.mo === 0.9 && a1.q.p === 18.4 && a1.q.k === 1.8 && a1.q.ctc === 34.8 && a1.q.v === 60 && a1.q.al === 0 && a1.q.b === 0.21 && a1.q.zn === 0.9, JSON.stringify(a1.q));
  confere('só química (outro laboratório): RU56 20-40, K 78,2 mg/dm³ = 2 mmolc, Ca 2,1 cmolc = 21 mmolc, H+Al 15, MO 1,2 dag/kg = 1,2%', a2.so && a2.key === 'p09|RU56' && a2.cam === 1 && a2.q.k === 2 && a2.q.ca === 21 && a2.q.mg === 6 && a2.q.hal === 15 && a2.q.mo === 1.2 && a2.q.pha === 6.1, JSON.stringify(a2));
  const mdq = await pg.textContent('#modal');
  confere('prévia: coluna Química (pH, V, P) e "sem granulometria neste laudo"', mdq.includes('pH 5,6 · V 60%') && mdq.includes('sem granulometria neste laudo'));
  await foto(pg, 'tx_lista_previa');
  await pg.click('#slTxOk'); await pg.waitForTimeout(400);
  const QS = await pg.evaluate(() => ({ r54: window.__im.slQuimDe('p09|RU54')[0], r56: window.__im.slQuimDe('p09|RU56')[1], t54: (window.__im.D.cfg.solo.tal['p09|RU54'].tex || [])[0] }));
  confere('salvo: fertilidade do RU54 (0-20) e do RU56 (20-40); textura do RU54 0-20 trocada pela do laudo em lista', QS.r54 && QS.r54.v === 60 && QS.r54.amostra === '900001/26' && QS.r56 && QS.r56.ca === 21 && QS.t54 && QS.t54.cls === 'Areia');
  const fq = await pg.textContent('main');
  confere('tela: quadro "Fertilidade do solo · análise química"', fq.includes('Fertilidade do solo · análise química') && fq.includes('900001/26'));
  await foto(pg, 'tx_fert', { fullPage: true });

  // talhão ainda não cadastrado (RU64): o laudo fica guardado e entra quando o talhão for cadastrado
  await importa(pg, [arq('laudo_lista_RU64.pdf')]);
  const p64 = await pg.evaluate(() => { const R = window.__im.S.slTx.itens[0]; return R.key + '#' + R.cam + ':' + R.cls; });
  confere('RU64 fora do cadastro: "guardar até cadastrar" já escolhido (pend|RU64, 20-40, areia franca)', p64 === 'pend|RU64#1:Areia franca' && (await pg.textContent('#modal')).includes('talhão novo (guardar até cadastrar)'), p64);
  await pg.click('#slTxOk'); await pg.waitForTimeout(400);
  confere('quadro "Laudos guardados para talhões ainda não cadastrados" com RU64', (await pg.textContent('main')).includes('Laudos guardados para talhões ainda não cadastrados') && (await pg.textContent('main')).includes('RU64'));
  const nv = await pg.evaluate(() => { const p = window.__im.slPerfil('p11|RU64'); return (p.cam[1].tex || {}).cls + '|' + ((window.__im.slQuimDe('p11|RU64')[1] || {}).v); });
  confere('quando o RU64 for cadastrado (em qualquer pivô), o perfil já usa o laudo guardado', nv === 'Areia franca|74', nv);

  // v0.18.3: o laudo cai no talhão certo — gleba "RU4423521" e profundidade "0 a 30 cm" (sem o "A30" falso), nome do arquivo, ligar e apelido
  await importa(pg, [arq('RUS_SOL_RU44_20261111_Ex.pdf'), arq('laudo_gleba_ZZ9.pdf')]);
  const g3 = await pg.evaluate(() => window.__im.S.slTx.itens.map(R => R.key + '#' + R.cam + ':' + R.gleba));
  confere('gleba "RU4423521" e arquivo RUS_SOL_RU44 → RU44 (Pivô 03); 0 a 30 cm → 0-20; nada de "A30"', g3[0] === 'p03|RU44#0:RU4423521' && !g3.some(x => x.includes('A30')), g3.join(' | '));
  confere('gleba desconhecida "ZZ 9" → guardada como ZZ9 (talhão novo)', g3[1] === 'pend|ZZ9#0:ZZ 9', g3[1]);
  confere('prévia mostra "gleba no laudo: RU4423521"', (await pg.textContent('#modal')).includes('gleba no laudo: RU4423521'));
  await pg.click('#slTxOk'); await pg.waitForTimeout(400);
  await pg.selectOption('[data-slpend="pend|ZZ9"]', 'p02|RU43'); await pg.click('[data-act="slPendLigar"][data-id="pend|ZZ9"]'); await pg.waitForTimeout(400);
  const lg = await pg.evaluate(() => ({ t: (window.__im.D.cfg.solo.tal['p02|RU43'].tex || [])[0], p: !!window.__im.D.cfg.solo.tal['pend|ZZ9'], a: (window.__im.D.cfg.solo.apelidos || {}).ZZ9 }));
  confere('"Ligar a um talhão": laudo guardado ZZ9 vai para o RU43 e o app lembra o apelido', lg.t && lg.t.cls && !lg.p && lg.a === 'p02|RU43', JSON.stringify({ cls: lg.t && lg.t.cls, pend: lg.p, apelido: lg.a }));
  await importa(pg, [arq('laudo_gleba_ZZ9.pdf')]);
  confere('próximo laudo com a gleba "ZZ 9" já cai no RU43 sozinho', await pg.evaluate(() => window.__im.S.slTx.itens[0].key) === 'p02|RU43');
  await pg.click('[data-close="1"]'); await pg.waitForTimeout(100);

  // Excel do solo com a aba de textura
  const dl = pg.waitForEvent('download'); await pg.evaluate(() => { const b = document.createElement('button'); b.setAttribute('data-act', 'slXls'); b.id = 'tXls'; document.querySelector('main').appendChild(b); }); await pg.click('#tXls');
  const xp = path.join(__dirname, 'saida', 'solo_textura.xlsx'); fs.mkdirSync(path.dirname(xp), { recursive: true }); await (await dl).saveAs(xp);
  const wbx = require('child_process').execSync('unzip -p "' + xp + '" xl/workbook.xml').toString();
  confere('Excel do solo com as abas "Textura por talhão" e "Fertilidade do solo"', wbx.includes('Textura por talhão') && wbx.includes('Fertilidade do solo'));
  // modelo em Excel: gerar e ler de volta
  const mo = await pg.evaluate(() => window.__im.xlsxSlModelo().arrayBuffer().then(b => window.__im.slXlsxLinhas(b)).then(L => [L.length, L[0].join('|'), L[1].join('|')]));
  confere('modelo em Excel: cabeçalho e uma linha por talhão e camada, lido de volta pelo app', mo[0] > 60 && mo[1].startsWith('Talhão|Pivô / projeto|Profundidade (cm)|Areia total (g/kg)') && /^RU\d+\|Pivô/.test(mo[2]), mo[0] + ' · ' + mo[2]);
  // apagar
  await pg.click('[data-act="slTexLimpar"][data-id="p09|RU54"]'); await pg.waitForTimeout(300);
  confere('apagar o laudo do talhão (textura e química)', await pg.evaluate(() => { const t = window.__im.D.cfg.solo.tal['p09|RU54'] || {}; return !t.tex && !t.quim; }));

  // celular
  const cel = await ctx.newPage(); cel.on('pageerror', e => erros.push(e.message));
  await cel.setViewportSize({ width: 390, height: 844 }); await cel.goto(APP); await cel.waitForTimeout(600);
  await vai(cel, 'solo'); await cel.waitForTimeout(150); await cel.click('[data-sls="fis"]'); await cel.waitForTimeout(150);
  confere('celular: quadro da análise física abre', (await cel.textContent('main')).includes('Análise física'));

  confere('sem erros de JavaScript', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam' : '\nTudo certo');
  process.exit(falhas ? 1 : 0);
})();
