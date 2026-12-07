// Teste de ponta a ponta da unidade Jaguaruana (lançamento conjugado, divisão proporcional, apontamentos, relatórios e cadastro), no modo local.
// Uso: node tools/testes/t_jaguaruana.js   (precisa do Playwright com o Chromium instalado)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

// abre uma aba pelo menu; no celular, as que não estão na barra ficam em "Mais"
async function vai(pg, v) { const b = pg.locator('.rail > [data-go="' + v + '"]'); if (await b.isVisible()) return b.click(); await pg.click('.rail .mais'); await pg.waitForTimeout(60); return pg.click('.msheet [data-go="' + v + '"]'); }

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
const SAIDA = path.resolve(__dirname, 'saida');
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }
function dia(n) { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const num = t => +String(t).replace(/[^\d,]/g, '').replace(',', '.');

(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const erros = [];
  pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700);
  const main = async () => (await pg.textContent('#main')) || '';

  // Limoeiro continua igual
  await vai(pg, 'irr'); await pg.waitForTimeout(150);
  confere('Irrigação abre em Limoeiro (botão Fazenda)', (await pg.getAttribute('[data-pop="un"]', 'aria-label')) === 'Fazenda: Limoeiro do Norte');
  const unid = async u => { await pg.click('[data-pop="un"]'); await pg.waitForTimeout(80); await pg.click('.pmen [data-un="' + u + '"]'); await pg.waitForTimeout(150); };
  await pg.click('[data-irs="rel"]'); await pg.click('[data-iry="2025"]'); await pg.waitForTimeout(150);
  confere('Limoeiro 2025 continua 6.675.098 m³', (await main()).includes('6.675.098'), (await main()).match(/Total 2025[\s\S]{0,40}/)?.[0]);

  // Jaguaruana: histórico da planilha
  await pg.click('[data-pop="un"]'); await pg.waitForTimeout(80);
  confere('menu de unidade com as 3 opções e Limoeiro marcada', JSON.stringify(await pg.$$eval('.pmen [data-un]', x => x.map(b => [b.getAttribute('data-un'), b.getAttribute('aria-checked')]))) === '[["lim","true"],["jag","false"],["all","false"]]');
  await pg.click('.pmen [data-un="jag"]'); await pg.waitForTimeout(200);
  confere('menu fecha e botão mostra Jaguaruana', !(await pg.$('.pmen')) && (await pg.getAttribute('[data-pop="un"]', 'aria-label')) === 'Fazenda: Jaguaruana');
  await pg.click('[data-iry="2026"]'); await pg.waitForTimeout(150);
  const tdin = await pg.$$eval('.irt tbody tr', trs => trs.map(t => t.textContent));
  confere('Jaguaruana 2026 = 3.535.179 m³ (TDin da planilha)', tdin.some(t => t.startsWith('2026') && t.includes('3.535.179')), tdin.find(t => t.startsWith('2026')));
  confere('Jaguaruana 2023 = 5.200.780 m³', tdin.some(t => t.startsWith('2023') && t.includes('5.200.780')));
  await pg.click('[data-irr="piv"]'); await pg.waitForTimeout(150);
  confere('relatório "Por projeto" com Netafim 1', (await pg.textContent('[data-irr="piv"]')) === 'Por projeto' && (await main()).includes('Netafim 1 · CV2019 S.1') && (await main()).includes('753.347'));
  await pg.click('[data-irr="cb"]'); await pg.waitForTimeout(150);
  confere('por casa de bomba: CBJ01 a CBJ13, sem CBR', (await main()).includes('CBJ02') && (await main()).includes('CBJ13') && !(await main()).includes('CBR03'));

  // Lançamento conjugado
  await pg.click('[data-irs="lan"]'); await pg.waitForTimeout(150);
  await pg.fill('#irjD', dia(0)); await pg.dispatchEvent('#irjD', 'change');
  await pg.selectOption('#irjS', 'JN1'); await pg.waitForTimeout(150);
  confere('projeto mostra os 17 talhões como botões', (await pg.$$('.irjc')).length === 17, (await pg.$$('.irjc')).length);
  const k1 = await pg.getAttribute('.irjr', 'data-irjk');
  await pg.fill(`[data-jl="${k1}|a"]`, '07:00'); await pg.fill(`[data-jl="${k1}|b"]`, '09:00');
  await pg.click(`[data-act="irjTal"][data-id="${k1}|CV-05"]`); await pg.waitForTimeout(80);
  await pg.click(`[data-act="irjTal"][data-id="${k1}|CV-06"]`); await pg.waitForTimeout(120);
  confere('linha: 2 h, vazão do conjunto 231,1 m³/h, previsto 462 m³', (await pg.textContent(`#irjh-${k1}`)) === '2:00 h' && (await pg.textContent('.irjr')).includes('231,1 m³/h') && (await pg.textContent(`#irjp-${k1}`)) === '462 m³', await pg.textContent('.irjr'));
  await pg.fill('#irjHi', '1000'); await pg.fill('#irjHf', '1500'); await pg.waitForTimeout(100);
  const res = await pg.textContent('#irjRes');
  confere('hidrômetro 500 m³: +8,2% do previsto', res.includes('500 m³') && res.includes('+8,2%'), res.slice(0, 260));
  const dist = await pg.$$eval('#irjRes .irt tbody tr', trs => trs.map(t => [...t.children].map(c => c.textContent)));
  confere('divisão pela vazão × horas: CV-05 259 m³ e CV-06 241 m³', dist[0][0] === 'CV-05' && dist[0][5] === '259 m³' && dist[1][5] === '241 m³', JSON.stringify(dist.slice(0, 2)));
  confere('divisão pela área × horas ao lado: 259 m³ e 241 m³ (mesmo m³/ha/h)', dist[0][6] === '259 m³' && dist[1][6] === '241 m³');
  // segunda linha com três talhões
  await pg.click('[data-act="irjAddL"]'); await pg.waitForTimeout(150);
  const ks = await pg.$$eval('.irjr', r => r.map(e => e.getAttribute('data-irjk'))); const k2 = ks[1];
  confere('linha nova começa na hora final da anterior', (await pg.inputValue(`[data-jl="${k2}|a"]`)) === '09:00');
  await pg.fill(`[data-jl="${k2}|b"]`, '11:00');
  for (const t of ['CV-13', 'CV-15', 'CV-16']) { await pg.click(`[data-act="irjTal"][data-id="${k2}|${t}"]`); await pg.waitForTimeout(80); }
  await pg.fill('#irjHf', '2000'); await pg.fill('#irjR', ''); await pg.waitForTimeout(100);
  const prev = 462.24 + (99.9 + 107.055 + 54.99) * 2;
  confere('previsto das duas linhas = ' + Math.round(prev) + ' m³', (await pg.textContent('#irjRes')).includes(Math.round(prev).toLocaleString('pt-BR') + ' m³'));
  await pg.click('[data-act="irjSalvar"]'); await pg.waitForTimeout(150);
  confere('pede quem lançou', !!(await pg.$('#irjR')) && (await pg.evaluate(() => Object.values(window.__im.D.irrigacoes).length)) === 0);
  await pg.fill('#irjR', 'Ana Paula'); await pg.click('[data-act="irjSalvar"]'); await pg.waitForTimeout(300);
  const docs = await pg.evaluate(() => Object.values(window.__im.D.irrigacoes));
  const d0 = docs[0] || {};
  confere('salva um lançamento com as linhas, a vazão e a área do dia', docs.length === 1 && d0.u === 'jag' && d0.s === 'JN1' && d0.li.length === 2 && d0.qs['CV-05'] === 119.52 && d0.has['CV-16'] > 2.69 && d0.c === 1000 && d0.b === 'hid' && d0.resp === 'Ana Paula', JSON.stringify(d0).slice(0, 200));
  confere('formulário volta limpo, mantendo a data', (await pg.inputValue('#irjS')) === '' && (await pg.inputValue('#irjD')) === dia(0));
  // repetir o mesmo projeto no mesmo dia
  await pg.selectOption('#irjS', 'JN1'); await pg.waitForTimeout(150);
  confere('hidrômetro inicial sugere o último final', (await pg.getAttribute('#irjHi', 'placeholder')).includes('2.000'));
  confere('não deixa lançar o mesmo projeto duas vezes no dia', (await pg.textContent('#irjMsg')).includes('já existe lançamento deste projeto neste dia') && await pg.isDisabled('#irjOk'));
  // dia do histórico
  await pg.fill('#irjD', '2026-11-10'); await pg.dispatchEvent('#irjD', 'change'); await pg.waitForTimeout(150);
  confere('dia que já está no histórico da planilha é bloqueado', (await pg.textContent('#irjMsg')).includes('histórico da planilha (até 22/11/2026)'));
  // projeto sem talhões: só hidrômetro; sem leitura num projeto com talhões vira previsto
  await pg.fill('#irjD', dia(0)); await pg.dispatchEvent('#irjD', 'change'); await pg.selectOption('#irjS', 'JVI'); await pg.waitForTimeout(150);
  confere('projeto sem talhões pede só o hidrômetro', (await main()).includes('ainda não tem talhões') && (await pg.textContent('#irjMsg')).includes('hidrômetro inicial e final'));
  await pg.fill('#irjHi', '10'); await pg.fill('#irjHf', '130'); await pg.waitForTimeout(100);
  await pg.click('[data-act="irjSalvar"]'); await pg.waitForTimeout(300);
  await pg.selectOption('#irjS', 'JG1'); await pg.waitForTimeout(150);
  const k3 = await pg.getAttribute('.irjr', 'data-irjk');
  await pg.fill(`[data-jl="${k3}|a"]`, '12:00'); await pg.fill(`[data-jl="${k3}|b"]`, '14:00');
  for (const t of ['GR-02', 'GR-03', 'GR-04']) { await pg.click(`[data-act="irjTal"][data-id="${k3}|${t}"]`); await pg.waitForTimeout(80); }
  confere('sem leitura: avisa que o consumo vai pelo previsto', (await pg.textContent('#irjRes')).includes('sem leitura do hidrômetro: consumo pelo previsto'));
  await pg.click('[data-act="irjSalvar"]'); await pg.waitForTimeout(300);
  confere('3 lançamentos salvos', (await pg.evaluate(() => Object.values(window.__im.D.irrigacoes).length)) === 3);
  await pg.screenshot({ path: path.join(SAIDA, 'jag-lancar.png'), fullPage: true });

  // Apontamentos
  await pg.click('[data-irs="apo"]'); await pg.waitForTimeout(200);
  let t = await main();
  confere('apontamentos de Jaguaruana: programação, consumo e previsto', t.includes('07:00–09:00 CV-05, CV-06') && t.includes('1.000 m³') && t.includes('Gramado 1 · GR2020') && t.includes('previsto · sem leitura'), t.slice(0, 300));
  const idN1 = d0 && (await pg.evaluate(() => Object.keys(window.__im.D.irrigacoes).find(k => window.__im.D.irrigacoes[k].s === 'JN1')));
  await pg.click(`[data-act="irjVer"][data-id="${idN1}"]`); await pg.waitForTimeout(150);
  const det = await pg.$$eval('.irjdet tbody tr', trs => trs.map(r => [...r.children].map(c => c.textContent)));
  const sum = det.filter(r => /^CV/.test(r[0])).reduce((a, r) => a + num(r[5]), 0);
  confere('talhões do lançamento somam o hidrômetro (1.000 m³)', det.filter(r => /^CV/.test(r[0])).length === 5 && Math.abs(sum - 1000) <= 3, sum);
  await pg.screenshot({ path: path.join(SAIDA, 'jag-apontamentos.png'), fullPage: true });
  // Excel
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-act="irXlsApo"]')]);
  const xp = path.join(SAIDA, 'jag.xlsx'); await dl.saveAs(xp); const xb = fs.readFileSync(xp).toString('utf8');
  confere('Excel com as abas Jaguaruana e Jaguaruana talhões', xb.includes('name="Jaguaruana"') && xb.includes('name="Jaguaruana talhões"'));
  // editar
  await pg.click(`[data-act="irEdit"][data-id="${idN1}"]`); await pg.waitForTimeout(200);
  confere('Editar abre o lançamento no formulário', (await pg.inputValue('#irjS')) === 'JN1' && (await pg.inputValue('#irjHf')) === '2000' && (await main()).includes('Editar lançamento'));
  await pg.fill('#irjHf', '1900'); await pg.click('[data-act="irjSalvar"]'); await pg.waitForTimeout(300);
  confere('edição salva no mesmo lançamento', (await pg.evaluate(id => window.__im.D.irrigacoes[id].c, idN1)) === 900 && (await pg.evaluate(() => Object.values(window.__im.D.irrigacoes).length)) === 3);

  // Relatórios
  await pg.click('[data-irs="rel"]'); await pg.click('[data-irr="tal"]'); await pg.waitForTimeout(150);
  t = await main();
  confere('Por talhão: CV-05 com volume e m³/ha/dia, cultura Acerola', t.includes('CV-05') && t.includes('Acerola') && t.includes('m³/ha/dia'));
  await pg.click('[data-irr="lam"]'); await pg.waitForTimeout(150);
  confere('Hidrômetro × previsto por projeto', (await pg.textContent('[data-irr="lam"]')) === 'Hidrômetro × previsto' && (await main()).includes('Netafim 1 · CV2019 S.1'));
  await unid('all'); await pg.click('[data-irr="mes"]'); await pg.waitForTimeout(150);
  confere('Todas: 2025 soma Limoeiro e Jaguaruana', (await main()).includes(Number(6675098 + 4989426).toLocaleString('pt-BR')) || (await pg.$$eval('.irt tbody tr', trs => trs.map(t => t.textContent))).some(t => t.startsWith('2025') && t.includes('11.664.524')));
  await pg.click('[data-irs="apo"]'); await pg.waitForTimeout(150);
  confere('Todas: apontamentos de Limoeiro e de Jaguaruana', (await main()).includes('Limoeiro') && (await main()).includes('Jaguaruana'));

  // Cadastro
  await vai(pg, 'cfg'); await pg.waitForTimeout(150);
  t = await pg.textContent('#cardJag');
  confere('Configurações: cadastro com 19 projetos', t.includes('19 projetos') && t.includes('Netafim 2 · CV2019 S.2'));
  await pg.selectOption('#jagDiv', 'area'); await pg.waitForTimeout(200);
  confere('divisão pela área fica salva', (await pg.evaluate(() => window.__im.D.cfg.jaguaruana && window.__im.D.cfg.jaguaruana.div)) === 'area');
  await pg.click('[data-act="jagEdit"][data-id="JN1"]'); await pg.waitForTimeout(150);
  const rCV05 = await pg.$$eval('#jgTb tr', trs => trs.findIndex(r => r.querySelector('[data-jt="t"]').value === 'CV-05'));
  await pg.fill(`#jgTb tr:nth-child(${rCV05 + 1}) [data-jt="ha"]`, '6');
  await pg.click('#jgAdd'); await pg.waitForTimeout(80);
  await pg.fill('#jgTb tr:last-child [data-jt="t"]', 'cv 40'); await pg.fill('#jgTb tr:last-child [data-jt="ha"]', '2,5'); await pg.fill('#jgTb tr:last-child [data-jt="qha"]', '20,4');
  await pg.click('#jgOk'); await pg.waitForTimeout(250);
  const n1 = await pg.evaluate(() => window.__im.D.cfg.jaguaruana.proj.find(p => p.k === 'JN1'));
  const cv40 = n1.tal.find(x => x.t === 'CV-40');
  confere('editar talhão e incluir CV-40 (vazão = área × m³/ha/h)', n1.tal.find(x => x.t === 'CV-05').ha === 6 && cv40 && cv40.q === 51, JSON.stringify(cv40));
  const salvo = await pg.evaluate(id => window.__im.D.irrigacoes[id].qs['CV-05'], idN1);
  confere('lançamento antigo guarda a vazão do dia', salvo === 119.52);

  confere('sem erros de script na página', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
