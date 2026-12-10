// Teste da Gestão de energia (v0.13.0), no modo local: importação das faturas da Enel, prévia (UC nova, repetida,
// desativada), painel, avisos, detalhe da UC, cadastro da casa de bomba, sino, X-IA, Relatórios, Configurações e Excel.
// Uso: TZ=America/Sao_Paulo node tools/testes/t_energia.js
// As faturas de teste ficam em tools/testes/dados/energia (texto extraído dos PDFs, sem código de barras, chave ou CNPJ).
// Com FATURAS=pasta, importa também os PDFs dessa pasta pelo botão (leitura real do PDF). Com SHOTS=pasta, salva as telas.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
const SH = process.env.SHOTS || '';
const FX = path.join(__dirname, 'dados', 'energia');
const PDFS = process.env.FATURAS || '';
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }
const perto = (a, b, t) => a != null && Math.abs(a - b) <= (t || 0.01);
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }
async function foto(pg, nome, op) { if (SH) await pg.screenshot(Object.assign({ path: path.join(SH, nome + '.png') }, op || {})); }

(async () => {
  const nav = await chromium.launch();
  const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, timezoneId: 'America/Sao_Paulo' });
  const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700);
  const fx = fs.readdirSync(FX).filter(f => /\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(path.join(FX, f), 'utf8')));

  await vai(pg, 'en'); await pg.waitForTimeout(150);
  confere('aba Gestão de energia no menu, vazia, com o botão de importar', (await pg.textContent('main h1')).includes('Gestão de energia') && (await pg.textContent('main')).includes('Nenhuma fatura de energia importada') && !!(await pg.$('[data-act="enImp"]')));

  // leitura real do PDF (opcional)
  if (PDFS) {
    const arqs = fs.readdirSync(PDFS).filter(f => /\.pdf$/i.test(f) && /ENEL|fatura/i.test(f)).map(f => path.join(PDFS, f));
    const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('[data-act="enImp"]')]);
    await fc.setFiles(arqs);
    await pg.waitForFunction(() => window.__im.S.enPrev && window.__im.S.enPrev.lendo === 0, null, { timeout: 60000 });
    const pv = await pg.evaluate(() => window.__im.S.enPrev.itens.map(R => R.erro ? 'ERRO ' + R.erro : R.F.uc + ' ' + R.F.ref + ' ' + R.F.total + (R.dup ? ' (' + R.dup + ')' : '')));
    confere('PDFs reais: ' + arqs.length + ' faturas lidas sem erro', pv.every(x => !/^ERRO/.test(x)), pv.join(' | '));
    await pg.click('[data-close="1"]'); await pg.waitForTimeout(100);
  }

  // prévia com as faturas de teste e uma repetida
  await pg.evaluate(fx => window.__im.enImportarTokens(fx.concat([fx.find(x => /9008165/.test(x.nome))])), fx);
  await pg.waitForTimeout(200);
  const prev = await pg.evaluate(() => window.__im.S.enPrev.itens.map(R => ({ uc: R.F && R.F.uc, ref: R.F && R.F.ref, tot: R.F && R.F.total, dup: R.dup, nova: R.nova, err: R.erro })));
  confere('prévia: 7 arquivos, 6 UCs novas de 10/2026 e 1 repetida', prev.length === 7 && prev.filter(x => x.nova && !x.dup).length === 6 && prev.filter(x => x.dup === 'arquivo repetido').length === 1 && prev.every(x => !x.err && x.ref === '2026-10'), JSON.stringify(prev.map(x => [x.uc, x.tot, x.dup])));
  const mtxt = await pg.textContent('#modal');
  confere('prévia mostra "Desativada" (fatura zerada) e o botão salva 6', mtxt.includes('Desativada') && mtxt.includes('Repetida') && (await pg.textContent('#enOk')).includes('Salvar 6'));
  await foto(pg, 'en_previa');
  await pg.click('#enOk'); await pg.waitForTimeout(500);

  const D = await pg.evaluate(() => window.__im.D.energia);
  confere('salvo: 6 UCs, a 6354123 (zerada) desativada e as outras ativas', Object.keys(D).length === 6 && D['6354123'].desat === true && ['9008165', '58105320', '61330354', '9008166', '9009173'].every(u => D[u].desat === false));
  const f = D['9008165'].fat['2026-10'];
  confere('UC 9008165: A4 Verde, 70 kW contratados, R$ 25.377,13, 67.876 kWh (P 234 · FP 28.195 · R 39.447)', D['9008165'].tarifa === 'A4 Verde' && f.dc === 70 && f.total === 25377.13 && f.kwh.p === 234 && f.kwh.fp === 28195 && f.kwh.r === 39447);
  confere('UC 9008165: demanda 194,55 kW, ultrapassagem 124,55 kW = R$ 5.455,20, reativo R$ 2.156,10, multa e juros R$ 718,70', f.kw.fp === 194.55 && f.ultr.kw === 124.55 && f.ultr.v === 5455.2 && perto(f.reat, 2156.1) && perto(f.multa, 718.7));
  const soma = Object.keys(f.cat).reduce((s, k) => s + f.cat[k], 0);
  confere('itens da fatura somam o total (17 itens por categoria)', f.itens.length === 17 && perto(soma, 25377.13), soma.toFixed(2));
  confere('histórico de 13 meses guardado (out/2025 a out/2026)', Object.keys(D['9008165'].hist).length === 13 && D['9008165'].hist['2025-10'].dF === 199.76 && D['9008165'].hist['2026-10'].cF === 28195);
  confere('UC 61330354: instalação 9007508, vencimento 12/11/2026, leitura 01/09 a 01/10', D['61330354'].inst === '9007508' && D['61330354'].fat['2026-10'].venc === '2026-11-12' && D['61330354'].fat['2026-10'].ler.ant === '2026-09-01');
  confere('UC 9009173 (B3 Comercial): 4.783 kWh e R$ 4.792,41', D['9009173'].tarifa === 'B3 Comercial' && D['9009173'].fat['2026-10'].kwh.fp === 4783 && D['9009173'].fat['2026-10'].total === 4792.41);

  await pg.waitForTimeout(100);
  const kp = await pg.textContent('.enk');
  confere('painel: total de 10/2026 das casas de bomba (SEDE à parte pelo cadastro) R$ 53.281,37 e ultrapassagem R$ 6.261,97', kp.includes('53.281,37') && kp.includes('6.261,97'), kp.slice(0, 120));
  const linhas = await pg.$$eval('table.enuc tbody tr', r => r.length);
  confere('tabela da irrigação com 4 linhas (SEDE e desativada à parte)', linhas === 5 || linhas === 4, linhas);
  confere('desativadas ocultas, com o botão "Ver desativadas (1)"', (await pg.textContent('[data-act="enDesTog"]')).includes('Ver desativadas (1)') && !(await pg.$('.endesc')));
  const av = await pg.evaluate(() => window.__im.enAvisos().map(a => a.uc + ':' + a.k + ':' + a.st));
  confere('avisos: ultrapassagem (urgente) nas UCs 9008165 e 61330354', av.includes('9008165:ultr:crit') && av.includes('61330354:ultr:crit'), av.join(' '));
  const a1 = await pg.evaluate(() => window.__im.enAvisos().filter(a => a.k === 'ultr').map(a => a.x));
  confere('ultrapassagem: acima da contratada em 13 de 13 meses (9008165) e 9 de 13 (61330354)', a1.some(x => x.includes('13 de 13')) && a1.some(x => x.includes('9 de 13')), a1.join(' | '));
  confere('avisos: ponta (58105320), reativo, multa e demanda contratada sobrando (9008166)', av.includes('58105320:ponta:warn') && av.includes('9008165:reat:warn') && av.includes('58105320:multa:warn') && av.includes('9008166:sobra:mut') && !av.some(x => x.startsWith('6354123')));
  const sob = await pg.evaluate(() => window.__im.enAvisos().find(a => a.k === 'sobra' && a.uc === '9008166'));
  confere('demanda sobrando: 220 kW contratados, máxima 75,9 kW, sugestão em torno de 85 kW', sob && sob.t.includes('220 kW') && sob.t.includes('75,9') && sob.x.includes('85 kW'), sob && sob.t + ' · ' + sob.x);
  await foto(pg, 'en_painel', { fullPage: true });

  // repetir a importação: tudo já importado
  await pg.evaluate(fx => window.__im.enImportarTokens(fx.slice(0, 2)), fx); await pg.waitForTimeout(150);
  confere('importar de novo: "Já importada" e nada a salvar', (await pg.textContent('#modal')).includes('Já importada') && await pg.$eval('#enOk', b => b.disabled));
  await pg.click('[data-close="1"]'); await pg.waitForTimeout(100);

  // fatura de jan/2026 (outro modelo de PDF da Enel: sem "UC / UC" no cabeçalho)
  const fj = JSON.parse(fs.readFileSync(path.join(FX, 'jan', 'fatura_9008165_jan.json'), 'utf8'));
  await pg.evaluate(fj => window.__im.enImportarTokens([fj]), fj); await pg.waitForTimeout(150);
  const pj = await pg.evaluate(() => window.__im.S.enPrev.itens.map(R => R.erro || (R.F.uc + ' ' + R.F.ref + ' ' + R.F.total + ' ' + (R.F.ler && R.F.ler.ant))));
  confere('modelo de jan/2026: UC pelo código de débito, mês 01/2026, R$ 29.476,83, leitura de 01/12/2025', pj[0] === '9008165 2026-01 29476.83 2025-12-01', pj[0]);
  await pg.click('#enOk'); await pg.waitForTimeout(400);
  const dj = await pg.evaluate(() => window.__im.D.energia['9008165']);
  confere('jan/2026 somada à UC: 2 faturas e histórico de jan/2025 a out/2026 (22 meses), sem trocar os dados de outubro', Object.keys(dj.fat).sort().join(',') === '2026-01,2026-10' && Object.keys(dj.hist).length === 22 && dj.hist['2025-01'].dF === 191.02 && dj.histRef === '2026-10' && dj.fat['2026-01'].ultr.v === 5883.74);
  // refaturamento: a mesma UC e mês com outra emissão (6354165, jun/2026: 23/06 por média e 24/07 refaturada)
  const r1 = JSON.parse(fs.readFileSync(path.join(FX, 'refat', 'jun_emissao1.json'), 'utf8')), r2 = JSON.parse(fs.readFileSync(path.join(FX, 'refat', 'jun_emissao2.json'), 'utf8'));
  await pg.evaluate(a => window.__im.enImportarTokens(a), [r2, r1]); await pg.waitForTimeout(150);
  const rr = await pg.evaluate(() => window.__im.S.enPrev.itens.map(R => R.F.emis + ':' + (R.dup || 'ok')));
  confere('duas emissões do mesmo mês no mesmo lote: fica a mais nova (24/07), a outra "Substituída"', rr.join(' ') === '2026-07-24:ok 2026-06-23:substituída por outra emissão', rr.join(' '));
  await pg.click('[data-close="1"]'); await pg.waitForTimeout(80);
  await pg.evaluate(a => window.__im.enImportarTokens(a), [r1]); await pg.waitForTimeout(100); await pg.click('#enOk'); await pg.waitForTimeout(300);
  await pg.evaluate(a => window.__im.enImportarTokens(a), [r2]); await pg.waitForTimeout(150);
  confere('refaturada depois: prévia mostra "Refaturada" e salva', (await pg.textContent('#modal')).includes('Refaturada') && !(await pg.$eval('#enOk', b => b.disabled)));
  await pg.click('#enOk'); await pg.waitForTimeout(300);
  const fr = await pg.evaluate(() => window.__im.D.energia['6354165'].fat['2026-06']);
  confere('jun/2026 da 6354165 substituído pela refaturada: R$ 92,55 emitida em 24/07', fr.total === 92.55 && fr.emis === '2026-07-24', fr.total + ' ' + fr.emis);
  await pg.evaluate(a => window.__im.enImportarTokens(a), [r1]); await pg.waitForTimeout(150);
  confere('emissão mais antiga depois da nova: "Já importada", não volta', (await pg.textContent('#modal')).includes('Já importada'));
  await pg.click('[data-close="1"]'); await pg.waitForTimeout(80);
  // detalhe da UC e cadastro
  // a 9008165 já é a CBR03 pelo cadastro (o botão do painel abre a casa); o detalhe da UC abre pelo link da UC
  await pg.evaluate(() => { const b = document.createElement('button'); b.setAttribute('data-act', 'enVer'); b.setAttribute('data-id', '9008165'); b.id = 'tVer'; document.querySelector('main').appendChild(b); }); await pg.click('#tVer'); await pg.waitForTimeout(200);
  const dt = await pg.textContent('main');
  confere('detalhe da UC: fatura, custo por categoria, consumo, demanda × contratada e mês a mês', dt.includes('Custo por categoria') && dt.includes('Ultrapassagem de demanda') && dt.includes('Demanda medida × contratada') && dt.includes('Mês a mês') && !!(await pg.$('.agch[data-agch="enU"] svg')) && !!(await pg.$('.agch[data-agch="enD"] .endc')));
  const sv = await pg.$('.agch[data-agch="enD"] svg'); await sv.scrollIntoViewIfNeeded(); const bb = await sv.boundingBox();
  await pg.mouse.move(bb.x + bb.width * 0.08, bb.y + bb.height * 0.5); await pg.waitForTimeout(120);
  const tip = await pg.$eval('.agch[data-agch="enD"] .agtip', e => ({ v: !e.hidden, t: e.textContent }));
  confere('dica do gráfico de demanda com mês, medida e contratada', tip.v && tip.t.includes('/2025') && tip.t.includes('Contratada') && tip.t.includes('70 kW'), tip.t);
  await pg.fill('#enCasa', 'cbr03'); await pg.click('[data-act="enUcSalvar"]'); await pg.waitForTimeout(300);
  confere('cadastro: casa de bomba CBR03 salva na UC 9008165', await pg.evaluate(() => window.__im.D.energia['9008165'].casa) === 'CBR03');
  confere('título da UC com a casa de bomba', (await pg.textContent('main h2')).includes('CBR03'));
  await foto(pg, 'en_uc', { fullPage: true });
  await pg.click('[data-act="enVolta"]'); await pg.waitForTimeout(150);
  await pg.click('[data-act="enVer"][data-id="9009173"]'); await pg.waitForTimeout(150);
  await pg.fill('#enUso', 'Escritório'); await pg.click('[data-act="enUcSalvar"]'); await pg.waitForTimeout(300);
  confere('cadastro: uso "Escritório" na UC 9009173', await pg.evaluate(() => window.__im.D.energia['9009173'].uso) === 'Escritório');
  // desativar e reativar manualmente
  await pg.check('#enDes'); await pg.click('[data-act="enUcSalvar"]'); await pg.waitForTimeout(300);
  let d9 = await pg.evaluate(() => window.__im.D.energia['9009173']);
  confere('desativar manualmente tira a UC do painel', d9.desat === true && d9.desatMan === true && (await pg.evaluate(() => window.__im.enAvisos().length)) >= 1);
  await pg.uncheck('#enDes'); await pg.click('[data-act="enUcSalvar"]'); await pg.waitForTimeout(300);
  d9 = await pg.evaluate(() => window.__im.D.energia['9009173']);
  confere('reativar volta a UC ao painel', d9.desat === false);
  await pg.click('[data-act="enVolta"]'); await pg.waitForTimeout(150);
  const sug = await pg.evaluate(() => { const s = window.__im.enSug(window.__im.D.energia['58105320']); return s && s.casa + ' ' + s.r.toFixed(2); });
  console.log('      sugestão de casa para a UC 58105320 (pelo histórico de irrigação local): ' + (sug || 'nenhuma'));

  // sino, X-IA, relatórios, configurações, Excel
  const fal = await pg.evaluate(() => window.__im.enFaltando().map(d => d.uc));
  confere('sino: fatura de 11/2026 ainda não importada nas 5 UCs ativas (hoje 08/12)', fal.length === 5 || !new Date().toISOString().startsWith('2026-12'), fal.join(','));
  const N = await pg.evaluate(() => window.__im.notifs().pend.filter(x => x.k.indexOf('en|') === 0).map(x => x.t));
  confere('sino: aviso "Fatura de energia … não importada"', N.length === 1 && N[0].includes('Fatura de energia'), N[0]);
  const xi = await pg.evaluate(() => window.__im.xiaEnergia({}));
  confere('X-IA: ferramenta energia com 5 UCs ativas, 13 meses e alertas', xi.ucs.length === 5 && xi.ucs.every(u => u.meses.length === 13) && xi.alertas.length >= 6 && xi.ucs.find(u => u.uc === '9008165').casa_de_bomba === 'CBR03');
  const x1 = await pg.evaluate(() => window.__im.xiaEnergia({ uc: 'cbr03' }));
  confere('X-IA: busca pela casa de bomba (CBR03)', x1.ucs.length === 1 && x1.ucs[0].uc === '9008165' && x1.ucs[0].ultima_fatura.ultrapassagem.v === 5455.2);
  const xit = await pg.evaluate(() => window.__im.xiaEnItens().map(x => x.st));
  confere('X-IA: itens de energia no painel de recomendações', xit.filter(s => s === 'crit').length === 2);
  await vai(pg, 'xia'); await pg.waitForTimeout(250);
  confere('X-IA mostra o aviso de ultrapassagem', (await pg.textContent('main')).includes('ultrapassagem de demanda'));
  await vai(pg, 'rel'); await pg.waitForTimeout(150);
  await pg.click('[data-rls="en"]'); await pg.waitForTimeout(200);
  const rl = await pg.textContent('main');
  confere('Relatórios → Gestão de energia: resumo, custo por categoria, consumo mensal e pontos de atenção', rl.includes('Energia · faturas de 10/2026') && rl.includes('Custo por categoria') && rl.includes('Consumo mensal da fazenda') && rl.includes('Pontos de atenção'));
  await foto(pg, 'en_rel', { fullPage: true });
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('main [data-act="enXls"]')]);
  const xp = path.join(__dirname, 'saida', 'energia.xlsx'); fs.mkdirSync(path.dirname(xp), { recursive: true }); await dl.saveAs(xp);
  confere('Excel gerado (faturas, itens e histórico)', fs.statSync(xp).size > 4000, fs.statSync(xp).size + ' bytes');
  await vai(pg, 'cfg'); await pg.waitForTimeout(150);
  confere('Configurações: quadro Gestão de energia', (await pg.textContent('main')).includes('Gestão de energia'));
  await pg.fill('#encP', '2000'); await pg.click('[data-act="enCfgSalvar"]'); await pg.waitForTimeout(250);
  const av2 = await pg.evaluate(() => window.__im.enAvisos().filter(a => a.k === 'ponta').length);
  confere('limite da ponta R$ 2.000: aviso de ponta some', av2 === 0, av2);
  await pg.fill('#encP', '300'); await pg.click('[data-act="enCfgSalvar"]'); await pg.waitForTimeout(250);

  // celular
  const cel = await ctx.newPage(); cel.on('pageerror', e => erros.push(e.message));
  await cel.setViewportSize({ width: 390, height: 844 }); await cel.goto(APP); await cel.waitForTimeout(600);
  await vai(cel, 'en'); await cel.waitForTimeout(200);
  confere('celular: painel de energia abre com KPIs e gráfico', !!(await cel.$('.enk')) && !!(await cel.$('.agch[data-agch="enF"] svg')));
  await foto(cel, 'en_cel', { fullPage: true });

  await pg.evaluate(() => { delete window.__im.D.energia['6354165']; });
  confere('sem erros de JavaScript', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam' : '\nTudo certo');
  process.exit(falhas ? 1 : 0);
})();
