// Teste do Monitoramento → Água de irrigação (pH e CE) (v0.11.0), no modo local: histórico importado da planilha,
// médias corrigidas, painel, gráficos com dica, coletas, lançamento, sino, X-IA, Relatórios, Configurações e Excel.
// Uso: node tools/testes/t_agua.js   (precisa do Playwright com o Chromium instalado)
// Com SHOTS=pasta, salva as telas usadas na página de aprovação.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
const SH = process.env.SHOTS || '';
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }
const perto = (a, b, t) => a != null && Math.abs(a - b) <= (t || 0.005);
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }
async function foto(pg, nome, op) { if (SH) await pg.screenshot(Object.assign({ path: path.join(SH, nome + '.png') }, op || {})); }

(async () => {
  const nav = await chromium.launch();
  const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700);

  // Histórico da planilha e médias
  const h = await pg.evaluate(() => { const co = window.__im.agColetas('lim'); const m = window.__im.agMed; const ult = co[0], pri = co[co.length - 1]; return { n: co.length, pri: pri.data, ult: ult.data, mp: m(pri, 'ph'), mc: m(pri, 'ce'), up: m(ult, 'ph'), sem02: co.every(x => !(x.l || {}).CBR02) }; });
  confere('31 coletas da planilha importadas (09/01 a 15/09/2026)', h.n === 31 && h.pri === '2026-01-09' && h.ult === '2026-09-15', h.n + ' · ' + h.pri + ' a ' + h.ult);
  confere('média corrigida da 1ª coleta: pH 9,55 (a planilha mostrava 6,37) e CE 0,3025', perto(h.mp, 9.55) && perto(h.mc, 0.3025, 1e-6), h.mp + ' · ' + h.mc);
  confere('média da última coleta: pH 9,70', perto(h.up, 9.7), h.up);
  confere('CBR02 sem leitura no histórico', h.sem02);

  // Menu e área
  const menu = await pg.$$eval('.rail > [data-go]', bs => bs.map(b => b.textContent.trim()));
  confere('menu: “Monitoramento” no lugar de “Análise de umidade do solo”', menu.some(t => t.startsWith('Monitoramento')) && !menu.some(t => t.includes('Análise de umidade')), menu.join(','));
  await vai(pg, 'solo'); await pg.waitForTimeout(150);
  confere('título da aba: Monitoramento', (await pg.textContent('h1')) === 'Monitoramento');
  confere('abre em Umidade do solo, com a escolha das duas áreas', (await pg.$eval('[data-moa="solo"]', b => b.getAttribute('aria-pressed'))) === 'true' && !!(await pg.$('[data-moa="agua"]')) && !!(await pg.$('[data-sls="res"]')));
  await pg.click('[data-moa="agua"]'); await pg.waitForTimeout(250);
  const t1 = await pg.textContent('#main');
  confere('painel da água: última coleta 15/09/2026, atrasada', t1.includes('15/09/2026') && t1.includes('Atrasada'));
  confere('cartões: pH 9,70 acima da faixa; CE 0,31 sem restrição; 5 de 5 casas fora', t1.includes('9,70') && t1.includes('Acima da faixa') && t1.includes('0,31') && t1.includes('Sem restrição') && /5\s*de 5/.test(t1));
  confere('CBR02 aparece “sem leitura”', t1.includes('sem leitura nesta coleta'));
  const linhas = await pg.$$eval('.agch[data-agch="ph"] path.agln', ps => ps.length);
  confere('gráfico de pH: 5 casas com leitura + média', linhas === 5 && !!(await pg.$('.agch[data-agch="ph"] path.agmdl')), linhas);
  confere('faixa normal sombreada no gráfico de pH e faixa sem restrição no de CE', !!(await pg.$('.agch[data-agch="ph"] rect.agband')) && !!(await pg.$('.agch[data-agch="ce"] rect.agband')));
  await foto(pg, 'ag_painel', { fullPage: true });
  // dica do gráfico
  const sv = await pg.$('.agch[data-agch="ph"] svg'); await sv.scrollIntoViewIfNeeded(); const bb = await sv.boundingBox();
  await pg.mouse.move(bb.x + bb.width * 0.985, bb.y + bb.height * 0.4); await pg.waitForTimeout(120);
  const tip = await pg.$eval('.agch[data-agch="ph"] .agtip', e => ({ v: !e.hidden, t: e.textContent }));
  confere('dica mostra a data e os valores da coleta mais perto', tip.v && tip.t.includes('15/09/2026') && tip.t.includes('CBR01') && tip.t.includes('9,9') && tip.t.includes('Média'), tip.t);
  const card = await pg.$('.agch[data-agch="ph"]'); const cb = await card.boundingBox();
  await foto(pg, 'ag_dica', { clip: { x: cb.x - 16, y: cb.y - 120, width: cb.width + 32, height: cb.height + 130 } });
  await pg.mouse.move(5, 5); await pg.waitForTimeout(60);
  confere('dica some ao sair do gráfico', await pg.$eval('.agch[data-agch="ph"] .agtip', e => e.hidden));
  // legenda e período
  await pg.click('[data-agl="CBR01"]'); await pg.waitForTimeout(150);
  confere('legenda: tirar CBR01 esconde a linha', (await pg.$$eval('.agch[data-agch="ph"] path.agln', ps => ps.length)) === 4 && (await pg.$eval('[data-agl="CBR01"]', b => b.getAttribute('aria-pressed'))) === 'false');
  await pg.click('[data-agl="CBR01"]'); await pg.waitForTimeout(120);
  await pg.click('[data-agp="3"]'); await pg.waitForTimeout(150);
  confere('período de 3 meses sem coletas suficientes avisa', (await pg.textContent('#main')).includes('pelo menos 2 coletas'));
  await pg.click('[data-agp="all"]'); await pg.waitForTimeout(120);

  // Coletas
  await pg.click('[data-ags="col"]'); await pg.waitForTimeout(150);
  const nl = await pg.$$eval('.agtab tbody tr', r => r.length);
  const nf = await pg.$$eval('.agtab td.agfora', r => r.length);
  confere('Coletas: 31 linhas, leituras fora da faixa marcadas com ▲', nl === 31 && nf > 100 && (await pg.textContent('.agtab')).includes('▲'), nl + ' linhas · ' + nf + ' marcadas');
  await foto(pg, 'ag_coletas', { fullPage: false });
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 5000 }).catch(() => null), pg.click('[data-act="agXls"]')]);
  let xok = false; if (dl) { const f = await dl.path(); const b = fs.readFileSync(f); xok = b.slice(0, 2).toString() === 'PK' && b.length > 3000 && dl.suggestedFilename().endsWith('.xlsx'); }
  confere('Excel no formato da planilha (pH e Ce Dados, Resumo mensal, Faixas)', xok, dl && dl.suggestedFilename());

  // Como medir
  await pg.click('[data-ags="how"]'); await pg.waitForTimeout(120);
  const how = await pg.textContent('#main');
  confere('Como medir: calibração, unidade e faixas da FAO', how.includes('tampão') && how.includes('µS/cm') && how.includes('6,5 a 8,4') && how.includes('FAO'));

  // Nova coleta
  await pg.click('[data-act="agNova"]'); await pg.waitForTimeout(150);
  const hoje = await pg.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
  confere('formulário com as 6 casas de bomba', (await pg.$$eval('.agrow', r => r.length)) === 6);
  await pg.fill('[data-ag="CBR03:ce"]', '300'); await pg.waitForTimeout(60);
  confere('CE em µS/cm é percebida na hora', (await pg.textContent('#agS2')).includes('µS/cm'));
  await pg.fill('[data-ag="CBR03:ce"]', '0.30');
  await pg.fill('[data-ag="CBR01:ph"]', '7.8'); await pg.fill('[data-ag="CBR01:ce"]', '0.45');
  await pg.fill('[data-ag="CBR03:ph"]', '8.9'); await pg.fill('[data-ag="CBR05:ce"]', '1.2'); await pg.fill('#agResp', 'Ana');
  await pg.waitForTimeout(60);
  confere('situação aparece ao digitar (pH 7,8 normal; 8,9 acima; CE 1,2 com restrição)', (await pg.textContent('#agS0')).includes('Normal') && (await pg.textContent('#agS2')).includes('Acima da faixa') && (await pg.textContent('#agS3')).includes('leve a moderada'));
  // fotos: uma da CBR01 e uma geral
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAQ0lEQVR42u3OMQ0AAAgDsM2/aDDBQUgq0Nb2PJGAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAuxM2swGBP/tz9QAAAABJRU5ErkJggg==', 'base64');
  for (const c of ['CBR01', '_g']) {
    const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-act="agFoto"][data-casa="' + c + '"]')]);
    await fc.setFiles({ name: 'leitura.png', mimeType: 'image/png', buffer: PNG }); await pg.waitForTimeout(500);
  }
  confere('foto da CBR01 e foto geral aparecem no formulário', (await pg.$$eval('.agrow:first-child .agft img', i => i.length)) === 1 && (await pg.$$eval('.agfg .agft img', i => i.length)) === 1);
  const [fc2] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-act="agFoto"][data-casa="CBR01"]')]);
  await fc2.setFiles({ name: 'b.png', mimeType: 'image/png', buffer: PNG }); await pg.waitForTimeout(500);
  await pg.click('.agrow:first-child [data-act="agFdel"][data-i="1"]'); await pg.waitForTimeout(120);
  confere('apagar uma foto antes de salvar', (await pg.$$eval('.agrow:first-child .agft img', i => i.length)) === 1);
  await foto(pg, 'ag_form', { fullPage: true });
  await pg.click('[data-act="agSalvar"]'); await pg.waitForTimeout(600);
  const fts = await pg.evaluate(() => { const x = window.__im.agColetas('lim')[0]; return x.fotos || {}; });
  confere('fotos salvas na coleta (guardadas no aparelho no modo local)', (fts.CBR01 || []).length === 1 && (fts._g || []).length === 1 && String(fts.CBR01[0]).startsWith('l:'), JSON.stringify(fts));
  confere('painel mostra o botão de fotos na casa e na coleta', (await pg.$$eval('.agfb', b => b.length)) === 2);
  await pg.click('.agfb[data-casa="CBR01"]'); await pg.waitForTimeout(400);
  const im = await pg.$eval('.agfgal img', i => ({ ok: i.complete && i.naturalWidth > 0 }));
  confere('ver fotos abre a imagem salva', im.ok);
  await foto(pg, 'ag_fotover');
  await pg.click('[data-close="1"]'); await pg.waitForTimeout(100);
  const t2 = await pg.textContent('#main');
  const fd = hoje.split('-').reverse().join('/');
  confere('coleta salva vira a última do painel', t2.includes('Coleta de ' + fd) && !t2.includes('Atrasada'));
  confere('média só das casas preenchidas (pH 8,35)', t2.includes('8,35'));
  let N = await pg.evaluate(() => window.__im.notifs().pend.map(x => x.t).join(' | '));
  confere('sino deixa de avisar o atraso', !N.includes('pH e CE'), N);
  const it = await pg.evaluate(() => window.__im.xiaAguaItens().map(x => x.st + ':' + x.t));
  confere('X-IA avisa pH fora da faixa e CE com restrição', it.some(x => x.startsWith('warn:pH da água fora da faixa em 1 de 2')) && it.some(x => x.includes('CE da água com restrição leve a moderada em 1 casa')), it.join(' | '));
  // duplicada
  await pg.click('[data-act="agNova"]'); await pg.waitForTimeout(120); await pg.fill('[data-ag="CBR11:ph"]', '9'); await pg.click('[data-act="agSalvar"]'); await pg.waitForTimeout(150);
  confere('não deixa duas coletas no mesmo dia', !!(await pg.$('.agform')) && (await pg.evaluate(() => window.__im.agColetas('lim').length)) === 32);
  await pg.click('[data-act="agCancela"]'); await pg.waitForTimeout(100);
  // editar e excluir
  await pg.click('[data-ags="col"]'); await pg.waitForTimeout(120);
  confere('lista de coletas mostra o 📷 com 2 fotos', (await pg.textContent('.agtab tbody tr:first-child .agfb')).trim() === '2');
  await foto(pg, 'ag_colfoto', { clip: { x: 286, y: 120, width: 994, height: 300 } });
  await pg.click('.agtab tbody tr:first-child [data-act="agEdit"]'); await pg.waitForTimeout(120);
  confere('abrir a coleta traz os valores e as fotos', (await pg.inputValue('[data-ag="CBR01:ph"]')) === '7.8' && (await pg.inputValue('#agResp')) === 'Ana' && (await pg.$$eval('.agft img', i => i.length)) === 2);
  await pg.waitForTimeout(300); confere('miniaturas das fotos salvas carregam', await pg.$$eval('.agft img', i => i.every(x => x.complete && x.naturalWidth > 0)));
  await pg.click('[data-act="agDel"]'); await pg.waitForTimeout(80); await pg.click('[data-act="agDel"]'); await pg.waitForTimeout(200);
  confere('excluir pede confirmação e apaga', (await pg.evaluate(() => window.__im.agColetas('lim').length)) === 31);
  N = await pg.evaluate(() => window.__im.notifs().pend.map(x => x.t + ' — ' + x.x).join(' | '));
  confere('sino volta a avisar: coleta atrasada', N.includes('Coleta de pH e CE da água atrasada') && N.includes('15/09/2026'), N);
  await pg.click('[data-act="sino"]'); await pg.waitForTimeout(150);
  await foto(pg, 'ag_sino');
  await pg.click('.npan .nit:has-text("pH e CE") [data-act="nIr"]'); await pg.waitForTimeout(150);
  confere('sino leva ao painel da água', (await pg.$eval('[data-moa="agua"]', b => b.getAttribute('aria-pressed'))) === 'true' && (await pg.$eval('[data-ags="pain"]', b => b.getAttribute('aria-pressed'))) === 'true');

  // X-IA
  const xa = await pg.evaluate(() => window.__im.xiaAgua({ casa: 'cbr3' }));
  confere('ferramenta da X-IA: casa CBR03, última coleta e meses', xa.casas.join() === 'CBR03' && xa.ultima_coleta.data === '2026-09-15' && xa.ultima_coleta.leituras[0].pH === 9.9 && xa.por_mes.length === 9 && xa.faixas.pH_normal === '6.5 a 8.4', JSON.stringify(xa.periodo));
  await vai(pg, 'xia'); await pg.waitForTimeout(200);
  confere('painel da X-IA mostra o pH da água', (await pg.textContent('#main')).includes('pH da água fora da faixa em 5 de 5'));
  await pg.click('.xit:has-text("pH da água") [data-act="agGo"]'); await pg.waitForTimeout(150);
  confere('“Ver” da X-IA abre a água', (await pg.textContent('h1')) === 'Monitoramento' && !!(await pg.$('.agk')));

  // Relatórios
  await vai(pg, 'rel'); await pg.waitForTimeout(150); await pg.click('[data-rls="agua"]'); await pg.waitForTimeout(150);
  const rl = await pg.textContent('#main');
  confere('Relatórios → Água de irrigação: 9 meses e as casas', (await pg.$eval('#main .card tbody', b => b.rows.length)) === 9 && rl.includes('setembro de 2026') && rl.includes('janeiro de 2026') && rl.includes('CBR12'));
  await foto(pg, 'ag_rel', { fullPage: true });

  // Configurações: faixa editável
  await vai(pg, 'cfg'); await pg.waitForTimeout(150);
  confere('Configurações: cartão de faixas da água', !!(await pg.$('#agcPh1')) && (await pg.inputValue('#agcLim')).startsWith('CBR01, CBR02'));
  await pg.fill('#agcPh1', '9,8'); await pg.click('[data-act="agCfgSalvar"]'); await pg.waitForTimeout(200);
  const it2 = await pg.evaluate(() => window.__im.xiaAguaItens().map(x => x.t).join(' | '));
  confere('faixa nova vale na hora (pH até 9,8: 2 casas fora)', it2.includes('fora da faixa em 2 de 5'), it2);
  await pg.fill('#agcPh1', '8.4'); await pg.click('[data-act="agCfgSalvar"]'); await pg.waitForTimeout(150);
  await pg.fill('#agcPh0', '9'); await pg.fill('#agcPh1', '8'); await pg.click('[data-act="agCfgSalvar"]'); await pg.waitForTimeout(120);
  confere('faixa invertida é recusada', (await pg.evaluate(() => window.__im.agCfg().ph.join())) === '6.5,8.4');

  // Jaguaruana
  await pg.evaluate(() => { window.__im.S.un = 'jag'; }); await vai(pg, 'solo'); await pg.waitForTimeout(150);
  await pg.click('[data-moa="agua"]'); await pg.waitForTimeout(150);
  confere('Jaguaruana: ainda sem casas de bomba', (await pg.textContent('#main')).includes('Jaguaruana ainda não tem casas de bomba'));
  await pg.evaluate(() => { window.__im.S.un = 'lim'; });

  // Tema claro
  await pg.evaluate(() => { document.documentElement.setAttribute('data-theme', 'light'); window.__im.S.view = 'solo'; window.__im.S.moA = 'agua'; window.__im.S.agS = 'pain'; });
  await vai(pg, 'solo'); await pg.waitForTimeout(250);
  await foto(pg, 'ag_claro', { fullPage: true });
  await ctx.close();

  // Celular
  const m = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await m.newPage(); p2.on('pageerror', e => erros.push(e.message));
  await p2.goto(APP); await p2.waitForTimeout(700);
  await vai(p2, 'solo'); await p2.waitForTimeout(150); await p2.click('[data-moa="agua"]'); await p2.waitForTimeout(200);
  let lg = await p2.evaluate(() => document.documentElement.scrollWidth);
  confere('celular: painel da água cabe na tela', lg <= 390, lg);
  await foto(p2, 'ag_cel', { fullPage: true });
  await p2.click('[data-act="agNova"]'); await p2.waitForTimeout(150);
  lg = await p2.evaluate(() => document.documentElement.scrollWidth);
  confere('celular: formulário cabe na tela', lg <= 390, lg);
  await foto(p2, 'ag_celform');

  confere('sem erros de script na página', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam.' : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
