// Teste da energia por casa de bomba e do ranking de perdas (v0.14.0), no modo local, com as faturas de 2025 e 2026
// (texto já lido dos PDFs, em tools/testes/dados/energia/ano). Uso: TZ=America/Sao_Paulo node tools/testes/t_energia_casas.js
// Com SHOTS=pasta, salva as telas.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const APP = 'file://' + path.resolve(__dirname, '../../index.html');
const SH = process.env.SHOTS || '';
const DADOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'energia', 'ano', 'energia_2025_2026.json'), 'utf8'));
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }
const perto = (a, b, t) => a != null && Math.abs(a - b) <= (t || 0.01);
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }
async function foto(pg, nome, op) { if (SH) await pg.screenshot(Object.assign({ path: path.join(SH, nome + '.png') }, op || {})); }
async function carrega(pg) { await pg.evaluate(d => { const E = window.__im.D.energia; Object.keys(d).forEach(k => { E[k] = d[k]; }); }, DADOS); }

(async () => {
  const nav = await chromium.launch(); const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, timezoneId: 'America/Sao_Paulo' });
  const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700); await carrega(pg);
  await vai(pg, 'en'); await pg.waitForTimeout(200);
  confere('aba Energia com as seções Painel, Por casa de bomba, Custo por pivô, Potencial de economia e Relatórios', (await pg.$$eval('.ensub button', b => b.map(x => x.textContent))).join('|') === 'Painel|Por casa de bomba|Custo por pivô|Potencial de economia|Relatórios');

  // números conferidos nas faturas
  const C = await pg.evaluate(() => { const c = window.__im.enCasaAno('2026'); return c.L.map(x => ({ g: x.g, rs: x.t.rs, nf: x.t.nf, perd: x.t.perd, P: x.t.P, kT: x.t.kT })); });
  const c3 = C.find(x => x.g === 'CBR03');
  confere('CBR03 em 2026: 10 faturas (jan a out), ultrapassagem somada R$ 51.066,71', c3 && c3.nf === 10 && perto(c3.P.ultr, 51066.71), c3 && c3.nf + ' · ' + c3.P.ultr.toFixed(2));
  const u66 = C.find(x => x.g === 'CBR01'), u20 = C.find(x => x.g === 'CBR11');
  confere('demanda complementar: UC 9008166 R$ 10.510,55 (abr) e UC 58105320 R$ 5.566,50 (mai)', u66 && perto(u66.P.comp, 10510.55) && u20 && perto(u20.P.comp, 5566.5), [u66 && u66.P.comp, u20 && u20.P.comp].join(' · '));
  const R = await pg.evaluate(() => { const r = window.__im.enRanking('2026'); return { L: r.L.map(x => x.g + ':' + x.P.tot.toFixed(2)), T: r.T, TF: r.TF, nm: r.nm }; });
  confere('ranking 2026: CBR03 em 1º, depois CBR01 (UC 9008166)', R.L[0].startsWith('CBR03:') && R.L[1].startsWith('CBR01:'), R.L.slice(0, 4).join(' | '));
  const soma = R.T.ultr + R.T.comp + R.T.reat + R.T.multa + R.T.ponta;
  confere('total de perdas = soma dos tipos e menor que o total das faturas', perto(soma, R.T.tot) && R.T.tot < R.TF && R.nm === 10, R.T.tot.toFixed(2) + ' de ' + R.TF.toFixed(2));
  confere('desativadas (6354165, CBR12 2º medidor) e SEDE fora da análise da irrigação', !C.some(x => x.g === 'UC 6354165' || x.g === 'SEDE') && C.filter(x => x.g === 'CBR12').length === 1);

  const P = await pg.evaluate(() => { const p = window.__im.enPotencial('2026'); return { T: p.T, c3: p.L[0] && p.L[0].sims[0] }; });
  confere('potencial 2026: gestão + investimento = total, menor que os encargos cobrados', perto(P.T.g_ + P.T.i_, P.T.tot) && P.T.tot < P.T.enc && perto(P.T.multa, 9663.06) && perto(P.T.reat, 39287.83), P.T.tot.toFixed(2) + ' de ' + P.T.enc.toFixed(2));
  confere('ponta: só a diferença de preço para fora da ponta (R$ 17.326 de R$ 22.282 cobrados)', Math.round(P.T.ponta) === 17326, P.T.ponta.toFixed(2));
  confere('simulação do contrato da CBR03: 70 → ~195 kW, economia = pago − simulado', P.c3 && P.c3.ideal === 195 && perto(P.c3.eco, P.c3.real - P.c3.sim), P.c3 && (P.c3.real.toFixed(0) + ' → ' + P.c3.sim.toFixed(0)));
  const s13 = await pg.evaluate(() => window.__im.enSimDem(window.__im.D.energia['59155104']));
  confere('CBR13 (0,84 kW de 150 kW): simulação não inventa economia quando a Enel já fatura pela medida', s13 && s13.eco === 0, s13 && (s13.real.toFixed(2) + ' × ' + s13.sim.toFixed(2)));
  // custo de energia por pivô e talhão (v0.17.0)
  const RT = await pg.evaluate(() => { const r = window.__im.enRateio(['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10']); const tl = r.TL.reduce((a, t) => a + t.rs, 0), pv = r.L.reduce((a, z) => a + z.rs, 0); return { tot: r.tot, n: r.L.length, pv, tl, p1: r.L.find(z => z.nome === 'Pivô 01'), sem: r.sem.length, av: r.av.map(a => a.casa + ':' + a.t) }; });
  confere('rateio 2026: soma dos pivôs = rateado; rateado + sem rateio = faturas das casas de bomba', perto(RT.pv, RT.tot.rs, 0.05) && RT.n >= 9, RT.tot.rs.toFixed(2) + ' + ' + RT.tot.sem.toFixed(2));
  confere('Pivô 01 (CBR01): R$/mm/ha = R$ por mil m³ ÷ 100', RT.p1 && perto(RT.p1.rs / RT.p1.m3 * 10, RT.p1.rsMil / 100, 1e-6) && RT.p1.ha > 39, RT.p1 && (RT.p1.rsMil / 100).toFixed(3));
  confere('talhões não passam do custo do pivô (rateio pelo volume)', RT.tl <= RT.pv + 0.05, RT.tl.toFixed(2) + ' ≤ ' + RT.pv.toFixed(2));
  confere('para conferir: CBR13 sem volume apontado agrupado numa linha', RT.av.filter(a => a.startsWith('CBR13:')).length === 1 && RT.av.some(a => a.startsWith('CBR13:') && a.includes('9 fatura(s)')));
  await pg.click('[data-act="enSub"][data-id="piv"]'); await pg.waitForTimeout(200);
  const pvT = await pg.textContent('main');
  confere('tela Custo por pivô: pivôs do mais barato ao mais caro, mês a mês, 2026 × 2025, talhões e o que conferir', pvT.includes('Custo de energia por pivô · 2026') && pvT.includes('Pivôs do mais barato ao mais caro') && pvT.includes('R$ por mm/ha, mês a mês') && pvT.includes('2026 × 2025') && pvT.includes('Por talhão') && pvT.includes('Para conferir'));
  await foto(pg, 'ec_pivo', { fullPage: true });
  const xp2 = await pg.evaluate(() => window.__im.xiaEnPivos({ ano: '2026', talhao: 'RU38' }));
  confere('X-IA: ferramenta energia_pivos com o talhão RU38', xp2.pivos.length >= 9 && xp2.talhoes.length === 1 && xp2.talhoes[0].talhao === 'RU38' && xp2.talhoes[0].total_R$ > 0, JSON.stringify(xp2.talhoes[0]));
  await vai(pg, 'pivos'); await pg.waitForTimeout(200);
  confere('aba Pivôs: quadro "Energia do bombeamento" com R$/mm/ha', (await pg.textContent('main')).includes('Energia do bombeamento') && (await pg.textContent('main')).includes('R$/mm/ha'));
  await foto(pg, 'ec_pivos_aba', { fullPage: true });
  await pg.click('[data-act="enPivGo"]'); await pg.waitForTimeout(150);
  confere('"Ver na Gestão de energia" abre o custo por pivô', (await pg.textContent('main')).includes('Custo de energia por pivô'));
  await vai(pg, 'en');

  // por casa de bomba
  await pg.click('[data-act="enSub"][data-id="casa"]'); await pg.waitForTimeout(200);
  const th = await pg.$eval('table.encm', t => [...t.querySelectorAll('thead th')].map(x => x.textContent));
  confere('tabela casa × mês com jan a dez e o ano', th.length === 14 && th[1] === 'jan' && th[12] === 'dez' && th[13] === 'Ano', th.join(','));
  confere('valor padrão em R$: CBR03 no topo com total do ano', (await pg.$eval('table.encm tbody tr', r => r.textContent)).includes('CBR03'));
  for (const m of ['kwh', 'rskwh', 'kwhm3', 'perd']) { await pg.click('[data-act="enMet"][data-id="' + m + '"]'); await pg.waitForTimeout(120); }
  confere('troca o valor (kWh, R$/kWh, kWh/m³, perdas) sem erro', (await pg.$eval('[data-act="enMet"][data-id="perd"]', b => b.getAttribute('aria-pressed'))) === 'true' && erros.length === 0);
  await pg.click('[data-act="enMet"][data-id="rs"]'); await pg.waitForTimeout(120);
  confere('gráfico empilhado por casa e comparação R$/kWh × kWh/m³', !!(await pg.$('.agch[data-agch="enCS"] svg rect')) && !!(await pg.$('table.encmp tbody tr')));
  const sv = await pg.$('.agch[data-agch="enCS"] svg'); await sv.scrollIntoViewIfNeeded(); const bb = await sv.boundingBox();
  await pg.mouse.move(bb.x + bb.width * 0.62, bb.y + bb.height * 0.5); await pg.waitForTimeout(120);
  const tip = await pg.$eval('.agch[data-agch="enCS"] .agtip', e => ({ v: !e.hidden, t: e.textContent }));
  confere('dica do gráfico com mês, casas e total', tip.v && tip.t.includes('/2026') && tip.t.includes('Total'), tip.t.slice(0, 90));
  await foto(pg, 'ec_casas', { fullPage: true });
  await pg.click('[data-act="enAno"][data-id="2025"]'); await pg.waitForTimeout(150);
  confere('ano 2025 disponível (faturas de mar a mai/2025 e o histórico)', (await pg.textContent('main')).includes('Casa de bomba × mês · 2025'));
  await pg.click('[data-act="enAno"][data-id="2026"]'); await pg.waitForTimeout(150);
  await pg.click('[data-act="enCasaVer"][data-id="CBR03"]'); await pg.waitForTimeout(200);
  const dc = await pg.textContent('main');
  confere('detalhe da casa: KPIs, consumo, encargos por mês, potencial e UCs', dc.includes('CBR03 · 2026') && dc.includes('Encargos e penalidades por mês') && dc.includes('Potencial de economia') && !!(await pg.$('.agch[data-agch="enCP"] svg')) && dc.includes('UC 9008165'));
  await foto(pg, 'ec_casa', { fullPage: true });
  await pg.click('[data-act="enCasaVolta"]'); await pg.waitForTimeout(120);

  // ranking
  await pg.click('[data-act="enSub"][data-id="perd"]'); await pg.waitForTimeout(200);
  const rk = await pg.$eval('.enrk', o => [...o.children].map(x => x.textContent));
  confere('potencial de economia na tela: CBR03 em 1º, sem a SEDE, com a ação de contrato 70 → ~195 kW', rk.length >= 6 && rk.length <= 8 && rk[0].includes('CBR03') && rk[0].includes('Contrato da UC 9008165: de 70 para ~195 kW') && !rk.some(t => t.includes('SEDE')), rk.length);
  confere('quadro com perdas, total, ritmo anual e por tipo', (await pg.textContent('main')).includes('No ritmo atual, por ano') && (await pg.textContent('.enpl')).includes('Ajustar o contrato de demanda') && (await pg.textContent('main')).includes('Encargos e penalidades cobrados'));
  await foto(pg, 'ec_ranking', { fullPage: true });
  await pg.click('[data-act="enPer"][data-id="3m"]'); await pg.waitForTimeout(150);
  confere('período: últimos 3 meses (ago a out/2026)', (await pg.textContent('main')).includes('08/2026 a 10/2026'));
  await pg.click('details.endes summary'); await pg.waitForTimeout(100);
  confere('perdas por fatura, da maior para a menor', (await pg.$$eval('details.endes tbody tr', r => r.length)) > 5);
  await pg.click('.enrk li .lk'); await pg.waitForTimeout(150);
  confere('clicar na casa do ranking abre o detalhe da casa', (await pg.textContent('main h2')).includes('CBR03'));

  // SEDE fora da irrigação, desativadas à parte e relatórios (v0.15.0)
  await vai(pg, 'en'); await pg.click('[data-act="enSub"][data-id="pain"]'); await pg.waitForTimeout(150);
  const pn = await pg.textContent('main');
  confere('painel: quadro "Fora da irrigação" com a SEDE e tabela só da irrigação', pn.includes('Fora da irrigação') && !(await pg.$$eval('table.enuc tbody tr', r => r.map(x => x.textContent))).some(t => t.includes('SEDE')));
  confere('desativadas ocultas por padrão, com botão "Ver desativadas"', (await pg.textContent('[data-act="enDesTog"]')).includes('Ver desativadas') && !(await pg.$('.endesc')));
  await pg.click('[data-act="enDesTog"]'); await pg.waitForTimeout(150);
  confere('"Ver desativadas" mostra o quadro à parte', !!(await pg.$('.endesc')) && (await pg.textContent('.endesc')).includes('6354165'));
  await pg.click('[data-act="enSub"][data-id="casa"]'); await pg.waitForTimeout(150);
  const cs = await pg.$$eval('.card h3', h => h.map(x => x.textContent));
  confere('por casa: quadros "Fora da irrigação" e "UCs desativadas" à parte', cs.some(t => t.startsWith('Fora da irrigação')) && cs.some(t => t.startsWith('UCs desativadas')));
  await pg.click('[data-act="enSub"][data-id="perd"]'); await pg.waitForTimeout(150);
  const ps = await pg.$$eval('.card h3', h => h.map(x => x.textContent));
  confere('custos evitáveis: SEDE e desativadas em quadros à parte', ps.some(t => t.startsWith('Fora da irrigação')) && ps.some(t => t.startsWith('UCs desativadas')));
  await foto(pg, 'ec_ranking_v15', { fullPage: true });
  await pg.click('[data-act="enDesTog"]'); await pg.waitForTimeout(100);
  await pg.click('[data-act="enSub"][data-id="rel"]'); await pg.waitForTimeout(150);
  confere('relatórios: comparativo 2026 × 2025 da irrigação', (await pg.textContent('main')).includes('Comparativo 2026 × 2025'));
  await foto(pg, 'ec_rel_ano', { fullPage: true });
  await pg.click('[data-act="enCmpG"][data-id="CBR03"]'); await pg.waitForTimeout(120);
  confere('comparativo por casa (CBR03)', (await pg.textContent('main')).includes('Comparativo 2026 × 2025') && (await pg.textContent('main')).includes('CBR03 · mesmo mês'));
  await pg.click('[data-act="enRel"][data-id="dem"]'); await pg.waitForTimeout(150);
  const dl1 = await pg.evaluate(() => window.__im.enDemLinhas().map(x => x.g + ':' + x.dc + ':' + x.ac + ':' + x.sug));
  confere('demanda: CBR03 70 kW acima em 12 de 12 meses, contrato ideal simulado ~195 kW', dl1.some(t => /^CBR03:70:12:195$/.test(t)), dl1.join(' | '));
  await foto(pg, 'ec_rel_dem', { fullPage: true });
  await pg.click('[data-act="enRel"][data-id="atr"]'); await pg.waitForTimeout(150);
  const at = await pg.evaluate(() => { const L = window.__im.enAtrLinhas(); return { n: L.length, sede: L.some(x => x.g === 'SEDE') }; });
  confere('pagamentos em atraso: faturas com multa, inclusive a SEDE', at.n > 30 && at.sede, at.n);
  await pg.click('[data-act="enRel"][data-id="bomb"]'); await pg.waitForTimeout(150);
  const bo = await pg.evaluate(() => window.__im.enBombLinhas('2026').filter(x => x.m3 > 0).map(x => x.g + ':' + (x.rsm3 ? Math.round(x.rs / x.rsm3 * 1000) : '-')));
  confere('custo de bombeamento: R$ por mil m³ por casa (volume da Gestão de irrigação)', bo.length >= 1 && (await pg.textContent('main')).includes('R$ por mil m³'), bo.join(' | '));
  await foto(pg, 'ec_rel_bomb', { fullPage: true });
  // cadastro: fora da irrigação
  await pg.click('[data-act="enSub"][data-id="pain"]'); await pg.waitForTimeout(120);
  await pg.click('[data-act="enVer"][data-id="9009173"]'); await pg.waitForTimeout(150);
  confere('detalhe da SEDE com "Fora da irrigação" marcado', await pg.isChecked('#enFora') && (await pg.textContent('main h2')).includes('Fora da irrigação'));
  await pg.click('[data-act="enVolta"]'); await pg.waitForTimeout(100);
  await pg.click('[data-act="enDesTog"]'); await pg.waitForTimeout(100); await pg.click('.endesc [data-act="enVer"][data-id="6354165"]'); await pg.waitForTimeout(150);
  confere('detalhe da desativada com aviso "fora dos totais" e Reativar', (await pg.textContent('.enaviso')).includes('fora dos totais') && !!(await pg.$('[data-act="enReativar"]')));
  await pg.click('[data-act="enVolta"]'); await pg.waitForTimeout(100);

  // casa de bomba em primeiro lugar (v0.17.1)
  await pg.click('[data-act="enSub"][data-id="pain"]'); await pg.waitForTimeout(150);
  const ln = await pg.$$eval('table.enuc tbody tr', r => r.map(x => x.cells[0].textContent));
  confere('painel: uma linha por casa de bomba, com a UC embaixo', ln.length >= 6 && ln.some(t => t.startsWith('CBR03') && t.includes('UC 9008165')) && !ln.some(t => /^UC \d/.test(t) && !t.includes('sem casa')), ln.join(' | '));
  const at1 = await pg.evaluate(() => window.__im.enAvisos().map(a => a.t));
  confere('avisos começam pela casa de bomba: "CBR03 (UC 9008165): ..."', at1.some(t => t.startsWith('CBR03 (UC 9008165):')) && !at1.some(t => /^UC \d+ ·/.test(t)), at1[0]);
  await pg.click('.enav [data-act="enCasaPerd"][data-id="CBR03"]'); await pg.waitForTimeout(200);
  confere('"Ver CBR03" no aviso abre a página da casa', (await pg.textContent('main h2')).includes('CBR03 · '));
  await pg.click('[data-act="enSub"][data-id="pain"]'); await pg.waitForTimeout(150);
  await foto(pg, 'ec_painel_casa', { fullPage: true });
  await pg.evaluate(() => { window.__im.S.enU = '9008165'; }); await vai(pg, 'en'); await pg.waitForTimeout(150);
  confere('detalhe da UC com a casa primeiro: "CBR03 · UC 9008165"', (await pg.textContent('main h2')).startsWith('CBR03 · UC 9008165'));
  await pg.click('[data-act="enVolta"]'); await pg.waitForTimeout(100);

  // X-IA, relatórios, Excel
  const x = await pg.evaluate(() => window.__im.xiaEnergia({ ano: '2026' }).por_casa);
  confere('X-IA: resumo por casa e ranking de 2026', x.ano === '2026' && x.ranking[0].casa_ou_uso === 'CBR03' && x.mes_a_mes.length >= 6 && x.encargos_por_tipo_R$['Demanda complementar'] > 16000 && x.potencial_de_economia.casas[0].casa_ou_uso === 'CBR03' && x.potencial_de_economia.casas[0].contratos[0].ideal_kW === 195);
  await vai(pg, 'rel'); await pg.waitForTimeout(150); await pg.click('[data-rls="en"]'); await pg.waitForTimeout(200);
  const rl = await pg.textContent('main');
  confere('Relatórios → Gestão de energia: custos evitáveis, valor por casa, SEDE à parte e os novos relatórios', rl.includes('Encargos e penalidades · 2026') && rl.includes('Potencial de economia') && rl.includes('Fora da irrigação') && rl.includes('Custo de bombeamento') && rl.includes('Demanda contratada × medida') && rl.includes('Valor das faturas por casa de bomba · 2026'));
  await foto(pg, 'ec_rel', { fullPage: true });
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('main [data-act="enXls"]')]);
  const xp = path.join(__dirname, 'saida', 'energia_casas.xlsx'); fs.mkdirSync(path.dirname(xp), { recursive: true }); await dl.saveAs(xp);
  const zipTxt = require('child_process').execSync('unzip -p "' + xp + '" xl/workbook.xml').toString();
  confere('Excel com as abas Casa × mês, Custos evitáveis, Comparativo, Demanda, Pagamentos em atraso e Custo de bombeamento', zipTxt.includes('Casa × mês') && zipTxt.includes('Potencial de economia') && zipTxt.includes('Custo por pivô') && zipTxt.includes('Custo por talhão') && zipTxt.includes('Simulação de demanda') && zipTxt.includes('Encargos e penalidades') && zipTxt.includes('Comparativo ano a ano') && zipTxt.includes('Demanda contratada x medida') && zipTxt.includes('Pagamentos em atraso') && zipTxt.includes('Custo de bombeamento'));

  // celular
  const cel = await ctx.newPage(); cel.on('pageerror', e => erros.push(e.message));
  await cel.setViewportSize({ width: 390, height: 844 }); await cel.goto(APP); await cel.waitForTimeout(600); await carrega(cel);
  await vai(cel, 'en'); await cel.waitForTimeout(150); await cel.click('[data-act="enSub"][data-id="perd"]'); await cel.waitForTimeout(200);
  confere('celular: ranking abre', (await cel.$$eval('.enrk > li', l => l.length)) >= 6);
  await foto(cel, 'ec_cel', { fullPage: true });

  // v0.18.1: faturas faltando no ano (até outubro, como na conferência de 10/12)
  const FA = await pg.evaluate(() => { const o = {}; window.__im.enFaltaGrupos('2026', undefined, '2026-10').forEach(x => { o[x.g] = x.f.map(z => z.ref.slice(5)).join(','); }); return o; });
  confere('faltando até out/2026: CBR05 jan,fev,mar,mai,jul,ago,out; CBR09 jan,set; CBR01, CBR13 e SEDE jan; CBR12 set; CBR03 e CBR11 completas',
    FA.CBR05 === '01,02,03,05,07,08,10' && FA.CBR09 === '01,09' && FA.CBR01 === '01' && FA.CBR13 === '01' && FA.SEDE === '01' && FA.CBR12 === '09' && FA.CBR03 === '' && FA.CBR11 === '', JSON.stringify(FA));
  const k5 = await pg.evaluate(() => window.__im.enFaltam(window.__im.D.energia['6354197'], '2026', '2026-10').find(z => z.ref === '2026-01'));
  confere('mês faltando mostra o consumo registrado pela Enel (CBR05 jan/2026: 28.859 kWh)', k5 && k5.kwh === 28859, k5 && k5.kwh);
  const fav = await pg.evaluate(() => window.__im.enFaltaAvisos('2026').map(a => a.t));
  confere('aviso por casa: "CBR05: faltam N faturas de 2026" em 1º; UC 56302615 parada desde 05/2025 à parte', fav[0] && fav[0].startsWith('CBR05: faltam ') && fav.some(t => t.startsWith('UC 56302615 (sem casa de bomba): nenhuma fatura desde 05/2025')), fav.join(' | '));
  await vai(pg, 'en'); await pg.waitForTimeout(150); await pg.click('[data-act="enSub"][data-id="pain"]').catch(() => {}); await pg.waitForTimeout(200);
  const pf = await pg.textContent('main');
  confere('Painel: quadro "Faturas de 2026" com "falta" e o aviso da CBR05 no Atenção', pf.includes('Faturas de 2026') && pf.includes('faltando até') && pf.includes('CBR05: faltam'));
  await foto(pg, 'ef_painel', { fullPage: true });
  await pg.click('[data-act="enSub"][data-id="casa"]'); await pg.waitForTimeout(200);
  await pg.click('[data-act="enMet"][data-id="rs"]').catch(() => {}); await pg.waitForTimeout(200);
  const cm = await pg.textContent('main');
  confere('Casa × mês em R$: "falta" no lugar do valor e "incompleto" no total do ano', cm.includes('incompleto · faltam 8') && (await pg.$$eval('.card .pill.warn', e => e.filter(x => x.textContent === 'falta').length)) >= 10);
  await foto(pg, 'ef_casames', { fullPage: true });
  await pg.evaluate(() => { const b = document.createElement('button'); b.setAttribute('data-act', 'enCasaPerd'); b.setAttribute('data-id', 'CBR05'); b.id = 'tC5'; document.querySelector('main').appendChild(b); }); await pg.click('#tC5'); await pg.waitForTimeout(300);
  const c5 = await pg.textContent('main');
  confere('página da CBR05: "Faltam N faturas" com os meses e o consumo da Enel', /Faltam \d+ faturas/.test(c5) && c5.includes('a Enel registrou 28.859 kWh'), (c5.match(/Faltam \d+ faturas/) || [''])[0]);
  await foto(pg, 'ef_cbr05', { fullPage: true });
  await vai(pg, 'en'); await pg.click('[data-act="enSub"][data-id="pain"]').catch(() => {}); await pg.waitForTimeout(150);

  // v0.17.2: faturas importadas sem o cadastro (ex.: arquivo do zip aberto no computador) — o app liga cada UC à casa sozinho
  const sc = await ctx.newPage(); sc.on('pageerror', e => erros.push(e.message));
  await sc.goto(APP); await sc.waitForTimeout(600);
  await sc.evaluate(d => { const E = window.__im.D.energia; Object.keys(d).forEach(k => { const o = JSON.parse(JSON.stringify(d[k])); delete o.casa; delete o.uso; delete o.fora; delete o.desatMan; if (k === '58255715') o.desat = false; E[k] = o; }); }, DADOS);
  const SC = await sc.evaluate(() => window.__im.enCasaAno('2026').L.map(x => x.g));
  confere('sem cadastro salvo: as faturas caem nas casas (CBR01, CBR03, CBR05, CBR09, CBR11, CBR12, CBR13), sem "UC 9008165"', ['CBR01','CBR03','CBR05','CBR09','CBR11','CBR12','CBR13'].every(c => SC.includes(c)) && !SC.includes('UC 9008165') && !SC.includes('SEDE') && SC.filter(g => g === 'CBR12').length === 1, SC.join(', '));
  const sx = await sc.evaluate(() => { const E = window.__im.D.energia; return { sede: E['9009173'].uso + '|' + E['9009173'].fora, m2: E['58255715'].desat, fo: window.__im.enFora().map(d => d.uso).join(',') }; });
  confere('sem cadastro salvo: SEDE fora da irrigação e o 2º medidor da CBR12 desativado', sx.sede === 'SEDE|true' && sx.m2 === true && sx.fo === 'SEDE', JSON.stringify(sx));
  const al = await sc.evaluate(() => { const F = { uc: '9007508' }; window.__im.enApelido(F); const n = window.__im.enMerge(null, { uc: '9008165', ref: '2026-11', total: 100, kwh: { p: 0, fp: 500, r: 0 }, grupo: 'A4', itens: [], cat: {}, hist: {} }, 'x.pdf'); const m = window.__im.enCadastro({ uc: '9008166', casa: '', uso: '', cadMan: true }); return F.uc + '|' + n.casa + '|' + (m.casa || '-'); });
  confere('fatura antiga 9007508 vai para a CBR09; UC nova importada já recebe a casa; ajuste manual é respeitado', al === '61330354|CBR03|-', al);
  await sc.click('.rail > [data-go="en"]').catch(() => {}); await sc.waitForTimeout(200);
  await foto(sc, 'ec_sem_cadastro', { fullPage: true });

  confere('sem erros de JavaScript', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam' : '\nTudo certo');
  process.exit(falhas ? 1 : 0);
})();
