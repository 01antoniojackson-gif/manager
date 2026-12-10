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
  confere('aba Energia com as seções Painel, Por casa de bomba e Ranking de perdas', (await pg.$$eval('.ensub button', b => b.map(x => x.textContent))).join('|') === 'Painel|Por casa de bomba|Ranking de perdas');

  // números conferidos nas faturas
  const C = await pg.evaluate(() => { const c = window.__im.enCasaAno('2026'); return c.L.map(x => ({ g: x.g, rs: x.t.rs, nf: x.t.nf, perd: x.t.perd, P: x.t.P, kT: x.t.kT })); });
  const c3 = C.find(x => x.g === 'CBR03');
  confere('CBR03 em 2026: 10 faturas (jan a out), ultrapassagem somada R$ 51.066,71', c3 && c3.nf === 10 && perto(c3.P.ultr, 51066.71), c3 && c3.nf + ' · ' + c3.P.ultr.toFixed(2));
  const u66 = C.find(x => x.g === 'UC 9008166'), u20 = C.find(x => x.g === 'UC 58105320');
  confere('demanda complementar: UC 9008166 R$ 10.510,55 (abr) e UC 58105320 R$ 5.566,50 (mai)', u66 && perto(u66.P.comp, 10510.55) && u20 && perto(u20.P.comp, 5566.5), [u66 && u66.P.comp, u20 && u20.P.comp].join(' · '));
  const R = await pg.evaluate(() => { const r = window.__im.enRanking('2026'); return { L: r.L.map(x => x.g + ':' + x.P.tot.toFixed(2)), T: r.T, TF: r.TF, nm: r.nm }; });
  confere('ranking 2026: CBR03 em 1º, depois UC 9008166', R.L[0].startsWith('CBR03:') && R.L[1].startsWith('UC 9008166:'), R.L.slice(0, 4).join(' | '));
  const soma = R.T.ultr + R.T.comp + R.T.reat + R.T.multa + R.T.ponta;
  confere('total de perdas = soma dos tipos e menor que o total das faturas', perto(soma, R.T.tot) && R.T.tot < R.TF && R.nm === 10, R.T.tot.toFixed(2) + ' de ' + R.TF.toFixed(2));
  confere('6354165 (desativada) fora da análise por casa', !C.some(x => x.g === 'UC 6354165'));

  // por casa de bomba
  await pg.click('[data-act="enSub"][data-id="casa"]'); await pg.waitForTimeout(200);
  const th = await pg.$$eval('table.encm thead th', t => t.map(x => x.textContent));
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
  confere('detalhe da casa: KPIs, consumo, perdas por mês e UCs', dc.includes('CBR03 · 2026') && dc.includes('Perdas por mês') && !!(await pg.$('.agch[data-agch="enCP"] svg')) && dc.includes('UC 9008165'));
  await foto(pg, 'ec_casa', { fullPage: true });
  await pg.click('[data-act="enCasaVolta"]'); await pg.waitForTimeout(120);

  // ranking
  await pg.click('[data-act="enSub"][data-id="perd"]'); await pg.waitForTimeout(200);
  const rk = await pg.$$eval('.enrk > li', l => l.map(x => x.textContent));
  confere('ranking na tela: CBR03 em 1º com a ação "rever a demanda contratada"', rk.length >= 6 && rk[0].includes('CBR03') && rk[0].includes('rever a demanda contratada'), rk.length);
  confere('quadro com perdas, total, ritmo anual e por tipo', (await pg.textContent('main')).includes('No ritmo atual, por ano') && (await pg.textContent('.enpl')).includes('Demanda complementar'));
  await foto(pg, 'ec_ranking', { fullPage: true });
  await pg.click('[data-act="enPer"][data-id="3m"]'); await pg.waitForTimeout(150);
  confere('período: últimos 3 meses (ago a out/2026)', (await pg.textContent('main')).includes('08/2026 a 10/2026'));
  await pg.click('details.endes summary'); await pg.waitForTimeout(100);
  confere('perdas por fatura, da maior para a menor', (await pg.$$eval('details.endes tbody tr', r => r.length)) > 5);
  await pg.click('.enrk li .lk'); await pg.waitForTimeout(150);
  confere('clicar na casa do ranking abre o detalhe da casa', (await pg.textContent('main h2')).includes('CBR03'));

  // X-IA, relatórios, Excel
  const x = await pg.evaluate(() => window.__im.xiaEnergia({ ano: '2026' }).por_casa);
  confere('X-IA: resumo por casa e ranking de 2026', x.ano === '2026' && x.ranking[0].casa_ou_uso === 'CBR03' && x.mes_a_mes.length >= 6 && x.perdas_por_tipo_R$['Demanda complementar'] > 16000);
  await vai(pg, 'rel'); await pg.waitForTimeout(150); await pg.click('[data-rls="en"]'); await pg.waitForTimeout(200);
  const rl = await pg.textContent('main');
  confere('Relatórios → Gestão de energia: ranking de perdas e valor por casa de bomba', rl.includes('Ranking de perdas · 2026') && rl.includes('Valor das faturas por casa de bomba · 2026'));
  await foto(pg, 'ec_rel', { fullPage: true });
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('main [data-act="enXls"]')]);
  const xp = path.join(__dirname, 'saida', 'energia_casas.xlsx'); fs.mkdirSync(path.dirname(xp), { recursive: true }); await dl.saveAs(xp);
  const zipTxt = require('child_process').execSync('unzip -p "' + xp + '" xl/workbook.xml').toString();
  confere('Excel com as abas Casa × mês, Ranking de perdas e Perdas por fatura', zipTxt.includes('Casa × mês') && zipTxt.includes('Ranking de perdas') && zipTxt.includes('Perdas por fatura'));

  // celular
  const cel = await ctx.newPage(); cel.on('pageerror', e => erros.push(e.message));
  await cel.setViewportSize({ width: 390, height: 844 }); await cel.goto(APP); await cel.waitForTimeout(600); await carrega(cel);
  await vai(cel, 'en'); await cel.waitForTimeout(150); await cel.click('[data-act="enSub"][data-id="perd"]'); await cel.waitForTimeout(200);
  confere('celular: ranking abre', (await cel.$$eval('.enrk > li', l => l.length)) >= 6);
  await foto(cel, 'ec_cel', { fullPage: true });

  confere('sem erros de JavaScript', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam' : '\nTudo certo');
  process.exit(falhas ? 1 : 0);
})();
