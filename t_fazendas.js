// Teste da fazenda como primeiro filtro de todas as abas e do pivô 07 em Jaguaruana, no modo local.
// Uso: node tools/testes/t_fazendas.js   (precisa do Playwright com o Chromium instalado)
const path = require('path');
const { chromium } = require('playwright');

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }

(async () => {
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
  const pg = await ctx.newPage();
  const erros = [];
  pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(700);
  const fz = async u => { await pg.click('[data-pop="un"]'); await pg.waitForTimeout(80); await pg.click('.pmen [data-un="' + u + '"]'); await pg.waitForTimeout(200); };
  const main = async () => (await pg.textContent('#main')) || '';
  const ir = async v => { await pg.click('.rail [data-go="' + v + '"]'); await pg.waitForTimeout(150); };

  // Seletor da fazenda no menu lateral, acima de Mapa
  const ord = await pg.evaluate(() => { const r = document.getElementById('rail'); const k = [...r.children].map(e => e.matches('.brand') ? 'logo' : e.matches('.fzr') ? 'fazenda' : e.getAttribute('data-go') || ''); return k.slice(0, 4).join(','); });
  confere('menu: logo, fazenda e depois X-IA e Mapa', ord === 'logo,fazenda,xia,mapa', ord);
  for (const v of ['mapa', 'pivos', 'unif', 'irr', 'ck', 'asp', 'ct', 'cfg']) {
    await ir(v);
    const t = await pg.evaluate(() => [!!document.querySelector('#main .fzbar'), document.querySelector('.top .crumb').textContent]);
    confere('aba ' + v + ': sem linha de seletor na tela e fazenda acima do título', !t[0] && t[1] === 'Limoeiro do Norte', JSON.stringify(t));
  }
  await ir('irr');
  confere('Irrigação: Lançar · Apontamentos · Relatórios como abas sublinhadas', await pg.evaluate(() => { const u = document.querySelector('.utabs'); return !!u && u.querySelectorAll('[data-irs]').length === 3 && getComputedStyle(u.querySelector('[aria-pressed=true]')).borderBottomColor === 'rgb(245, 165, 36)'; }));
  confere('cartão da fazenda no menu não fica preenchido como aba ativa', await pg.$eval('.rail .fzc', b => getComputedStyle(b).backgroundColor !== 'rgb(245, 165, 36)'));
  confere('abre em Limoeiro', (await pg.getAttribute('[data-pop="un"]', 'aria-label')) === 'Fazenda: Limoeiro do Norte');

  // Pivôs por fazenda
  await ir('pivos');
  confere('Limoeiro: 8 pivôs, sem o 07', !(await main()).includes('Pivô 07') && (await main()).includes('Pivô 10'));
  await fz('jag');
  confere('Jaguaruana: só o pivô 07', (await main()).includes('Pivô 07') && !(await main()).includes('Pivô 01'));
  await ir('asp');
  confere('a fazenda vale ao trocar de aba (Aspersores em Jaguaruana)', (await pg.getAttribute('[data-pop="un"]', 'aria-label')) === 'Fazenda: Jaguaruana' && (await main()).includes('Pivô 07 · mapa de aspersores'));
  const a7 = await pg.evaluate(() => { const a = window.__im.D.aspersores.p07; const it = a.itens; return [it.filter(i => i.t === 'a').length, it.filter(i => i.t === 'b').length, it.filter(i => i.t === 'T').length, Math.round(it.reduce((s, i) => s + (i.q || 0), 0) * 10) / 10, a.meta.comprimento]; });
  confere('pivô 07: 135 aspersores, 28 tampões, 6 torres, 160,5 m³/h, 367,74 m', JSON.stringify(a7) === '[135,28,6,160.5,367.74]', JSON.stringify(a7));
  confere('pivô 07: 6 vãos e balanço', (await main()).includes('Vão 6') && (await main()).includes('Balanço'));
  await ir('mapa');
  confere('Mapa de Jaguaruana no satélite (sem imagem fixa), com o pivô 07 e o painel', !!(await pg.$('#gmbox')) && (await main()).includes('Nenhum pivô de Jaguaruana posicionado no satélite') && (await main()).includes('Fazenda Jaguaruana'));
  await ir('cfg');
  confere('Configurações de Jaguaruana com o cadastro dos projetos', (await main()).includes('Jaguaruana'));
  await fz('lim');
  confere('Configurações de Limoeiro sem o cadastro de Jaguaruana', !(await pg.$('[data-act="jagNovo"]')));
  await fz('all'); await ir('pivos');
  confere('Todas: os 9 pivôs', (await main()).includes('Pivô 07') && (await main()).includes('Pivô 01'));

  // Irrigação de Limoeiro não oferece o pivô 07
  const sis = await pg.evaluate(() => window.__im.sisLanc ? window.__im.sisLanc() : null);
  confere('lançamento de Limoeiro sem o pivô 07', !sis || sis.indexOf('P7') < 0, JSON.stringify(sis));

  // Sino com as duas fazendas
  await fz('lim');
  await pg.click('[data-act="sino"]'); await pg.waitForTimeout(100);
  const sino = await pg.textContent('.npan');
  confere('sino conta os horímetros das duas fazendas', sino.includes('9 horímetros sem atualização'), sino.match(/\d+ horímetros[^.]*/)?.[0]);
  await pg.click('[data-act="sino"]');

  // Novo pivô em Jaguaruana
  await fz('jag'); await ir('pivos');
  await pg.click('[data-act="novoPivo"]'); await pg.waitForTimeout(150);
  confere('novo pivô em Jaguaruana já vem com Jaguaruana (sem mapa)', (await pg.$eval('#pA', s => s.value)) === '3' && (await pg.$eval('#pF', s => s.value)) === 'Jaguaruana');
  await pg.click('[data-close="1"]');

  // Sempre abre em Limoeiro
  await pg.reload(); await pg.waitForTimeout(700); await ir('pivos');
  confere('ao abrir de novo volta para Limoeiro', (await pg.getAttribute('[data-pop="un"]', 'aria-label')) === 'Fazenda: Limoeiro do Norte' && !(await main()).includes('Pivô 07'));

  // Celular: seletor no topo da aba
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(150);
  const bx = await pg.$eval('.fzm [data-pop="unm"]', e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.right), getComputedStyle(document.querySelector('.rail .fzr')).display]; });
  confere('no celular a fazenda fica no topo, ao lado do sininho', bx[0] < 80 && bx[1] <= 390 && bx[2] === 'none', bx.join(' '));
  await pg.click('.fzm [data-pop="unm"]'); await pg.waitForTimeout(100); await pg.click('.pmen [data-un="jag"]'); await pg.waitForTimeout(200);
  confere('no celular troca para Jaguaruana pelo topo', (await pg.getAttribute('.fzm [data-pop="unm"]', 'aria-label')) === 'Fazenda: Jaguaruana');

  confere('sem erros de script na página', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam.' : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
