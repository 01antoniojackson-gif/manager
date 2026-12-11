// Teste da Análise de umidade do solo (v0.10.0), no modo local: lançamento em etapas, contas, perfil hídrico,
// perfil físico, mapa, sino, Relatórios, X-IA e Excel.
// Uso: node tools/testes/t_solo.js   (precisa do Playwright com o Chromium instalado)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }
const perto = (a, b, t) => Math.abs(a - b) <= (t || 0.05);
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }

(async () => {
  const nav = await chromium.launch();
  const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700);

  // Contas de uma amostra com os números da planilha (Pivô 25005, 20 cm): anel 323, úmido 499, seco 466, saturado 512
  const k = await pg.evaluate(() => { const f = window.__im.slCalc; return f({ pa: 323, pu: 499, ps: 466, psat: 512 }, 100); });
  confere('planilha: umidade 23,08%, densidade 1,43, saturação 32,2% (gravimétrica)', perto(k.ug * 100, 23.08) && perto(k.ds, 1.43, 0.001) && perto(k.satg * 100, 32.17), [k.ug, k.ds, k.satg].map(v => (v * 100).toFixed(2)).join(' · '));
  confere('umidade volumétrica = gravimétrica × densidade (33,0%)', perto(k.th * 100, 33.0) && perto(k.th, k.ug * k.ds, 1e-9));
  const kw = await pg.evaluate(() => window.__im.slCalc({ pa: 323, pu: 470, ps: 480 }, 100).w.join(';'));
  confere('aviso: seco mais pesado que o úmido', kw.includes('seco mais pesado'), kw);
  const sx = await pg.evaluate(() => window.__im.slSaxton(7, 85, 1));
  confere('PMP pela textura (Saxton & Rawls, areia 85%, argila 7%): ≈ 4,6% e CC ≈ 9,8%', perto(sx.pmp * 100, 4.6, 0.2) && perto(sx.cc * 100, 9.8, 0.3), (sx.pmp * 100).toFixed(1) + ' · ' + (sx.cc * 100).toFixed(1));

  // Lançamento em etapas: coleta → estufa → seco
  await vai(pg, 'solo'); await pg.waitForTimeout(150);
  confere('aba nova abre vazia, com o convite para lançar', (await pg.textContent('#main')).includes('Nenhuma análise concluída'));
  await pg.click('[data-act="slNova"]'); await pg.waitForTimeout(150);
  await pg.selectOption('#slSis', 'p01'); await pg.waitForTimeout(120); await pg.selectOption('#slTal', 'RU36');
  await pg.fill('#slData', '2026-12-03'); await pg.fill('#slResp', 'Ana');
  const L = [[480, 470], [485, 473], [490, 476], [500, 478]];
  for (let i = 0; i < 4; i++) { await pg.fill(`[data-sl="${i}:anel"]`, String(i + 1)); await pg.fill(`[data-sl="${i}:pa"]`, '323'); await pg.fill(`[data-sl="${i}:pu"]`, String(L[i][0])); }
  confere('formulário avisa que vai para a estufa', (await pg.textContent('#slStTxt')).includes('Na estufa'));
  await pg.click('[data-act="slSalvar"]'); await pg.waitForTimeout(250);
  confere('salvo como “Na estufa” e listado em Análises', (await pg.textContent('#main')).includes('Na estufa') && (await pg.textContent('#main')).includes('Pesar seco'));
  await pg.click('[data-act="slEdit"]'); await pg.waitForTimeout(150);
  for (let i = 0; i < 4; i++) await pg.fill(`[data-sl="${i}:ps"]`, String(L[i][1]));
  const res0 = await pg.textContent('#slR0');
  confere('cálculo na hora na linha (0–20: umidade 6,8%, umid. vol. 10,0%)', res0.includes('6,8%') && res0.includes('10,0%'), res0);
  await pg.click('[data-act="slSalvar"]'); await pg.waitForTimeout(250);

  // Perfil hídrico: Areia franca (CC 15%, PMP 6,5%), p = 0,40 → TR 11,6%; camadas 10/12/14% (60–80 = 22%, só informação)
  const r = await pg.evaluate(() => { const x = window.__im.slTalSit('p01|RU36'); return { th: x.th, cc: x.cc, pmp: x.pmp, tr: x.tr, def: x.def, ad: x.ad, adp: x.adp, mar: x.mar, st: x.st, fundo: x.fundo }; });
  confere('média ponderada de 0 a 60 cm = 12,0% (a de 60–80 fica fora)', perto(r.th * 100, 12.0, 0.01), (r.th * 100).toFixed(2));
  confere('TR = CC − 0,40 × (CC − PMP) = 11,6%', perto(r.tr * 100, 11.6, 0.01), (r.tr * 100).toFixed(2));
  confere('déficit p/ CC = 18,0 mm; água disponível = 33,0 mm (64,7%); margem = +2,4 mm', perto(r.def, 18) && perto(r.ad, 33) && perto(r.adp, 64.7, 0.1) && perto(r.mar, 2.4), [r.def, r.ad, r.adp, r.mar].map(v => v.toFixed(1)).join(' · '));
  confere('situação Ideal (CC) e aviso da camada de 60–80 cm', r.st === 'ideal' && r.fundo);
  const tela = await pg.textContent('#main');
  confere('tela mostra Umidade atual, Água disponível, Déficit p/ CC e Margem p/ trigger', ['Umidade atual', 'Água disponível', 'Déficit p/ CC', 'Margem p/ trigger', 'Recomendação de irrigação', 'Solo na faixa ideal'].every(t => tela.includes(t)) && tela.includes('18,0 mm'));
  confere('barra PMP · TR · CC · SAT com o marcador', !!(await pg.$('.slbar .slmk')) && (await pg.textContent('.slbl')).includes('TR 11,6%'));

  // Perfil físico: pesos pelas raízes mudam a média
  await pg.click('[data-sls="fis"]'); await pg.waitForTimeout(150);
  await pg.selectOption('#slPsel', 'p01|RU36'); await pg.waitForTimeout(150);
  await pg.fill('[data-slf="p01|RU36"] [data-k="pesos"]', '50 / 30 / 20');
  await pg.click('[data-act="slFisSalvar"][data-id="p01|RU36"]'); await pg.waitForTimeout(200);
  const r2 = await pg.evaluate(() => { const x = window.__im.slTalSit('p01|RU36'); return { th: x.th, st: x.st, def: x.def }; });
  confere('pesos 50/30/20: média 11,4%, abaixo do TR → Irrigar (déficit em mm não muda)', perto(r2.th * 100, 11.4, 0.01) && r2.st === 'irr' && perto(r2.def, 18), (r2.th * 100).toFixed(2) + ' ' + r2.st);
  await pg.fill('[data-slf="p01|RU36"] [data-k="pesos"]', ''); await pg.fill('[data-slf="p01|RU36"] [data-k="p"]', '0.5');
  await pg.click('[data-act="slFisSalvar"][data-id="p01|RU36"]'); await pg.waitForTimeout(200);
  const r3 = await pg.evaluate(() => window.__im.slTalSit('p01|RU36').tr);
  confere('fator p = 0,50 → TR 10,75%', perto(r3 * 100, 10.75, 0.01), (r3 * 100).toFixed(2));
  await pg.fill('[data-slf="p01|RU36"] [data-k="pmp"]', '5 / 5 / 5 / 5');
  await pg.click('[data-act="slFisSalvar"][data-id="p01|RU36"]'); await pg.waitForTimeout(200);
  const r4 = await pg.evaluate(() => window.__im.slPerfil('p01|RU36').cam.map(c => c.src.pmp + ':' + (c.pmp * 100).toFixed(1)).join(','));
  confere('PMP de laboratório substitui o estimado', r4 === 'informado:5.0,informado:5.0,informado:5.0,informado:5.0', r4);

  // Segunda análise 4 dias depois, sem irrigação: consumo e autonomia
  await pg.click('[data-act="slNova"]'); await pg.waitForTimeout(150);
  await pg.selectOption('#slSis', 'p01'); await pg.waitForTimeout(100); await pg.selectOption('#slTal', 'RU36'); await pg.fill('#slData', '2026-12-07');
  const L2 = [[478, 470], [483, 473], [488, 476], [498, 478]];
  for (let i = 0; i < 4; i++) { await pg.fill(`[data-sl="${i}:pa"]`, '323'); await pg.fill(`[data-sl="${i}:pu"]`, String(L2[i][0])); await pg.fill(`[data-sl="${i}:ps"]`, String(L2[i][1])); }
  await pg.click('[data-act="slSalvar"]'); await pg.waitForTimeout(250);
  const cons = await pg.evaluate(() => { const x = window.__im.slTalSit('p01|RU36'); return { c: x.cons, a: x.aut, m: x.consMsg, n: x.n }; });
  confere('consumo do solo: armazenado 72 → 60 mm em 4 dias = 3,0 mm/dia; autonomia 0 (já abaixo do TR)', cons.n === 2 && perto(cons.c, 3.0, 0.01) && cons.a === 0, JSON.stringify(cons));

  // Mapa hídrico
  await vai(pg, 'mapa'); await pg.waitForTimeout(150); await pg.click('[data-sll="solo"]'); await pg.waitForTimeout(200);
  const cor = await pg.evaluate(() => { const p = document.querySelector('path[data-p="p01"][data-t="3"]'); return p && p.getAttribute('fill'); });
  const txt = await pg.$$eval('#ovl text', x => x.map(e => e.textContent).filter(t => /%$/.test(t)));
  const tit = await pg.evaluate(() => { const p = document.querySelector('path[data-p="p01"][data-t="3"] title'); return p && p.textContent; });
  confere('mapa: RU36 pintado pela situação, só a cor no talhão (a % fica no nome ao tocar)', !!cor && cor !== 'var(--tx3)' && txt.length === 0 && /RU36 · Pivô 01 · \w+ \d+,\d%/.test(tit || ''), cor + ' · ' + tit);
  await pg.click('path[data-p="p01"][data-t="3"]'); await pg.waitForTimeout(200);
  confere('clicar no talhão abre o perfil hídrico no painel', (await pg.textContent('.side')).includes('RU36') && (await pg.textContent('.side')).includes('Déficit p/ CC'));

  // Sino: análise na estufa há mais de 24 h
  await pg.evaluate(() => { const d = JSON.parse(localStorage.getItem('irrigamanager-local-v1')); d.solo.velha = { un: 'lim', sis: 'p02', tal: 'RU40', data: '2026-12-01', resp: '', vol: 100, status: 'estufa', am: [{ cam: '0-20', prof: 20, pa: 323, pu: 480 }], criado: '2026-12-01T08:00:00Z' }; localStorage.setItem('irrigamanager-local-v1', JSON.stringify(d)); });
  await pg.reload(); await pg.waitForTimeout(700);
  await pg.click('[data-act="sino"]'); await pg.waitForTimeout(150);
  const sino = await pg.textContent('.npan');
  confere('sino lembra de pesar o seco depois de 24 h', sino.includes('na estufa há mais de 24 h') && sino.includes('RU40'));
  await pg.click('.npan .nit:has-text("estufa") [data-act="nIr"]'); await pg.waitForTimeout(150);
  confere('“Ver” leva a Análises', (await pg.textContent('h1')) === 'Monitoramento' && (await pg.$eval('[data-sls="an"]', b => b.getAttribute('aria-pressed'))) === 'true');

  // Excel
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 5000 }).catch(() => null), pg.click('[data-act="slXls"]')]);
  let xok = false; if (dl) { const b = fs.readFileSync(await dl.path()); xok = b.slice(0, 2).toString() === 'PK' && b.includes(Buffer.from('Perfil h')); }
  confere('Excel com as abas Amostras e Perfil hídrico', xok);

  // Relatórios e X-IA
  await vai(pg, 'rel'); await pg.click('[data-rls="solo"]'); await pg.waitForTimeout(150);
  confere('Relatórios: aba Umidade do solo com RU36', (await pg.textContent('#main')).includes('Umidade do solo por talhão') && (await pg.textContent('#main table.t')).includes('RU36'));
  const xs = await pg.evaluate(() => window.__im.xiaSolo({ talhao: 'ru36' }));
  confere('X-IA: ferramenta umidade_solo acha o RU36', xs.length === 1 && xs[0].talhao === 'RU36' && xs[0].deficit_cc_mm != null, JSON.stringify(xs[0]).slice(0, 120));

  // Como fazer
  await vai(pg, 'solo'); await pg.click('[data-sls="how"]'); await pg.waitForTimeout(120);
  const how = await pg.textContent('#main');
  confere('Como fazer: método da estufa, 105–110 °C, Embrapa e NBR 6457', how.includes('105–110 °C') && how.includes('Embrapa') && how.includes('NBR 6457'));

  // Excluir (dono)
  await pg.click('[data-sls="an"]'); await pg.waitForTimeout(120);
  const antes = await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('irrigamanager-local-v1')).solo).length);
  await pg.click('[data-act="slEdit"]'); await pg.waitForTimeout(120); await pg.click('[data-act="slDel"]'); await pg.click('[data-act="slDel"]'); await pg.waitForTimeout(200);
  const depois = await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('irrigamanager-local-v1')).solo).length);
  confere('dono exclui uma análise (com confirmação)', depois === antes - 1, antes + ' → ' + depois);
  await ctx.close();

  // Celular: formulário sem rolagem lateral
  const m = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await m.newPage(); p2.on('pageerror', e => erros.push(e.message));
  await p2.goto(APP); await p2.waitForTimeout(700);
  await vai(p2, 'solo'); await p2.waitForTimeout(150); await p2.click('[data-act="slNova"]'); await p2.waitForTimeout(150);
  const lg = await p2.evaluate(() => document.documentElement.scrollWidth);
  confere('celular: formulário cabe na tela', lg <= 390, lg);

  confere('sem erros de script na página', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam.' : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
