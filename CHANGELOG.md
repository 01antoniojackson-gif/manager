# Histórico de versões

## 0.19.2 · 11/12/2026 · Mapa e perfil hídrico lado a lado (aprovada em 11/12/2026, itens 173 e 174; substitui o item 170)

Ajuste do item 170 pela referência de 11/12: talhões como seletores, perfil ao lado ou abaixo, mapa e perfil cabendo na tela sem rolar; talhão só com a cor.

- Perfil hídrico: cartão "Mapa hídrico dos talhões" (título, talhões com dados, Imagem | Satélite e contagens por situação) e o painel do talhão ao lado; a altura dos dois é ajustada ao que sobra da tela (só o painel rola por dentro). No celular, empilhados.
- Painel do talhão: indicadores 2×2, barra PMP → SAT, consumo e autonomia, recomendação, última irrigação (data, lâmina, turno, dias), "Camadas, histórico e análise completa" recolhido e ✕ para fechar; talhão sem análise com "+ Nova análise".
- Resumo por talhão em cartões embaixo, aberto no computador e recolhido no celular.
- t_mapa_sat.js com 41 verificações.

## 0.19.1 · 11/12/2026 · Mapa no Perfil hídrico, mais leve, com desenho de pivôs e áreas (itens 171 e 172 aprovados em 11/12/2026; item 170 sem resposta)

Pedidos de 11/12: mapa no Perfil hídrico como seletor, talhão só com a cor, mapa lento, criar pivôs (4 quadrantes) e áreas quadradas como a RU35.

- Umidade do solo → Perfil hídrico: mapa no topo; tocar num talhão (pivô ou área) mostra o perfil dele abaixo e destaca o talhão; no celular a tela desce até o perfil. A aba "Mapa" separada saiu.
- Talhão só com a cor da umidade (sem %), no Perfil hídrico e no Mapa; nome e % no toque/mouse.
- Mapa mais leve: durante arrastar/zoom a camada dos pivôs só se move (transform) e é redesenhada no fim; posição gravada só no fim; tiles do zoom anterior ficam até os novos chegarem. Corrigido o empilhamento que escondia os pivôs sob as imagens.
- Ajustar pivôs no satélite: + Novo pivô (desenhar: centro e arrastar até a borda), Redesenhar, raio (− + barra e ponto da borda), fatias (inteiro, 2, 4 quadrantes, Talhões… com o nome de cada fatia), giro ↺ ↻ 15°.
- Áreas que não são pivô (coleção nova "areas"): + Área retangular e + Área livre, nome do talhão, projeto/setor e ha; cantos e posição ajustáveis; entram em slTals (Perfil hídrico, análises, laudos) e no mapa com a cor da umidade.
- t_mapa_sat.js com 36 verificações; t_solo.js ajustado (talhão só com a cor).

## 0.19.0 · 11/12/2026 · Mapa com satélite ao vivo (aprovada em 11/12/2026, itens 167 a 169)

Plano aprovado em 11/12: Esri como principal, Mapbox e Google como opção, Sentinel-2 2016 sem chave; pivôs em círculos com talhões em fatias, como no mapa atual.

- Mapa e nova aba Umidade do solo → Mapa: fundo "Imagem | Satélite"; satélite ao vivo com arrastar, roda do mouse, + − e pinça no celular, ⌖ para enquadrar; motor de mapa próprio (sem biblioteca externa). Jaguaruana passa a usar o satélite.
- Pivôs no satélite: Posicionar no mapa (toque no centro), "Alinhar os outros pela imagem" a partir de 2 pivôs (transformação de semelhança), arrastar o centro, raio em metros e giro; salvos com latitude e longitude.
- Camadas Manutenção e Umidade do solo no satélite (mesmas cores e % do mapa fixo).
- Configurações → Mapa de satélite: provedor, chave (guardada no app, campo mascarado) e vencimento; aviso 30 dias antes; contador aproximado de tiles do mês; atribuição de cada provedor.
- Satélite bloqueado (link do claude.ai) ou chave errada: aviso com "Usar a imagem fixa".
- Teste novo t_mapa_sat.js (23 verificações, tiles simulados); t_fazendas.js ajustado para Jaguaruana no satélite.

## 0.18.3 · 10/12/2026 · Cada laudo cai no seu talhão (aprovada em 10/12/2026, itens 165 e 166)

Pedido de 10/12: "quero uma forma que eu envie todos os laudos e eles se encaixem nos seus talhões" (o laudo da RU44, gleba "RU4423521", 0 a 30 cm, virava "A30").

- Talhão do laudo: apelido já ligado → gleba igual a um talhão → nome do arquivo (RUS_SOL_RU44_…) → gleba que começa com o nome do talhão (RU4423521 → RU44) → talhão novo. A profundidade não vira mais nome de talhão; a prévia mostra a gleba do laudo.
- Laudos guardados: "ligar a um talhão" + Ligar, passando textura e química sem importar de novo; o app guarda o apelido da gleba (também quando o talhão é trocado na prévia).
- t_solo_textura.js com 41 verificações (laudos de exemplo sem dados reais).

## 0.18.2 · 10/12/2026 · Laudo de solo em lista e fertilidade (aprovada em 10/12/2026, itens 162 a 164)

Plano aprovado em 10/12, com a fertilidade incluída; o RU64 é talhão novo e será cadastrado depois.

- Importar análise física lê o laudo em lista (ex.: IBRA / Megalab, um PDF por amostra): Nome da Gleba → talhão, Profundidade da Amostra → camada, número e data; granulometria em g/kg ou %, MO em g/dm³, g/kg ou dag/kg (ou carbono orgânico); "< LQ" = 0.
- Talhão fora do cadastro (ex.: "RU64 A"): laudo guardado e aplicado sozinho quando o talhão for cadastrado com o mesmo nome; quadro "Laudos guardados para talhões ainda não cadastrados".
- Fertilidade do solo: análise química por talhão e camada (pH CaCl₂/água, MO, P, K, Ca, Mg, Na, Al, H+Al, SB, CTC, V%, m%, S, B, Cu, Fe, Mn, Zn), cátions convertidos para mmolc/dm³; laudo só com química também entra. Aba no Excel do solo e na X-IA.
- t_solo_textura.js com 36 verificações (laudos de exemplo em lista, sem dados reais).

## 0.18.1 · 10/12/2026 · Faturas de energia faltando (aprovada em 10/12/2026, itens 160 e 161)

Plano aprovado em 10/12 ("está faltando algumas faturas… CBR05 falta bastante, em janeiro também faltam umas 3").

- Painel: quadro "Faturas do ano", grade casa × mês com ✓ importada, "falta" (com o kWh que a Enel registrou no mês, pelo histórico de 13 meses) e "—" sem consumo; conta do 1º mês conhecido da UC até o mês esperado.
- Atenção e sininho: "CBR05: faltam 7 faturas de 2026" por casa; UC sem nenhum dado há mais de 3 meses vira aviso à parte ("nenhuma fatura desde …", ex.: UC 56302615).
- Casa de bomba × mês: "falta" no lugar do valor em R$, R$/kWh, Encargos e Potencial e "incompleto · faltam N" no total do ano; página da casa com a lista dos meses faltando.
- Excel de energia com a aba "Faturas faltando".
- t_energia_casas.js com 60 verificações.

## 0.18.0 · 10/12/2026 · Análise física do solo (textura por camada)

Plano aprovado em 10/12: importar a análise física (granulometria) dos talhões para determinar a classe textural.

- Perfil físico do solo: botão "Importar análise física" (PDF com texto, .xlsx e .csv; vários arquivos e talhões de uma vez) e "Baixar modelo (Excel)" com os talhões e camadas para preencher.
- Leitura pelo cabeçalho da tabela: areia (total ou grossa + fina), silte, argila (ignora argila dispersa em água), MO ou carbono orgânico (MO = C × 1,724), densidade de partículas; g/kg ou %; talhão e profundidade reconhecidos no texto, com prévia para escolher o que faltar.
- Classe textural pelo triângulo da SBCS e grupamento textural do SiBCS (arenosa, média, argilosa, muito argilosa, siltosa).
- Textura por camada: CC, PMP e SAT da camada pela areia, argila e MO do laudo (Saxton & Rawls 2006), CC a 10 kPa nas texturas arenosa e média (argila < 35%) e a 33 kPa nas argilosas; SAT com a densidade de partículas do laudo. Medidos nas análises de umidade continuam com prioridade.
- Quadro "Análise física · textura por talhão", coluna Textura no perfil do talhão, apagar laudo do talhão, aba "Textura por talhão" no Excel do solo e textura na X-IA.
- PDF com fluxo ASCII85 passa a ser lido. Corrigido o plural "talhãoões" nos avisos do solo.
- Teste novo t_solo_textura.js (26 verificações) com laudos de exemplo em tools/testes/dados/solo.

## 0.17.2 · 10/12/2026 · Fatura lançada na casa de bomba pela UC (aprovada em 10/12/2026, item 156)

Feita a partir do print de 10/12 ("não veio a casa de bomba escrita"): as faturas importadas numa cópia sem cadastro apareciam pela UC.

- Cadastro das casas confirmado pelo usuário embutido no app (CBR01 9008166, CBR03 9008165, CBR05 6354197, CBR09 61330354 / antiga 9007508, CBR11 58105320, CBR12 59165018, CBR13 59155104, SEDE 9009173 fora da irrigação, 58255715 desativada).
- Aplicado sozinho ao abrir o app e a cada importação, a toda UC sem casa; a fatura antiga 9007508 vai para a UC 61330354 (CBR09); a prévia mostra a casa de UC nova; ajuste manual no cadastro da UC é respeitado.
- Testes: t_energia_casas.js com 54 verificações (faturas sem cadastro caem nas casas); t_energia.js ajustado (SEDE à parte pelo cadastro).

## 0.17.1 · 10/12/2026 · Gestão de energia por casa de bomba (aprovada em 10/12/2026, itens 154 e 155)

Feita a partir da observação de 10/12: "está tudo voltado para UC e não casa de bomba CBR".

- Painel: tabela "Irrigação · casas de bomba", uma linha por casa somando as UCs dela (UC e tarifa embaixo); clicar abre a página da casa. Topo com "N de M casas de bomba com fatura" e a fatura que falta importar listada pela casa.
- Avisos (Atenção, X-IA, sininho) começam pela casa ("CBR03 (UC 9008165): …") com o botão "Ver CBR03"; UC sem casa aparece como "UC … (sem casa de bomba)".
- Detalhe da UC com título "CBR03 · UC 9008165" e atalho para a casa; prévia da importação, desativadas e fora da irrigação com a casa ou o uso primeiro.
- Excel: Casa de bomba como 1ª coluna nas abas Faturas, Itens das faturas e Histórico 13 meses, em ordem de casa; X-IA com a casa antes da UC.
- Teste t_energia_casas.js com 51 verificações.

## 0.17.0 · 10/12/2026 · Custo de energia por pivô e por mm irrigado (aprovada em 10/12/2026, itens 150 a 153)

Plano aprovado em 10/12: ligar a energia ao bombeamento para ter o custo por pivô, por talhão e por mm irrigado.

- Rateio: cada fatura da casa de bomba é dividida entre os pivôs pelo volume bombeado no período da leitura (apontamentos da Gestão de irrigação), separando energia (fatura sem ultrapassagem, complementar, reativo e multa) e encargos. Casa sem volume apontado no período fica sem rateio.
- Nova seção Custo por pivô na Gestão de energia: pivôs do mais barato ao mais caro (área, m³, lâmina, kWh/m³, total = energia + encargos, R$ por mil m³, R$ por mm/ha e só energia), R$ por mm/ha mês a mês, comparação com o ano anterior, custo por talhão (pelos apontamentos de cada talhão) e "Para conferir" (kWh/m³ da casa 30% acima do padrão dela e energia cobrada sem volume apontado, agrupada por casa).
- Aba Pivôs: quadro "Energia do bombeamento" (últimos 3 meses com fatura) com botão para a Gestão de energia.
- Relatórios → Gestão de energia com o custo por pivô; Excel com as abas Custo por pivô, Custo por pivô mês a mês, Custo por talhão e Rateio a conferir; X-IA com a ferramenta energia_pivos.
- Teste t_energia_casas.js com 47 verificações; t_xia.js com 12 ferramentas.

## 0.16.0 · 10/12/2026 · Energia: encargos cobrados × potencial de economia (aprovada em 10/12/2026, itens 146 a 149)

Feita a partir do comentário do item 142 ("não criar um relatório injusto") e das respostas de 10/12: nomes Encargos e penalidades e Potencial de economia; reativo no potencial como "com investimento"; ponta pela diferença para o preço fora da ponta.

- Encargos e penalidades (cobrado): ultrapassagem, demanda complementar, reativo excedente, multa e juros e energia na ponta pelo valor total.
- Potencial de economia (estimado), por gestão e com investimento: multa e juros (100%); diferença de preço da ponta para o fora da ponta, com os preços (TE + TUSD) de cada fatura; economia do contrato de demanda ideal; reativo excedente (banco de capacitores).
- Simulação do contrato de demanda por UC A4: testa contratos de 5 em 5 kW com o preço do kW e da ultrapassagem das faturas da UC (abaixo do contrato paga o contrato; acima do contrato + folga paga a medida e a ultrapassagem); a economia é o que foi pago de demanda + ultrapassagem + complementar menos o custo com o contrato ideal (nunca negativa).
- A seção "Custos evitáveis" virou "Potencial de economia" (total, por gestão, com investimento, ritmo anual, casas com as ações e o quanto cada uma rende) com o quadro dos encargos cobrados abaixo.
- Por casa de bomba: métricas Encargos R$ e Potencial R$ (mês a mês, sem o ajuste de contrato); detalhe da casa com o potencial do ano.
- Relatório Demanda contratada × medida com contrato ideal, pago, com o contrato ideal e economia.
- Relatórios → Gestão de energia com o potencial de economia; Excel com as abas Potencial de economia, Simulação de demanda e Encargos e penalidades; X-IA com encargos, potencial, ações e simulação.
- Teste t_energia_casas.js com 39 verificações.

## 0.15.0 · 10/12/2026 · Energia: irrigação à parte, desativadas e novos relatórios (aprovada em 10/12/2026, itens 142 a 145; item 142 com pedido de rever o conceito de custo evitável)

Plano aprovado em 10/12. Cadastro das casas de bomba passado pelo usuário: CBR01 = 9008166, CBR03 = 9008165, CBR05 = 6354197, CBR09 = 61330354 (antiga 9007508), CBR11 = 58105320, CBR12 = 59165018, CBR13 = 59155104 (lote 40, antiga "CBR10" nunca montada), SEDE = 9009173; 58255715 (2º medidor da CBR12) desativada.

- "Prejuízo" e "perdas" viraram "custos evitáveis" (ultrapassagem, demanda complementar, reativo, multa e juros, energia na ponta) em todo o app, no Excel e na X-IA. A seção "Ranking de perdas" virou "Custos evitáveis".
- Opção "Fora da irrigação" no cadastro da UC (marcada na SEDE): fica fora dos totais, dos gráficos, da tabela por casa e do ranking; valores num quadro à parte. Os avisos continuam.
- UCs desativadas: botão "Ver desativadas" em todas as seções, com quadros à parte sem entrar nos totais; no detalhe, aviso "fora dos totais" e botão Reativar.
- Nova seção Relatórios na aba (também em Relatórios → Gestão de energia e no Excel): comparativo ano a ano (irrigação ou por casa), demanda contratada × medida em 12 meses (máxima, média, meses acima e abaixo, faixa que atenderia, ultrapassagem + complementar), pagamentos em atraso (por casa, mês e fatura) e custo de bombeamento (m³ da Gestão de irrigação, kWh/m³, R$ por mil m³ e R$ por mm/ha).
- Excel: coluna Situação (Irrigação, Fora da irrigação, Desativada) e as abas Comparativo ano a ano, Demanda contratada x medida, Pagamentos em atraso e Custo de bombeamento.
- Teste t_energia_casas.js com 37 verificações.

## 0.14.0 · 08/12/2026 · Energia por casa de bomba e ranking de perdas (aprovada em 09/12/2026, itens 138 a 141)

Plano aprovado em 08/12: relatório por casa de bomba de todos os meses, gráficos de consumo e ranking das casas com prejuízo (multas, juros e as outras perdas).

- Aba Gestão de energia com três seções: Painel, Por casa de bomba e Ranking de perdas.
- Casa de bomba × mês: soma das UCs ativas de cada casa (ou uso, como Escritório; UC sem casa aparece com o próprio número), de jan a dez, por ano, com o valor à escolha (kWh, R$, R$/kWh, kWh/m³ ou perdas) e total por mês e por ano.
- Gráfico de barras empilhadas por casa de bomba (kWh ou R$) e comparação entre casas (R$/kWh, kWh/m³ e % da fatura em perdas).
- Detalhe da casa: faturas, consumo e perdas do ano, consumo mensal e perdas por mês por tipo, e as UCs da casa.
- Ranking de perdas (ultrapassagem de demanda, demanda complementar, reativo excedente, multa e juros, energia na ponta) por ano, últimos 12 ou 3 meses: total, % das faturas, projeção anual, barras por tipo, ação sugerida e lista das perdas por fatura.
- Relatórios → Gestão de energia com o ranking e o valor por casa; Excel com as abas Casa × mês, Ranking de perdas e Perdas por fatura; X-IA com o resumo por casa e o ranking (parâmetro ano).
- Correção: a altura das barras empilhadas do gráfico de consumo mensal (o segmento de cima ficava menor que o valor).
- Teste tools/testes/t_energia_casas.js (23 verificações), com as 120 faturas de mar/2025 a out/2026 (texto já lido) em tools/testes/dados/energia/ano.

## 0.13.1 · 08/12/2026 · Faturas da Enel no modelo de jan/2026 (aprovada junto com a 0.14.0, item 141)

- Leitura do modelo de fatura sem "UC / UC" no cabeçalho (jan/2026): a UC vem do código de débito automático e as datas de leitura da linha de baixo.
- Fatura com o número da instalação no lugar da UC entra na UC já cadastrada (ex.: 9007508 → UC 61330354).
- PDF sem texto (fatura salva como imagem, ex.: "Microsoft Print to PDF") mostra o motivo e pede a 2ª via original da Enel.
- Nova categoria "Demanda complementar (contratada sem uso)", com aviso urgente: é a cobrança da demanda contratada que não foi usada (ex.: UC 9008166 em abr/2026, R$ 10.510,55).
- Fatura refaturada (mesma UC e mês, emissão mais nova e outro valor) substitui a anterior; na prévia aparece "Refaturada". Duas emissões no mesmo lote: fica a mais nova.
- Teste t_energia.js com a fatura de jan/2026 e o refaturamento (43 verificações).

## 0.13.0 · 08/12/2026 · Gestão de energia (faturas da Enel) (aprovada, itens 134 a 137)

Feita a partir das 15 faturas da Enel de outubro/2026 (13 UCs) e das respostas de 08/12: faturas zeradas ou só com o consumo mínimo ficam fora do painel e sem aviso; UC 9008165 = CBR03, UC 61330354 = CBR09, UC 9009173 = escritório; as outras casas de bomba serão confirmadas no app.

- Nova aba "Gestão de energia" (antes de Relatórios; no celular, em "Mais").
- Importar faturas (PDF), várias de uma vez. O app lê o PDF no navegador, sem biblioteca externa (texto com fontes Type1 e Type0, conteúdo em vários fluxos e formulários):
  - UC, instalação, tarifa, mês de referência, datas de leitura, vencimento e bandeira;
  - consumo na ponta, fora da ponta e no horário reservado; demanda medida e contratada;
  - todos os itens da fatura, por categoria (energia, demanda, ultrapassagem, reativo, bandeira, multa e juros, iluminação pública, benefício de irrigante, créditos);
  - o histórico de 13 meses do quadro da fatura.
- Prévia: arquivo repetido e fatura já importada não são salvos de novo; UC com fatura zerada ou só com o consumo mínimo fica desativada (fora do painel, dos relatórios e dos avisos). No app publicado o PDF fica guardado com a fatura.
- Painel: resumo do mês (total, kWh, R$/kWh, ultrapassagem, reativo, ponta, multa e juros, desconto de irrigante), pontos de atenção, tabela das UCs ativas com kWh/m³ e gráfico do consumo mensal.
- Avisos: ultrapassagem de demanda (com os meses acima da contratada), reativo excedente, consumo na ponta, multa e juros por atraso e demanda contratada muito acima do uso (com sugestão).
- Detalhe da UC: cadastro (casa de bomba, uso, desativada), fatura do mês com custo por categoria, consumo mensal, demanda medida × contratada e tabela mês a mês. Sugestão de casa de bomba pela correlação do consumo com o volume bombeado.
- X-IA (avisos e ferramenta energia), sininho (fatura do mês não importada a partir do dia 15), Relatórios → Gestão de energia, Excel (Faturas, Itens das faturas, Histórico 13 meses) e Configurações.
- As 13 UCs de outubro/2026 já estão no app publicado (importadas por você), com CBR03, CBR09 e Escritório ligados.
- Teste tools/testes/t_energia.js (37 verificações), com o texto de 6 faturas em tools/testes/dados/energia (sem código de barras, chave de acesso ou CNPJ). Com FATURAS=pasta, importa os PDFs reais.
- A versão de clima e manejo diário (feita antes nesta data) foi retirada a pedido e fica para depois.

## 0.12.0 · 08/12/2026 · Pressão de funcionamento dos pivôs (FieldNet) (aprovada, itens 130 a 133)

Feita a partir dos 9 relatórios "Irrigação diária" do FieldNet (08/11 a 08/12/2026) e das respostas de 08/12: faixa = pressão de projeto da carta Senninger ±10%; Pivô 09 sem leitura por enquanto; relatório a cada 30 dias; horas de funcionamento, área irrigada e vazão média também no relatório.

- Aba Pivôs, quadro novo "Pressão de funcionamento", com o botão "Importar relatório FieldNet (PDF)". Dá para importar vários PDFs de uma vez.
- O app lê o PDF no navegador, sem biblioteca externa:
  - o pivô e o período do título;
  - a tabela por dia (horas, área irrigada e vazão média). Volume e profundidade ficam de fora;
  - o gráfico "Pressão e posição", com a linha azul da pressão lida pelos pixels. A escala do eixo é detectada sozinha. As datas vêm da grade do gráfico e da hora do PDF. Só entram os trechos quase horizontais: subidas, descidas e rampas ficam de fora.
- Prévia antes de salvar: pivô, período, escala (que pode ser corrigida), pressão em operação e dias com pressão. Reimportar o mesmo período substitui os dias.
- Por pivô:
  - pressão em operação (mediana dos últimos 7 dias de uso) × pressão de projeto da carta, com situação (dentro, acima ou abaixo da faixa ±10%);
  - variação no mês (p10 a p90) e em relação às 3 semanas anteriores;
  - horas, área irrigada e vazão média dos últimos 30 dias, e dias parados.
- Detalhe do pivô:
  - cartões e linha "Funcionamento nos últimos 30 dias";
  - gráfico da pressão diária com a faixa de projeto e dica ao passar o mouse;
  - tabela diária (horas, área irrigada, vazão, pressão mediana, mín. a máx., pressão parado) e comparação com a pressão final da última uniformidade.
- X-IA: avisos de pressão fora da faixa, de queda ou subida de 10% ou mais e de pivô sem leitura. O assistente ganhou a ferramenta pressao.
- Sininho: relatório de pressão com mais de 30 dias.
- Relatórios: aba "Pressão dos pivôs". Excel com as abas "Pressão por pivô" e "Diário".
- Configurações: faixa (±%) e dias para o aviso de relatório desatualizado.
- Os 9 relatórios de 08/12 já estão importados no app publicado.
- Teste tools/testes/t_pressao.js, com dois PDFs de exemplo em tools/testes/dados. Com PDFS=pasta, o teste importa todos os PDFs da pasta.
- Correção: as coleções agua e pressao passam a existir desde o início no modo local.

## 0.11.1 · 08/12/2026 · Fotos na coleta de pH e CE (aprovada, item 129)

Pedido no comentário do item 127, aprovado em 08/12.

- Nova coleta:
  - botão "📷 Foto" em cada casa de bomba (até 3 fotos) e "Fotos da coleta" com até 3 fotos gerais;
  - a foto fica reduzida e leva data, hora e casa de bomba escritas na imagem;
  - dá para apagar antes de salvar.
- O botão 📷 com a quantidade aparece na tabela da última coleta (por casa e geral) e na lista de Coletas. Tocar abre as fotos ampliadas, e editar a coleta traz as miniaturas.
- No app publicado, as fotos ficam no armazenamento do artefato. No modo local, ficam no aparelho.
- Excel: coluna "Fotos".
- Teste: t_agua.js com envio, exclusão e visualização de fotos.

## 0.11.0 · 08/12/2026 · Monitoramento: pH e CE da água de irrigação (aprovada, itens 125 a 128)

Comentário no item 127: ter onde registrar foto na coleta (fica para a 0.11.1).

Feita a partir da planilha "pH e Ce Dados" e das respostas de 08/12: faixas da FAO (pH 6,5 a 8,4; CE 0,7 e 3,0 dS/m); casas CBR01, CBR02, CBR03, CBR05, CBR11 e CBR12 de Limoeiro do Norte (Jaguaruana fica para depois); aba renomeada para Monitoramento, com umidade do solo e pH/CE.

- Menu: "Análise de umidade do solo" passa a "Monitoramento". No alto da aba, dois botões: Umidade do solo (tudo o que já existia) e Água de irrigação (pH e CE). O app lembra a última área aberta.
- Água de irrigação: Painel, Coletas e Como medir.
- Histórico: as 31 coletas da planilha (09/01 a 15/09/2026) entram no app. No modo local, carregam sozinhas; no app publicado, foram gravadas no banco. Com a aba vazia, o editor também tem o botão "Importar o histórico da planilha".
- Média corrigida: só das casas com leitura. A planilha dividia sempre por 6, por exemplo pH 6,37 em vez de 9,55 na 1ª coleta.
- Painel:
  - cartões da última coleta ("Atrasada" quando passa a rotina), do pH médio, da CE média (com a situação e a média do mês) e das casas fora da faixa;
  - tabela da última coleta por casa, com a variação em relação à coleta anterior;
  - gráficos de pH e de CE com uma linha por casa, a média em destaque, a faixa da FAO sombreada e uma dica com os valores do dia;
  - legenda que liga e desliga cada casa e período de 3, 6 ou 12 meses ou tudo.
- Cores das casas testadas para daltonismo nos temas claro e escuro. No celular, o gráfico usa uma geometria própria.
- Nova coleta:
  - data, responsável e pH e CE (mS/cm) por casa de bomba, com a situação ao digitar;
  - avisos para pH fora de 0 a 14, CE em µS/cm e valores fora do comum;
  - bloqueio de duas coletas no mesmo dia;
  - editar e, para o dono, excluir com confirmação.
- Coletas: tabela no formato da planilha, com ▲ ou ▼ nas leituras fora da faixa. O Excel tem as abas "pH e Ce Dados" (como a planilha, com a média certa), "Resumo mensal" e "Faixas".
- Sininho: avisa quando passa a rotina de coleta (7 dias).
- X-IA: avisos de pH fora da faixa e de CE com restrição, e a ferramenta agua_irrigacao no assistente.
- Relatórios: aba "Água de irrigação", com médias por mês e por casa de bomba.
- Configurações: faixas de pH e CE, rotina de coleta e a lista de casas de bomba de Limoeiro do Norte e de Jaguaruana.
- Teste novo: tools/testes/t_agua.js. Os testes antigos foram ajustados ao nome "Monitoramento", às 8 abas de Relatórios e às 9 ferramentas da X-IA.

## 0.10.0 · 08/12/2026 · Análise de umidade do solo (aguardando aprovação)

Feita a partir da planilha "Análise de solo para determinar CC", do texto do método da estufa (Embrapa; ABNT NBR 6457), dos prints da LiDarX e das respostas de 08/12: talhões do cadastro; campos "peso saturado" e "peso após drenagem"; anel de 100 cm³; camadas 0–20, 20–40, 40–60 (entram na média) e 60–80 cm (só informação); PMP estimado pela textura; acerola com p = 0,40; formulário só no app.

- Aba nova no menu, depois de Uniformidade de irrigação: Análise de umidade do solo (no celular, em "Mais"). Abas: Perfil hídrico, Análises, Perfil físico do solo e Como fazer.
- Lançamento em etapas no app: pivô/projeto e talhão do cadastro (Limoeiro do Norte e Jaguaruana), data, responsável, volume do anel; por camada: anel, peso do anel, total úmido, total seco, saturado e após drenagem. Sem o peso seco, a análise fica "Na estufa"; o sininho lembra depois de 24 h.
- Contas na hora: massa úmida e seca, umidade gravimétrica, densidade (massa seca ÷ volume do anel), umidade volumétrica, saturação e capacidade de campo (após drenagem). Avisos de pesos incoerentes. Corrige a fórmula da planilha que comparava com J30.
- Perfil hídrico (estilo LiDarX): barra PMP · TR · CC · SAT com o marcador da umidade; Umidade atual (média ponderada de 0 a 60 cm, pela espessura ou pelos pesos das raízes), Água disponível (mm e %), Déficit p/ CC (mm), Margem p/ trigger (mm); recomendação em 4 faixas (Excesso, Ideal, Irrigar, Crítico); aviso quando a camada de 60–80 cm passa da CC; consumo do solo (mm/dia) e autonomia até o TR quando há duas análises em até 10 dias sem irrigação no meio; histórico da umidade.
- Perfil físico do solo: padrão da fazenda e perfil por talhão. Textura por classe (valores típicos FAO-56, Tabela 19) ou por argila e areia (Saxton & Rawls, 2006); PMP de laboratório substitui o estimado; CC, SAT e densidade medidos nas análises; fator p (padrão 0,40 para acerola; sugestões por cultura) e pesos das camadas. TR = CC − p × (CC − PMP).
- Mapa: camada "Umidade do solo" pinta cada talhão pela última análise e mostra a umidade; clicar abre o perfil hídrico.
- Relatórios: aba "Umidade do solo". X-IA: ferramenta umidade_solo e avisos de talhões críticos, para irrigar ou em excesso. Excel com as abas Amostras e Perfil hídrico.
- Paleta da umidade do solo (modelo enviado em 08/12): azul (excesso/CC), verde-limão (ideal), amarelo (irrigar) e laranja (crítico), nos talhões do mapa, na barra, nos selos e no histórico.
- Menu com 270 px (254 px em telas médias), para o nome novo caber em negrito.
- Teste tools/testes/t_solo.js.

## 0.9.1 · 07/12/2026 · X-IA · Irrigação inteligente (aprovada, item 121)

Segunda parte do plano aprovado em 07/12 (painel de recomendações e assistente de perguntas).

- Painel de recomendações (regras do próprio app, funciona em qualquer lugar), com os dados das duas fazendas: bocais a trocar, tarefas da cartilha vencidas e próximas, horímetros atrasados, apontamentos para conferir, pendências de checklist, consumo acima do normal por sistema (última semana × média das 4 anteriores, a partir de 300 m³/semana e ±40%), sistemas com consumo bem abaixo do normal (numa linha só), último consumo lançado há mais de 3 dias, CUC razoável ou ruim, lâmina média fora de ±15% da recomendada e pivôs sem avaliação. Cada item tem "Ver", que leva à tela certa.
- "Gerar análise da IA": a IA escreve o que fazer hoje e o que acompanhar na semana a partir do painel. Só roda quando alguém clica.
- Assistente de perguntas: a IA consulta os dados do app por 7 ferramentas (consumo, pivôs, uniformidade, bocais, checklist, manutenção e alertas) e responde em português; sugestões de perguntas, Enter para enviar, "Nova conversa".
- A IA usa o recurso "sample" do artefato: funciona no app publicado no Claude e cada pessoa autoriza na primeira vez. No modo local, o painel funciona e a IA fica desligada com aviso.
- Texto da IA mostrado com segurança (sem HTML; só negrito e listas).
- Pivô 07 nas listas: "Pivô 07 (Jaguaruana)".
- Menu com 262 px (246 px em telas médias), para a aba ativa em negrito não cortar.
- Teste tools/testes/t_xia.js (com uma IA simulada).

## 0.9.0 · 07/12/2026 · menu novo e central de Relatórios (aprovada, itens 119 e 120)

Feita a partir do menu proposto em 07/12 (X-IA, nomes completos, Relatórios novo) e das respostas: relatórios centralizados sem sair das abas; no celular, 5 fixos e "Mais". A X-IA completa vem na 0.9.1.

- Menu na ordem: X-IA · Irrigação inteligente, Mapa, Pivôs, Uniformidade de irrigação, Gestão de irrigação, Checklist, Aspersores, Cartilha de manutenção, Relatórios e Configurações. "Ações" saiu.
- Menu mais largo (256 px; 240 px em telas médias) para nenhum nome quebrar a linha.
- Celular: barra com Gestão, Mapa, Pivôs, X-IA, Relatórios e "Mais" (Uniformidade, Checklist, Aspersores, Cartilha e Configurações). Fecha com Esc ou tocando fora.
- X-IA: tela "em breve" com o que vem na 0.9.1 (painel de recomendações e assistente de perguntas).
- Relatórios: central com abas Resumo do mês, Irrigação, Uniformidade, Bocais, Checklist e Horímetros e manutenção, todas pela fazenda escolhida.
  - Irrigação: os mesmos relatórios de Gestão de irrigação → Relatórios.
  - Uniformidade: última avaliação de cada pivô (CUC, CUD, lâmina média × recomendada) e gráfico do CUC.
  - Bocais: última conferência, % OK, a trocar e o histórico de conferências.
  - Checklist: última inspeção, resultado, operação, pendências abertas e com prazo vencido.
  - Horímetros e manutenção: horímetro, atualização, uso médio por dia e tarefas da cartilha vencidas, próximas e sem registro.
  - Cada linha tem "Abrir", que leva à aba do pivô.
- Resumo do mês: consumo do mês (e variação sobre o mês anterior), CUC médio, % de bocais OK, inspeções e tarefas vencidas; "Atenção hoje"; consumo por sistema; avaliações, conferências, inspeções e manutenções do mês. Botão "PDF do resumo".
- Teste tools/testes/t_relatorios.js; os outros testes abrem as abas pelo "Mais" no celular.

## 0.8.5 · 07/12/2026 · nomes das fazendas

Feita a partir do pedido de 07/12: tirar "pivôs RU e JD" do seletor e deixar só os nomes das fazendas, sem quebra de texto.

- Seletor da fazenda mostra só Limoeiro do Norte, Jaguaruana e Todas, sem as linhas de descrição.
- "Limoeiro do Norte" também acima do título de cada aba e no botão do topo no celular.
- O nome nunca quebra a linha: no menu, na lista e no celular. Em telas médias, o ícone de local some para o nome caber inteiro.

## 0.8.4 · 07/12/2026 · fazenda no menu e abas da Irrigação

Feita a partir do comentário de 07/12: o seletor da fazenda vai para o menu, acima de Mapa; o "IrrigaManager" repetido acima do título sai; Lançar · Apontamentos · Relatórios ganham um lugar que não se mistura com os filtros.

- Seletor da fazenda num cartão no menu lateral, entre o logo e Mapa (ícone de local, nome da fazenda e o que ela tem). Abre Limoeiro · Jaguaruana · Todas.
- Sai a linha do seletor de dentro das abas. Acima do título de cada aba, no lugar de "IrrigaManager", aparece a fazenda escolhida.
- No celular (menu embaixo), o botão da fazenda fica no topo, ao lado do sininho.
- Irrigação: Lançar · Apontamentos · Relatórios viram abas sublinhadas logo abaixo do título (linha âmbar na aba ativa); os filtros (Mensal…, anos) continuam como botões.
- Estilo dos itens do menu restrito aos itens (o cartão da fazenda e o menu dele não herdam o bloco preenchido).
- Pivô 07 e o mapa de aspersores dele gravados na base compartilhada (0.8.3).

## 0.8.3 · 07/12/2026 · fazenda como primeiro filtro e pivô 07 em Jaguaruana

Feita a partir do pedido de 07/12: o seletor Limoeiro · Jaguaruana · Todas vale para todas as abas e fica no lugar de "Lançar · Apontamentos · Relatórios"; o pivô 07 fica em Jaguaruana (só ele); o app abre sempre em Limoeiro.

- Seletor "Fazenda" é o primeiro controle de todas as abas (Mapa, Pivôs, Uniformidade, Irrigação, Checklist, Aspersores, Cartilha, Configurações). Na Irrigação, Lançar · Apontamentos · Relatórios vêm logo depois dele.
- A fazenda escolhida vale ao trocar de aba; ao abrir o app, volta para Limoeiro.
- Pivôs, Uniformidade, Checklist, Aspersores, Cartilha e o Mapa mostram só os pivôs da fazenda; "Todas" mostra os dois, com a coluna Fazenda.
- Mapa de Jaguaruana sem imagem por enquanto (aguarda o print da área do pivô 07), com o painel do pivô.
- Configurações: o cadastro dos projetos de Jaguaruana aparece em Jaguaruana e em Todas.
- Sininho continua com os avisos das duas fazendas; os do pivô 07 levam "· Jaguaruana" quando a fazenda escolhida é outra.
- Pivô 07 cadastrado em Jaguaruana: Zimmatic 9500P nº 6943 (Distar Lote 35E, Russas/CE), 367,74 m, 6 torres (61,65 / 61,0 / 54,5 ×4 m), balanço de 26,4 m, 42,4 ha, 160,26 m³/h, 3,06 bar no pivô e 1,30 bar na ponta, sem canhão. Mapa de aspersores da carta Senninger LAS_MPOBO-07 de 14/01/2022: 163 saídas, 135 I-Wob UP3 com PSR 10 psi e 28 tampões (dados/aspersores.json). Talhão provisório "PC07" com a área toda, até chegarem os talhões.
- Novo pivô pode ser cadastrado em "Jaguaruana (sem mapa)".
- O lançamento de irrigação de Limoeiro não oferece o pivô 07.
- Teste tools/testes/t_fazendas.js.

## 0.8.2 · 07/12/2026 · menu lateral no estilo LiDarX

Feita a partir do modelo de menu da plataforma LiDarX enviado em 07/12.

- Menu lateral mais largo (212 px; 188 px em telas médias): cada aba numa linha, com o ícone à esquerda e o nome por extenso ao lado. Saem as abreviações (Uniform., Irrig.).
- Aba ativa num bloco preenchido com a cor de destaque (âmbar); as outras em texto claro, com fundo leve ao passar o mouse.
- Logo e nome IrrigaManager no topo do menu; Configurações separada, no fim.
- No celular continua a barra de baixo, com a aba ativa preenchida e Configurações por último.
- Os números das caixas de indicadores se ajustam à largura da caixa e não quebram mais a linha (ex.: "4,43 mi m³").

## 0.8.1 · 07/12/2026 · seletores mais discretos (aprovada, item 114)

Feita a partir do comentário do item 109: muitos seletores próximos causavam confusão; o tema devia ficar menos evidente.

- Tema: os três botões Escuro · Claro · Auto saíram do topo. No lugar, um botão redondo ao lado do sininho, com o ícone do modo atual (lua, sol ou meio círculo); ao tocar, abre um menu com as três opções. Fecha com Esc ou tocando fora.
- Unidade: virou um botão "Unidade: Limoeiro ▾", com outro desenho (contorno arredondado) para não se confundir com Lançar · Apontamentos · Relatórios. Abre a lista Limoeiro · Jaguaruana · Todas, com uma linha explicando cada uma.
- No celular, sino e tema ficam lado a lado numa linha só.
- Resultado da aprovação da 0.8.0: itens 109, 110, 112 e 113 aprovados; 111 reprovado (o lançamento de Jaguaruana deve ser pelo mesmo quadro de colar mensagens do WhatsApp de Limoeiro). O 111 e as pendências de Jaguaruana ficam para quando o assunto for retomado.

## 0.8.0 · 04/12/2026 · unidade Jaguaruana e irrigação conjugada

Feita a partir do pedido de 03 e 04/12: acrescentar a unidade Jaguaruana (outros projetos, casas de bomba e talhões), com lançamento e relatórios padronizados com Limoeiro e divisão proporcional do volume nas irrigações conjugadas. Respostas: hidrômetro por projeto; a supervisora de irrigação lança; cadastro aberto para correções; divisão pela vazão × horas ou pela área × horas (as duas disponíveis).

- Irrigação com seletor de unidade: Limoeiro · Jaguaruana · Todas. Lançar, apontamentos, relatórios e Excel seguem a unidade.
- Cadastro de Jaguaruana importado da planilha de manejo de 06/11/2026 (dados/jaguaruana.json): 19 projetos em 6 casas de bomba (CBJ01, 02, 03, 04, 08 e 13), 87 talhões com área, válvulas, vazão projetada (m³/ha/h e m³/h), cultura e plantio. Editável em Configurações → Jaguaruana (dono e editores).
- Lançamento do dia por projeto, como a programação da casa de bomba: data, hidrômetro inicial e final do projeto e linhas com hora inicial, hora final, talhões abertos juntos (botões) e aplicação (água ou fertirrigação). Mostra horas, vazão do conjunto e previsto (vazão × horas) na hora.
- Irrigação conjugada: o volume do hidrômetro é dividido entre os talhões pela vazão projetada × horas (padrão) ou pela área × horas (Configurações). A tela de lançamento e os apontamentos mostram as duas contas lado a lado.
- Sem leitura do hidrômetro, ou com leitura fora de 1/5 a 5× o previsto, o consumo vai pelo previsto e o lançamento fica para conferir, como em Limoeiro. Cada lançamento guarda a vazão e a área do dia.
- Histórico de volume de Jaguaruana (01/01/2023 a 22/11/2026, 18 sistemas) embutido no app (dados/irrigacao-historico-jaguaruana.json); totais por ano iguais à TDin da planilha (2023: 5.200.780 m³; 2024: 4.635.886; 2025: 4.989.426; 2026: 3.535.179). Lançamentos a partir de 23/11/2026.
- Relatórios com o mesmo padrão de Limoeiro: mensal, por projeto, por casa de bomba, semanal e hidrômetro × previsto. Novo relatório "Por talhão" nas duas unidades: volume por mês, dias irrigados e m³/ha/dia, com resumo por cultura.
- Excel dos apontamentos de Jaguaruana com duas abas: lançamentos e volume de cada talhão.
- Teste tools/testes/t_jaguaruana.js.

## 0.7.7 · 01/12/2026 · Âmbar para todos

Aprovada em 01/12/2026 (item 108).

- Âmbar passa a ser a paleta de todos, no claro e no escuro (escolha de 01/12/2026).
- Gráficos (barras de irrigação e legenda) em azul, o mesmo ciano da água (token --c-graf). O comentário do item 107 pedia verde-esmeralda, mas com o Âmbar escolhido o pedido mudou para manter o azul.
- Sai o quadro de teste de paletas e as outras paletas; uma paleta de teste guardada no aparelho é ignorada.

## 0.7.6 · 01/12/2026 · mais paletas no estilo Esmeralda e cores vivas

Aprovada em 01/12/2026 (itens 106 e 107), com o comentário: manter o gráfico esmeralda. Paleta escolhida: Âmbar.

Feita a partir do pedido de 01/12: outras opções além da Esmeralda e cores vivas em algumas informações.

- 4 paletas novas com a mesma base escura e neutra da Esmeralda: Ciano, Âmbar, Violeta e Coral (claro e escuro, contraste conferido). O quadro de teste volta a Configurações com as 5; Esmeralda continua o padrão.
- Cores vivas por tipo de informação, em todas as paletas: água (m³, consumo, lâmina e barras dos gráficos de irrigação) em ciano; horas e horímetro em âmbar; custos de peças em verde; vencidas, para conferir e a trocar em vermelho.
- Etiquetas de situação (Em dia, Próxima, Vencida etc.) passam a ser preenchidas com a cor.

## 0.7.5 · 01/12/2026 · Esmeralda para todos

Aprovada em 01/12/2026 (item 105).

- Esmeralda fica como a paleta de todos, no claro e no escuro (escolha de 01/12: cores parecidas com as do LiDarX).
- Sai o quadro de teste de paletas e a Oliva e cana; uma paleta de teste guardada no aparelho é ignorada.

## 0.7.4 · 01/12/2026 · paleta Esmeralda

A Oliva e cana não agradou depois de aplicada; a referência passou a ser o app LiDarX (capturas de 01/12).

- Paleta nova Esmeralda, no estilo da referência: fundo quase preto neutro, quadros grafite com borda fina, verde-esmeralda nos botões e menu, âmbar e vermelho nas situações, ciano nos links. Versão clara com fundo branco-gelo. Contraste e daltonismo conferidos.
- Esmeralda vira a paleta padrão; o quadro de teste volta a Configurações com Esmeralda e Oliva e cana para comparar.
- Links (botões de texto) ganham cor própria (--lk), ciano na Esmeralda.

## 0.7.3 · 01/12/2026 · Oliva e cana

- Oliva e cana passa a ser a paleta de todos, no claro e no escuro (escolha de 01/12/2026).
- Sai o quadro "Paleta de cores · teste" de Configurações e as outras paletas; uma paleta de teste guardada no aparelho é ignorada.

## 0.7.2 · 01/12/2026 · paletas em verde, roxo e vermelho

Aprovada em 01/12/2026 (itens 100 e 101). Paleta escolhida: Oliva e cana.

Feita a partir do pedido de 01/12: mais opções além das sem azul, em tons de verde, roxo e vermelho.

- 4 paletas novas, com claro e escuro: Verde-mata, Verde-menta, Ameixa e Telha. Contraste conferido; cores de situação com o trio validado para daltonismo (na Telha, o “Vencida” puxa mais para o carmim para não se confundir com o destaque).
- O quadro de teste em Configurações mostra 9 opções; Terra e cerrado continua o padrão.

## 0.7.1 · 01/12/2026 · Terra e cerrado e paletas sem azul

Feita a partir da escolha de 01/12: Terra e cerrado como paleta, mas com mais opções que não sejam azuis para comparar.

- Terra e cerrado passa a ser a paleta padrão de todos, no claro e no escuro.
- 4 paletas novas sem azul, com claro e escuro: Café e palha, Oliva e cana, Vinho e areia e Mostarda e grafite. Contraste conferido e o mesmo trio de cores de situação, validado para daltonismo.
- O quadro de teste em Configurações mostra só Terra e cerrado e as 4 novas; as azuis saem do quadro (quem já tinha escolhido uma delas continua com ela até trocar).

## 0.7.0 · 01/12/2026 · paletas, ícones de tema e notificações

Aprovada por inteiro em 01/12/2026 (itens 94 a 97; o item 94 foi marcado como reprovado por engano). A paleta definitiva ainda vai ser escolhida.

Feita a partir do pedido de 01/12: mais sugestões de paleta no claro e no escuro, ícones de sol e lua no tema, e um sino de notificações para as atividades que ficam em aberto e outros avisos. Respostas: seletor de paletas em Configurações para testar; notificações iguais para todos por enquanto (a separação por perfil fica para depois).

- 4 paletas novas, cada uma com claro e escuro: Água e folha, Terra e cerrado, Céu limpo e Grafite e lima. A atual (Noite de campo) continua como padrão. Contraste conferido (texto 7:1, textos menores e botões 4,5:1) e cores de situação (em dia, próxima, vencida) conferidas para daltonismo.
- Configurações: quadro "Paleta de cores · teste", que vale só no aparelho, até a escolha da paleta definitiva.
- Tema com ícones: lua (escuro), sol (claro) e meio círculo (auto). No celular, só os ícones.
- Sino de notificações no topo, com número de avisos. Em andamento: avaliação de uniformidade, inspeção e conferências de bocais (abertas ou só no aparelho), com Continuar e Cancelar. Pendências: bocais a trocar, tarefas da cartilha vencidas e próximas, horímetros desatualizados, apontamentos de irrigação para conferir (últimos 30 dias), mês fechado sem arquivar (editores) e pendências de checklist. Cada aviso leva à tela certa, some quando o assunto é resolvido e pode ser dispensado por hoje.
- Saem das telas as faixas "Avaliação em andamento / Inspeção em andamento · Continuar".
- Teste tools/testes/t_notificacoes.js; t_checklist.js passa a continuar a inspeção pelo sino.

## 0.6.2 · 01/12/2026 · histórico de conferências

Aprovada por inteiro em 01/12/2026 (itens 91 a 93).

Feita a partir do pedido de 01/12: deve ficar um histórico de todas as conferências realizadas. Respostas: só o dono (Administrador) pode excluir uma conferência; o gráfico de evolução entra.

- Aba Aspersores: quadro "Histórico de conferências" com todos os pivôs, da mais recente para a mais antiga, com filtro por pivô e período, média de % OK e Excel (abas Conferências e Diferenças, com quem trocou e quando). Tocar na linha abre a conferência.
- Nenhuma conferência se perde: "Excluir" só aparece para o dono do app. Conferência aberta pode ser cancelada; fica no histórico como "Cancelada", com data e quem cancelou, e sai das trocas pendentes.
- Cada troca mostra quem trocou e quando ("Trocado 30/11" e o nome), na tela e no Excel. O botão da tabela de diferenças passa a se chamar "Marcar trocado".
- Gráfico de evolução do % OK nas conferências finalizadas de cada pivô.
- Tabela do pivô ganha a coluna "Trocadas".

## 0.6.1 · 01/12/2026 · trocas pendentes

Aprovada por inteiro em 01/12/2026 (itens 88 a 90).

Feita a partir do pedido de 01/12: um resumo só com os bocais que ainda faltam trocar (bocal errado e sem bocal), com o vão e a saída do vão.

- Resultado da conferência: quadro "Falta trocar" só com o que ainda não foi trocado, por vão, do centro para a ponta. Cada linha tem a saída do vão e a contada do centro, o bocal a colocar e o que estava, e o botão "Marcar trocado". No topo fica o que levar para o campo, por bocal. Substitui o antigo quadro "O que trocar"; a tabela "Saídas diferentes da carta" continua.
- Folha de troca em PDF, por vão, com caixinha para riscar e campo "Trocado por / Data"; botão "Copiar texto para WhatsApp".
- Aba Aspersores: quadro geral "Trocas pendentes" com todos os pivôs; tocar no pivô abre a lista dele.
- End Spray (bocal 32) aparece como "End Spray" no lugar da cor.
- Teste t_irrigacao.js: "ontem" passa a ser hoje no dia 1º do mês, para ficar no mês atual.

## 0.6.0 · 30/11/2026 · conferência de bocais e mapas dos pivôs 09 e 10

Aprovada por inteiro em 30/11/2026 (itens 82 a 87; torres do pivô 03 conforme as fotos da carta anotada em campo, numeração da carta mantida).

Feita a partir do resumo de 30/11 e das respostas: confere só o bocal (sem regulador), pode ser feita em partes mas o ideal é terminar no dia, e a troca é feita na hora ou no mesmo dia (nada vira pendência).

- Mapas de aspersores dos pivôs 09 (SB-ARS-152-26, FT41585, 397,36 m, 7 lances) e 10 (SB-ARS-151-26, FT45207, 272,49 m, 4 lances e canhão R55 #90 azul). Bocais conferidos com a lista de materiais das cartas (162 e 107, contando a saída dupla da ponta).
- Aba Aspersores: quadro "Conferência de bocais" com botão "Conferir bocais" e histórico por pivô; a consulta continua igual.
- Conferência no campo vão por vão: cada saída mostra o bocal da carta; OK ou Diferente (bocal que estava ou sem bocal, observação, "já troquei"); "Vão todo OK"; contagem por vão.
- Rascunho guardado no aparelho; salvar parcial e continuar depois; aviso de conferência aberta desde outro dia; finalizar pede responsável.
- Resultado: % OK, o que trocar (quantidade por bocal), saídas diferentes com o esperado e o encontrado, "Marcar corrigido", anéis no desenho do pivô, PDF e Excel.
- Pivô 03: torres 3, 4 e 5 movidas conforme a conferência em campo de 30/11 (saídas 76 a 78, 100 a 102 e 124 a 126 antes da torre seguinte; torre 6 continua depois da 147). Vãos 3 a 5 com 24 saídas; o vão curto passa a ser o 6.
- Nova coleção conferencias (operador grava; mapa continua só para dono e editores).
- Teste tools/testes/t_conferencia.js.

## 0.5.2 · 27/11/2026 · arquivar apontamentos por mês

Aprovada por inteiro (item 81).

- Em Apontamentos, dono e editores veem os meses fechados com apontamentos avulsos e o botão "Arquivar" (com confirmação), usado quando quiserem.
- Arquivar junta os apontamentos do mês num registro só (irr_arq), como os importados da planilha; a base passa a guardar 1 registro por mês em vez de cerca de 600.
- Relatórios, totais e Excel não mudam; depois de arquivados, só dono e editores corrigem.
- Um apontamento nunca conta duas vezes, mesmo se a limpeza dos avulsos for interrompida.

## 0.5.1 · 26/11/2026 · consumo pelo hidrômetro

Aprovada por inteiro (itens 78 a 80); limite de 5 vezes mantido. Respostas às perguntas da aprovação da 0.5.0 (itens 71, 72 e 75).

- Consumo de água pelo hidrômetro, (final − inicial) × 10, nos pivôs 01 a 04, e final − inicial no RU35 (sem × 10). Nos pivôs 05, 06, 09 e 10, que não têm hidrômetro, lâmina aplicada × área do talhão × 10.
- Em pivô com hidrômetro, se faltar leitura ou a leitura for absurda (mais de 5 vezes ou menos de 1/5 da lâmina, provável erro de digitação), o consumo sai provisório pela lâmina e o apontamento fica em "Para conferir".
- O consumo é calculado pelo app a partir da lâmina, da área e das leituras, também nos apontamentos importados; os do RU35 sem lâmina passam a usar o hidrômetro e nada fica fora dos totais.
- "Tem hidrômetro de irrigação" no cadastro do pivô.
- Área de cada apontamento guardada: o pivô 10 com 12 ha vale de 24/11 em diante; os anteriores mantêm 6 ha, inclusive ao editar.
- Relatório "Hidrômetro × lâmina" só com os pivôs que têm hidrômetro; Excel dos apontamentos com a base do consumo.
- Mensagens do WhatsApp: a leitura já aceita maiúsculas e minúsculas.

## 0.5.0 · 26/11/2026 · irrigação aplicada

Feita a partir das planilhas "Consumo de água irrigação - Limoeiro 1" (BD Volume e TDin Volume) e "Controle de lâminas aplicadas", com as decisões de 26/11.

- Aba Irrigação com Lançar, Apontamentos e Relatórios.
- Lançar, pensado para o analista no escritório: colar as mensagens do grupo do WhatsApp ("Informação irrigação pivô…") e o app monta as linhas; também lança direto na tabela. Confere talhão do pivô, pivô em operação, data, lâmina e repetição antes de salvar; a lista fica salva no computador até salvar.
- Consumo oficial = lâmina apontada × área do talhão × 10. O hidrômetro (final − inicial) × 10 nos pivôs e × 1 no RU35 fica só para comparar; leitura fora de metade a o dobro da lâmina é marcada como suspeita.
- Casa de bomba, sistema e semana (segunda a domingo) saem do pivô e da data. RU35 (gotejo) na CBR05.
- Apontamentos com filtro, edição e exclusão, e Excel no mesmo modelo do controle.
- Relatórios com gráfico, tabela e Excel: consumo mensal total (como a TDin), por pivô, por casa de bomba, semanal e lâmina × hidrômetro.
- Histórico: BD Volume de 01/01/2023 a 31/08/2026 (e, depois, os sistemas fora do controle) e os 1.674 apontamentos do controle de 01/09 a 24/11/2026. Totais de 2023, 2024 e 2025 iguais à TDin.
- Correções na importação: "pivô 8" em 14/10 entrou como pivô 6 (JD08); RU35 de setembro recalculado pela lâmina (o hidrômetro dava cerca de 10 vezes mais); 9 apontamentos do RU35 sem lâmina ficam "a corrigir", fora dos totais.
- Pivô 10 com 2 talhões de 12 ha (RU58 e RU59); áreas dos talhões e casa de bomba editáveis em Pivôs → Editar.
- Painel do pivô no mapa mostra o último apontamento e o consumo do mês.
- Menu do celular com 8 abas cabendo na tela.

## 0.4.1 · 26/11/2026 · atualização semanal dos horímetros

Aprovada por inteiro (itens 65 a 67). Pedido no comentário do ITEM 56: enquanto não há integração com a plataforma dos pivôs, um analista atualiza todos os horímetros uma vez por semana.

- Botão "Atualizar horímetros" na aba Pivôs: uma tela com todos os pivôs em operação, a data e quem atualizou; cada valor preenchido vira uma leitura e pivô em branco fica como está.
- Confere cada valor na hora: recusa valor menor que a leitura anterior, mostra as horas e o ritmo por dia, e pede confirmação quando passa de 24 h por dia; mesmo valor na mesma data não duplica.
- Quadro "Horímetros" no topo da aba Pivôs: horímetro, data da atualização, há quantos dias e quem atualizou, mais a última atualização geral. Em amarelo o pivô sem atualização há mais de 7 dias (ajustável em Configurações).
- Data da atualização junto do horímetro no painel do mapa e na Cartilha; coluna "Lançado por" nas leituras e campo de nome no lançamento de um pivô.

## 0.4.0 · 26/11/2026 · cartilha de manutenção

Aprovada por inteiro (itens 55 a 64). Feita sobre o "Plano de manutenção dos PCs" (periodicidades, óleos, pneus) e o "Plano de Manutenção Preventiva Valley" (itens que faltavam, pivô ligado, histórico de ocorrências), com os ajustes pedidos em 26/11.

- Aba Cartilha com 40 tarefas: 31 do pivô (torre central, redutores, rodas e torres, lances e balanço, elétrica) e 9 da casa de bomba.
- Periodicidades: 1.000 h (só horas), trimestral e anual (só calendário) e troca de óleo em 2.000 h ou anual, o que vier primeiro. O semestral do plano virou anual; nenhuma periodicidade da Valley foi usada.
- Pivotflex e junta rotativa como tarefas separadas; nível de óleo dos redutores e aterramento (que saíram do checklist) entraram aqui; aterramento pede a resistência medida (Ω).
- Situação de cada tarefa (Em dia, Próxima, Vencida, Sem registro) por pivô e numa tabela tarefas × pivôs.
- Registrar manutenção no celular: data, horímetro (vira leitura quando é novo), tarefas feitas, valor medido, verificado por, observação e até 3 fotos; também sem sinal.
- Ocorrências e peças substituídas, com quantidade, custo e total por pivô.
- A cor do pivô no mapa passa a ser a pior situação entre as tarefas da Cartilha. Saíram o contador único de 2.000 h e a opção "Preventiva realizada" do horímetro.
- Painel do pivô e tabela de pivôs mostram vencidas, próximas e as tarefas mais urgentes.
- Tarefas editáveis em Configurações (dono e editores).
- PDF da cartilha para imprimir, com caixa "Feito" e campos de horímetro, data e verificado por; Excel com plano, situação por pivô, registros e ocorrências.

## 0.3.2 · 26/11/2026 · limite de 50 coletores

Respostas à aprovação da 0.3.1: itens 51 e 53 aprovados; 52 reprovado com o pedido de aumentar o limite para 50 coletores.

- Limite de coletores por avaliação passou de 30 para 50. Acima de 50 o app avisa e sugere o espaçamento que cobre o pivô com 50.
- Distâncias com casa decimal (espaçamento quebrado, como 7,4 m) aparecem com vírgula na coleta, no gráfico, na leitura do resultado, no PDF e no Excel.
- PDF repete o cabeçalho da tabela de coletores quando ela passa para outra página.

## 0.3.1 · 26/11/2026 · coletores calculados na uniformidade

Pedido de 26/11 sobre o passo 2 da avaliação de uniformidade (itens 51 a 53).

- O número de coletores é calculado pelo comprimento do pivô, pela distância do 1º coletor e pela distância entre coletores (as duas continuam editáveis), com o último coletor a pelo menos 5 m do fim do pivô.
- Mantido o limite de 30 coletores; quando caberiam mais, o app avisa e sugere o espaçamento que cobre o pivô com 30.
- Comprimento vem da carta Senninger (pivôs 01 a 06) ou do novo campo em Pivôs → Editar; sem comprimento, o app pede o número de coletores como antes.
- Margem até o fim do pivô configurável em Configurações (padrão 5 m).
- Avaliação guarda o comprimento do pivô; Dados da avaliação e Excel mostram a distância do último coletor até o fim.

## 0.3.0 · 25/11/2026 · mapa de aspersores

Aprovada por inteiro (itens 41 a 50).

- Aba Aspersores, só de consulta: bocal (nº e mm), cor, regulador e emissor de cada saída, para os pivôs 01 a 06.
- Busca principal por vão e saída do vão (como a folha de instalação), com "Vão 3 · Saída 13" em destaque; também pela saída contando do centro ou pelo nº do aspersor.
- Saídas tampadas, balanço, desenho do pivô, lista por vão e quantidade de cada bocal.
- Correção de uma saída por dono e editores, guardando a carta original.
- Dados extraídos das cartas Senninger e conferidos com a lista de materiais e a folha de instalação de cada uma.
- Botão Aspersores no painel do pivô.

## 0.2.1 · 24/11/2026 · ajustes do checklist

Respostas à aprovação da 0.2.0: itens 18 a 20, 22 a 26 e 28 a 34 aprovados; 21, 27 e 35 reprovados.

- Item da válvula: "Verificar funcionamento da válvula de limpeza".
- Percentímetro saiu; só a pressão na base pede valor.
- Horímetro saiu da inspeção. O Checklist mostra a última leitura do pivô até a data da inspeção; a fonte das leituras (plataforma de gerenciamento de irrigação) ainda será definida.
- Lembrete de pivô sem leitura há mais de 7 dias retirado.

## 0.2.0 · 24/11/2026 · checklist

Feita sobre a inspeção de pivô central da Mitti, com os ajustes pedidos em 24/11.

- Aba Checklist e inspeção no celular: 14 itens rápidos e visuais em 4 seções, Conforme / Não conforme / N/A, valor medido na pressão da base e no percentímetro.
- Saíram da lista da Mitti: nível de óleo dos redutores e aterramento (vão para a Cartilha), pressão na ponta (fica na Uniformidade), filtros de linha e parada automática. Rodeiros viraram trilhos; canhão final virou válvula de limpeza. Entrou: juntas, cardans e motorredutores.
- Não conforme pede descrição, até 3 fotos, ação e prazo, e abre uma pendência do pivô, resolvida pela aba Checklist.
- 4 itens críticos; com crítico não conforme o app sugere "inapto" e pede justificativa para "apto".
- Resultado sem contar N/A.
- Números com ponto de milhar ("2.968") são lidos como 2.968.
- Mapa marca "⚠ INAPTO"; painel e tabela de pivôs mostram a última inspeção e as pendências.
- PDF e Excel da inspeção.
- Itens do checklist editáveis em Configurações (dono e editores).
- Excluir só aparece para dono e editores; lembrete de pivô sem leitura do horímetro há mais de 7 dias.

## 0.1.0 · 23/11/2026 · etapa 1

Primeira versão funcional, aprovada por inteiro.

- Mapa das áreas RU e JD com pivôs e talhões clicáveis, cor pela situação da preventiva e ajuste de posição, raio e giro.
- Cadastro de pivôs (1 a 6, 9 e 10; os pivôs 7 e 8 entram quando começarem a operar).
- Horímetro e preventiva: lançamento, "Preventiva realizada", status Em dia, Próxima e Vencida, data prevista da próxima.
- Avaliação de uniformidade no celular em 4 passos, até 30 coletores, distância somada por coletor, foto do frasco, coletor perdido, rascunho salvo no aparelho e envio posterior sem sinal.
- Horário, pressão final do pivô, vento (aviso acima de 4,5 m/s) e velocidade da última torre em cada avaliação.
- Assinatura do responsável com o dedo.
- CUC de Heermann e Hein, Christiansen simples, CUD ponderado, coeficiente de variação e faixa de ±15% sobre a lâmina recomendada.
- Aba Uniformidade com resultados, gráficos, histórico e leitura do resultado.
- Exportação em PDF e Excel.
- Modo escuro, claro e automático.
