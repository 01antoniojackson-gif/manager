// Teste da pressão dos pivôs (v0.12.0), no modo local: importação dos relatórios "Irrigação diária" do FieldNet (PDF),
// leitura da tabela e do gráfico de pressão, prévia, situação × carta Senninger, gráfico, sino, X-IA, Relatórios, Configurações e Excel.
// Uso: TZ=America/Sao_Paulo node tools/testes/t_pressao.js   (os PDFs de teste ficam em tools/testes/dados)
// Com PDFS=pasta, importa todos os PDFs dessa pasta (ex.: os 9 relatórios de 08/12/2026). Com SHOTS=pasta, salva as telas.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
const SH = process.env.SHOTS || '';
const PASTA = process.env.PDFS || path.join(__dirname, 'dados');
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }
const perto = (a, b, t) => a != null && Math.abs(a - b) <= (t || 0.05);
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }
async function foto(pg, nome, op) { if (SH) await pg.screenshot(Object.assign({ path: path.join(SH, nome + '.png') }, op || {})); }

(async () => {
  const nav = await chromium.launch();
  const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, timezoneId: 'America/Sao_Paulo' });
  const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700);
  const arqs = fs.readdirSync(PASTA).filter(f => /\.pdf$/i.test(f)).map(f => path.join(PASTA, f));
  const tem01 = arqs.some(f => /Piv\w*[ _]+0?1\b|Piv__01/.test(f)), tem09 = arqs.some(f => /Piv\w*[ _]+09|Piv__09/.test(f));

  await vai(pg, 'pivos'); await pg.waitForTimeout(150);
  confere('aba Pivôs: quadro Pressão de funcionamento com o botão de importar', (await pg.textContent('#cardPres')).includes('Nenhum relatório importado') && !!(await pg.$('[data-act="prImp"]')));
  const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-act="prImp"]')]);
  await fc.setFiles(arqs);
  await pg.waitForFunction(() => window.__im.S.prPrev && window.__im.S.prPrev.lendo === 0, null, { timeout: 60000 });
  await pg.waitForTimeout(200);
  const prev = await pg.evaluate(() => window.__im.S.prPrev.itens.map(R => ({ arq: R.arq, pid: R.pid, esc: R.esc, pm: R.C && R.C.resumo.pm, sem: R.C && R.C.resumo.sem, de: R.T && R.T.de, ok: R.C && R.C.tempoOk, err: R.erro })));
  confere('prévia lê ' + arqs.length + ' PDF(s) sem erro, com pivô e período', prev.length === arqs.length && prev.every(x => !x.err && x.pid && x.de === '2026-11-08'), JSON.stringify(prev.map(x => [x.pid, x.esc, x.pm])));
  await foto(pg, 'pr_previa');
  if (tem01) { const a = prev.find(x => x.pid === 'p01'); confere('Pivô 01: escala 0 a 3,0 bar e pressão ≈ 2,44 bar', a && a.esc === 3 && perto(a.pm, 2.44), a && a.esc + ' · ' + a.pm); }
  if (tem09) { const b = prev.find(x => x.pid === 'p09'); confere('Pivô 09: sem leitura de pressão', b && b.sem === true); }
  // troca a escala na prévia e volta
  if (tem01) {
    const i = prev.findIndex(x => x.pid === 'p01');
    await pg.selectOption('[data-pre="' + i + '"]', '6'); await pg.waitForTimeout(100);
    const pm6 = await pg.evaluate(i => window.__im.S.prPrev.itens[i].C.resumo.pm, i);
    confere('mudar a escala na prévia recalcula (0 a 6 bar → dobro)', perto(pm6, 4.88, 0.1), pm6);
    await pg.selectOption('[data-pre="' + i + '"]', '3'); await pg.waitForTimeout(100);
  }
  await pg.click('#prOk'); await pg.waitForTimeout(400);
  const t1 = await pg.textContent('#cardPres');
  confere('salvo: quadro com pressão, horas, área irrigada e vazão', (await pg.textContent('#cardPres thead')).includes('Área irrigada') && (await pg.textContent('#cardPres thead')).includes('Vazão') && arqs.every(() => true) && (tem01 ? t1.includes('2,4') : true) && t1.includes('projeto'));
  if (tem01) {
    const r = await pg.evaluate(() => window.__im.prSit('p01'));
    confere('Pivô 01: últimos 7 dias de uso ≈ 2,45 bar × projeto 2,20 → acima (+11%)', perto(r.atual, 2.45) && r.pj === 2.2 && r.st === 'warn' && perto(r.dif, 11, 1.5), JSON.stringify([r.atual, r.pj, r.dif, r.st]));
    confere('Pivô 01: 217,6 h, 328,8 ha e 57,2 L/s nos últimos 30 dias; 5 dias parados', perto(r.h, 217.6, 0.2) && perto(r.a, 328.77, 0.05) && perto(r.q, 57.2, 0.01) && r.parados === 5, [r.h, r.a, r.q, r.parados].join(' · '));
    const d = await pg.evaluate(() => window.__im.D.pressao.p01.dias['2026-11-08']);
    confere('tabela: 08/11 com 9,5 h, 12,91 ha e pressão ≈ 2,31 (sem volume e profundidade)', d.h === 9.5 && d.a === 12.91 && perto(d.pm, 2.31) && d.v === undefined && d.prof === undefined, JSON.stringify(d));
    await pg.click('[data-act="prVer"][data-id="p01"]'); await pg.waitForTimeout(250);
    confere('detalhe do pivô: cartões, funcionamento (horas, área, vazão), gráfico e tabela diária com vazão', !!(await pg.$('#cardPresP .agch[data-agch="pr"] svg')) && (await pg.$$eval('#cardPresP tbody tr', r => r.length)) === 31 && (await pg.textContent('#cardPresP .prfun')).includes('57,2 L/s') && (await pg.textContent('#cardPresP thead')).includes('Vazão média'));
    const sv = await pg.$('#cardPresP .agch svg'); await sv.scrollIntoViewIfNeeded(); const bb = await sv.boundingBox();
    await pg.mouse.move(bb.x + bb.width * 0.06, bb.y + bb.height * 0.5); await pg.waitForTimeout(120);
    const tip = await pg.$eval('#cardPresP .agtip', e => ({ v: !e.hidden, t: e.textContent }));
    confere('dica do gráfico com data, mediana e horas', tip.v && tip.t.includes('/11/2026') && tip.t.includes('Mediana') && tip.t.includes('Horas'), tip.t);
    await foto(pg, 'pr_pivo', { fullPage: false });
    const c = await pg.$('#cardPresP'); await c.scrollIntoViewIfNeeded(); await foto(pg, 'pr_pivo2');
    await pg.click('[data-act="prFecha"]'); await pg.waitForTimeout(100);
  }
  await pg.evaluate(() => window.scrollTo(0, 0)); const cp = await pg.$('#cardPres'); await cp.scrollIntoViewIfNeeded();
  await foto(pg, 'pr_quadro', { fullPage: true });

  // sino: relatório desatualizado (simula 35 dias depois)
  let N = await pg.evaluate(() => window.__im.notifs().pend.map(x => x.t).join(' | '));
  confere('sino quieto com relatório recente', !N.includes('FieldNet'), N);
  const N2 = await pg.evaluate(() => { const S = window.__im.S, D = window.__im.D, o = JSON.parse(JSON.stringify(D.pressao)); Object.keys(D.pressao).forEach(k => { const dd = {}; Object.keys(D.pressao[k].dias).forEach(d => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() - 40); dd[t.toISOString().slice(0, 10)] = D.pressao[k].dias[d]; }); D.pressao[k].dias = dd; }); const n = window.__im.notifs().pend.map(x => x.t + ' — ' + x.x).join(' | '); D.pressao = o; window.__im.D.pressao = o; return n; });
  confere('sino avisa relatório desatualizado depois de 30 dias', N2.includes('Relatório de pressão do FieldNet desatualizado'), N2.slice(0, 160));

  // X-IA
  const it = await pg.evaluate(() => window.__im.xiaPresItens().map(x => x.st + ':' + x.t));
  confere('X-IA: avisos de pressão' + (tem09 ? ' e do pivô sem leitura' : ''), (tem01 ? it.some(x => x.includes('Pivô 01: pressão acima da faixa')) : true) && (tem09 ? it.some(x => x.includes('sem leitura de pressão')) : true), it.join(' | '));
  const xp = await pg.evaluate(() => window.__im.xiaPressao({ pivo: 'Pivô 01' }));
  confere('ferramenta pressao da X-IA', tem01 ? (xp.pivos[0].projeto_bar === 2.2 && xp.pivos[0].dias.length === 31 && xp.pivos[0].dias[0].volume === undefined) : true, JSON.stringify(xp.pivos[0]).slice(0, 160));
  await vai(pg, 'xia'); await pg.waitForTimeout(200);
  confere('painel da X-IA mostra a pressão', (await pg.textContent('#main')).includes('pressão'));
  if (tem01) { await pg.click('.xit:has-text("Pivô 01: pressão") [data-act="prGo"]'); await pg.waitForTimeout(200); confere('“Ver” abre o pivô na aba Pivôs', (await pg.textContent('h1')) === 'Pivôs' && !!(await pg.$('#cardPresP'))); }

  // Relatórios + Excel
  await vai(pg, 'rel'); await pg.waitForTimeout(150); await pg.click('[data-rls="pres"]'); await pg.waitForTimeout(150);
  confere('Relatórios → Pressão dos pivôs', (await pg.textContent('#main')).includes('Pressão de funcionamento'));
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 5000 }).catch(() => null), pg.click('[data-act="prXls"]')]);
  let xok = false; if (dl) { const b = fs.readFileSync(await dl.path()); xok = b.slice(0, 2).toString() === 'PK' && b.length > 3000; }
  confere('Excel “Pressão por pivô” e “Diário”', xok, dl && dl.suggestedFilename());

  // Configurações
  await vai(pg, 'cfg'); await pg.waitForTimeout(150);
  await pg.fill('#prcTol', '15'); await pg.click('[data-act="prCfgSalvar"]'); await pg.waitForTimeout(150);
  if (tem01) { const r2 = await pg.evaluate(() => window.__im.prSit('p01')); confere('faixa de ±15%: Pivô 01 fica dentro', r2.st === 'ok', r2.st); }
  await pg.fill('#prcTol', '10'); await pg.click('[data-act="prCfgSalvar"]'); await pg.waitForTimeout(100);

  // reimportar não duplica
  await vai(pg, 'pivos'); await pg.waitForTimeout(120);
  const n0 = await pg.evaluate(() => Object.keys(window.__im.D.pressao.p01 ? window.__im.D.pressao.p01.dias : {}).length);
  const [fc2] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-act="prImp"]')]); await fc2.setFiles(arqs.slice(0, 1));
  await pg.waitForFunction(() => window.__im.S.prPrev && window.__im.S.prPrev.lendo === 0, null, { timeout: 30000 }); await pg.click('#prOk'); await pg.waitForTimeout(300);
  const n1 = await pg.evaluate(() => Object.keys(window.__im.D.pressao.p01 ? window.__im.D.pressao.p01.dias : {}).length);
  confere('reimportar o mesmo período substitui os dias (não duplica)', n0 === n1, n0 + ' → ' + n1);
  // arquivo errado
  const [fc3] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-act="prImp"]')]); await fc3.setFiles({ name: 'outro.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj\n<< >>\nendobj\n') });
  await pg.waitForFunction(() => window.__im.S.prPrev && window.__im.S.prPrev.lendo === 0, null, { timeout: 30000 });
  confere('PDF que não é do FieldNet mostra erro e não salva', (await pg.textContent('.dlg')).includes('Erro') && (await pg.$eval('#prOk', b => b.disabled)));
  await pg.click('.dlg [data-close="1"]');
  await ctx.close();

  // Celular
  const m = await nav.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Sao_Paulo' });
  const p2 = await m.newPage(); p2.on('pageerror', e => erros.push(e.message));
  await p2.goto(APP); await p2.waitForTimeout(700); await vai(p2, 'pivos'); await p2.waitForTimeout(150);
  const lg = await p2.evaluate(() => document.documentElement.scrollWidth);
  confere('celular: aba Pivôs cabe na tela', lg <= 390, lg);

  confere('sem erros de script na página', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam.' : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
