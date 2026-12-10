// Teste do menu novo (v0.9.0), da central de Relatórios e do Resumo do mês, no modo local.
// Uso: node tools/testes/t_relatorios.js   (precisa do Playwright com o Chromium instalado)
const path = require('path');
const { chromium } = require('playwright');

const APP = 'file://' + path.resolve(__dirname, '../../index.html');
let falhas = 0;
function confere(nome, ok, extra) { console.log((ok ? 'OK    ' : 'FALHOU ') + nome + (extra != null ? ' · ' + extra : '')); if (!ok) falhas++; }

(async () => {
  const nav = await chromium.launch();
  const erros = [];

  // Menu no computador: nomes sem quebrar a linha em várias larguras
  for (const w of [1280, 1100, 1000, 800]) {
    const ctx = await nav.newContext({ viewport: { width: w, height: 860 } });
    const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
    await pg.goto(APP); await pg.waitForTimeout(600);
    const corta = await pg.$$eval('.rail>button .lg', x => x.filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height > 24).map(e => e.textContent));
    confere('menu em ' + w + ' px: nenhum nome cortado ou quebrado', corta.length === 0, corta.join(', '));
    if (w === 1280) {
      const nomes = await pg.$$eval('.rail>button:not(.mais) .lg', x => x.map(e => e.textContent));
      confere('menu na ordem pedida', nomes.join(' | ') === 'X-IA · Irrigação inteligente | Mapa | Pivôs | Uniformidade de irrigação | Monitoramento | Gestão de irrigação | Checklist | Aspersores | Cartilha de manutenção | Gestão de energia | Relatórios | Configurações', nomes.join(' | '));
      confere('“Ações” saiu do menu e “Mais” não aparece no computador', !(await pg.$('.rail>button[disabled]')) && !(await pg.locator('.rail .mais').isVisible()));
      await pg.click('.rail [data-go="xia"]'); await pg.waitForTimeout(150);
      confere('X-IA abre o painel de recomendações', (await pg.textContent('h1')).includes('X-IA') && (await pg.textContent('#main')).includes('Painel de recomendações'));
      const ativo = []; for (const v of ['xia', 'unif', 'irr', 'ct', 'rel']) { await pg.click('.rail [data-go="' + v + '"]'); await pg.waitForTimeout(80); ativo.push(await pg.$eval('.rail>button.on .lg', e => e.scrollWidth <= e.clientWidth + 1)); }
      confere('aba ativa no menu também cabe inteira', ativo.every(Boolean), ativo.join(','));

      // Central de Relatórios
      await pg.click('.rail [data-go="rel"]'); await pg.waitForTimeout(200);
      const abas = await pg.$$eval('[data-rls]', x => x.map(b => b.textContent));
      confere('Relatórios com 10 abas', abas.join(',') === 'Resumo do mês,Irrigação,Uniformidade,Umidade do solo,Água de irrigação,Pressão dos pivôs,Gestão de energia,Bocais,Checklist,Horímetros e manutenção', abas.join(','));
      // Resumo de novembro de 2026 (último mês com consumo no histórico)
      let mes = await pg.evaluate(() => document.querySelector('[data-act="rlMes"]').nextElementSibling.textContent);
      for (let i = 0; i < 24 && mes !== 'novembro de 2026'; i++) { await pg.click('[data-act="rlMes"][data-d="-1"]'); await pg.waitForTimeout(60); mes = await pg.evaluate(() => document.querySelector('[data-act="rlMes"]').nextElementSibling.textContent); }
      const cons = await pg.$eval('.k5 .card .bn', e => e.textContent);
      confere('Resumo de novembro de 2026 com o consumo do mês', mes === 'novembro de 2026' && /m³/.test(cons), mes + ' · ' + cons);
      confere('Resumo mostra Atenção hoje e as seções do mês', await pg.evaluate(() => ['Atenção hoje', 'Consumo por sistema', 'Uniformidade no mês', 'Conferências de bocais no mês', 'Inspeções (checklist) no mês', 'Manutenções registradas no mês'].every(t => document.getElementById('main').textContent.includes(t))));
      const sist = await pg.$$eval('.hb .hbr2', x => x.length);
      confere('consumo por sistema com barras', sist > 0, sist + ' sistemas');
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 5000 }).catch(() => null), pg.click('[data-act="rlPdf"]')]);
      let pdfOk = false; if (dl) { const fs = require('fs'); const p = await dl.path(); pdfOk = fs.readFileSync(p).slice(0, 5).toString() === '%PDF-'; }
      confere('PDF do resumo gerado', pdfOk);
      // Irrigação = os mesmos relatórios da Gestão de irrigação
      await pg.click('[data-rls="irr"]'); await pg.waitForTimeout(150);
      const r1 = await pg.$eval('#main .k5', e => e.textContent);
      await pg.click('.rail [data-go="irr"]'); await pg.click('[data-irs="rel"]'); await pg.waitForTimeout(150);
      const r2 = await pg.$eval('#main .k5', e => e.textContent);
      confere('aba Irrigação mostra o mesmo relatório da Gestão de irrigação', r1 === r2 && r1.includes('Total'), r1.slice(0, 60));
      await pg.click('.rail [data-go="rel"]');
      for (const [k, t] of [['unif', 'Uniformidade por pivô'], ['boc', 'Conferência de bocais por pivô'], ['ck', 'Inspeções por pivô'], ['man', 'Horímetros e cartilha de manutenção']]) {
        await pg.click('[data-rls="' + k + '"]'); await pg.waitForTimeout(120);
        const tx = await pg.textContent('#main');
        confere('aba ' + k + ': ' + t, tx.includes(t));
      }
      const linhas = await pg.$$eval('#main table.t tbody tr', x => x.length);
      confere('horímetros e manutenção: uma linha por pivô de Limoeiro do Norte', linhas === 8, linhas);
      await pg.click('#main [data-go="ct"][data-id="p03"]'); await pg.waitForTimeout(150);
      confere('“Abrir” leva à Cartilha do pivô', (await pg.textContent('h1')).includes('Cartilha') && (await pg.$eval('[data-tp="p03"]', b => b.classList.contains('on'))));
      // Fazenda Jaguaruana: relatórios só com o pivô 07
      await pg.click('.rail [data-go="rel"]'); await pg.click('.rail [data-pop="un"]'); await pg.click('.pmen [data-un="jag"]'); await pg.waitForTimeout(150);
      await pg.click('[data-rls="boc"]'); await pg.waitForTimeout(120);
      confere('Jaguaruana: bocais só do pivô 07', (await pg.textContent('#main')).includes('Pivô 07') && !(await pg.textContent('#main table.t')).includes('Pivô 01'));
    }
    await ctx.close();
  }

  // Celular: 5 fixos + Mais
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(e.message));
  await pg.goto(APP); await pg.waitForTimeout(600);
  const barra = await pg.$$eval('.rail>button', x => x.filter(b => getComputedStyle(b).display !== 'none').sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map(b => b.querySelector('.sh').textContent.trim()));
  confere('celular: Gestão, Mapa, Pivôs, X-IA, Relatórios e Mais', barra.join(',') === 'Gestão,Mapa,Pivôs,X-IA,Relatórios,Mais', barra.join(','));
  await pg.click('.rail .mais'); await pg.waitForTimeout(120);
  const mais = await pg.$$eval('.msheet [data-go]', x => x.map(b => b.textContent));
  confere('“Mais” abre os outros itens', mais.join(',') === 'Uniformidade de irrigação,Monitoramento,Checklist,Aspersores,Cartilha de manutenção,Gestão de energia,Configurações', mais.join(','));
  await pg.click('.msheet [data-go="ck"]'); await pg.waitForTimeout(150);
  confere('escolher no “Mais” abre a aba e fecha a lista', (await pg.textContent('h1')) === 'Checklist' && !(await pg.$('.msheet')) && (await pg.textContent('.rail .mais')).includes('Checklist'));
  await pg.click('.rail .mais'); await pg.waitForTimeout(80); await pg.keyboard.press('Escape'); await pg.waitForTimeout(80);
  confere('Esc fecha o “Mais”', !(await pg.$('.msheet')));

  confere('sem erros de script na página', erros.length === 0, erros.join(' | '));
  await nav.close();
  console.log(falhas ? '\n' + falhas + ' verificação(ões) falharam.' : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
