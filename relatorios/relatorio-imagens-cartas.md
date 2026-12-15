# Relatório de identificação das imagens de cartas

- Repositório: `johncfranca/rarehunter`
- Branch analisada: `homolog`
- Commit-base analisado: `dbbe65657b0df4e8a0e8ae2c13a9848052eae8e8`
- Pasta: `imagens/cartas/`
- Cadastro mestre consultado: `basededados/cartamestre.json`

## Resumo da varredura

| Item | Quantidade |
|---|---:|
| Imagens encontradas na pasta | 211 |
| Arquivos cujo nome é um ID numérico | 128 |
| Arquivos numéricos cujo ID já existe no cadastro mestre | 115 |
| IDs numéricos sem registro correspondente no mestre | 13 |
| Arquivos com nome não numérico | 83 |
| Cadastro mestre | 725 cartas |
| Maior ID já utilizado no mestre | 1000 |

**Importante:** os 115 arquivos numéricos foram reconhecidos pelo ID presente no nome do arquivo, mas isso não significa que a arte foi comparada visualmente com a carta. O nome/ID do arquivo é uma referência de associação, não uma validação de integridade da imagem.

## Correspondências visuais de alta confiança

Estas imagens foram abertas e comparadas com o cadastro mestre usando arte, nome identificável e/ou atributos impressos:

| Arquivo | ID sugerido | Carta no cadastro mestre | Evidência |
|---|---:|---|---|
| `alternativo.jpeg` | 1 | Blue-eyes White Dragon | Arte alternativa de Dragão Branco de Olhos Azuis; 3000/2500. |
| `Castelo das Ilusões Sombrias.jpeg` | 83 | Castle of Dark Illusions | Nome e atributos 920/1930 coincidem. |
| `catapult.jpeg` | 89 | Catapult Turtle | Arte de tartaruga com catapulta e atributos 1000/2000 coincidem. |
| `Mago Negro (1).jpeg` | 35 | Dark Magician | Arte identificável do Mago Negro e atributos 2500/2100. |
| `Super Leão da Guerra.jpeg` | 356 | Super War-lion | Nome traduzido e atributos 2300/2100 coincidem. |
| `thundereee.jpeg` | 425 | Thunder Dragon | Arte de dragão elétrico e atributos 1600/1500 coincidem. |
| `Insetos Soldados do Céu.jpeg` | 478 | Insect Soldiers of the Sky | Nome e atributos 1000/800 coincidem. |
| `obelisk.jpeg` | 999 | Obelisk the Tormentor | Arte do Obelisco e atributos 4000/4000 coincidem. |
| `outro rá.jpeg` | 1000 | The Winged Dragon of Ra | Arte do Dragão Alado de Rá; valores exibidos como ?. |

Essas são **sugestões de associação**, não alterações já aplicadas no cadastro.

## Arquivos que exigem revisão de ID

### Nomes numéricos sem registro no mestre

- `1750.jpeg` — não existe ID 1750 no mestre; o número pode ser um dado de ATK ou nome temporário.
- `3774.jpg` — não existe ID 3774 no mestre; não tratar como ID sem confirmação.
- `723.jpeg` e `723.webp` — duas imagens diferentes para o mesmo número; ID 723 não existe no mestre.
- `724.jpeg` e `724.webp` — duas imagens diferentes para o mesmo número; ID 724 não existe no mestre.
- `725.jpeg` e `725.webp` — duas imagens diferentes para o mesmo número; ID 725 não existe no mestre.
- `726.webp`, `727.webp`, `728.webp`, `729.webp` e `730.webp` — IDs ainda sem registro no mestre.

O cadastro atual contém IDs 1–722 e 999–1000. O intervalo 723–998 está livre no arquivo mestre; não foi presumido que esses números devam ser reutilizados. Antes de criar registros, é necessário confirmar a regra de numeração do projeto.

### Possíveis artes alternativas ou cartas novas — confirmar

- `blue brilhante.jpeg`
- `blue caos.jpeg`
- `blue femea.jpeg`
- `blue max caos.jpeg`
- `blue twin.jpeg`
- `bola de rá.jpeg` — pode representar uma forma alternativa de Rá; confirmar antes de associar ao ID 1000.
- `Mago Negro (2).jpeg` — possível arte alternativa ou outra carta; não associada automaticamente.
- `copia mago negro.jpeg` — identidade ainda incerta.

### Outros arquivos não numéricos pendentes de identificação

- `2ab03052-e5e2-4ca9-ad57-6667e822de7f.jpeg`
- `9301f14b-89fb-4911-ba17-6a71dc229d2d.jpeg`
- `a45a9afc-1e34-409d-b2aa-022ee7cf232c.jpeg`
- `c81c23f4-f530-4b3a-b285-63e1a9ae8b14.jpeg`
- `f2e5141d-fe8e-4f02-878c-ce2f7e120bee.jpeg`
- `Anime (Dublagem) Yu-Gi-Oh! Cartões.jpeg`
- `Aprendiz do Mago Ilusionista.jpeg`
- `Aztekipede, o Guerreiro da Worm (Guerreiro das Vermes).jpeg`
- `Black Magician The Dragon Knight.jpeg`
- `Bug blindado de metal.jpeg`
- `Chica Maga Kiwi (Anime Style).jpeg`
- `Cyber Dragão.jpeg`
- `Dragão Felgrand.jpeg`
- `Dragão de Cinco Cabeças.jpeg`
- `Endymion, the M_ Magician.jpeg`
- `Enraged Muka Muka.jpeg`
- `Garota Maga Negra.jpeg`
- `Garota Maga das Trevas.jpeg`
- `Garota Mágica da Apple.jpeg`
- `Gogiga Gagagigo.jpeg`
- `Hundred-Footed Horror.jpeg`
- `Los Magos Oscuros.jpeg`
- `Maga baya.jpeg`
- `Maga limon.jpeg`
- `Magical Plant Mandragola.jpeg`
- `Mágico silencioso LV8.jpeg`
- `Palácio Brilhante.jpeg`
- `Santa Joana.jpeg`
- `Supremo Cavaleiro Mestre dos Dragões.jpeg`
- `Ultimate Obedient Fiend.jpeg`
- `Wingweaver.jpeg`
- `Yamata Dragon__Yamata Dragão.jpeg`
- `amr5.jpeg`
- `anciente.jpeg`
- `ancientee.jpeg`
- `arm10.jpeg`
- `boso.jpeg`
- `braaaboo.jpeg`
- `breaker.jpeg`
- `buster blader fusion.jpeg`
- `caos.jpeg`
- `cyber 2.jpeg`
- `cyber 3.jpeg`
- `cyber end.jpeg`
- `cyber twin.jpeg`
- `demonoo.jpeg`
- `download (10).jpeg`
- `dragoon.jpeg`
- `exploeddragon.jpeg`
- `gaia powe.jpeg`
- `guardna.jpeg`
- `harpie1.jpeg`
- `inseto brabo.jpeg`
- `macaco aço.jpeg`
- `magia neg.jpeg`
- `mil facas.jpeg`
- `outro.jpeg`
- `pedraantiga.jpeg`
- `predaplant fusi.jpeg`
- `quinteto.jpeg`
- `raibown.jpeg`
- `red eyes metal dark.jpeg`
- `thundereree  fusao.jpeg`
- `thunderererer.jpeg`
- `tyranno.jpeg`

## Arquivo especial

- `verso1.png` — verso de carta, não deve receber ID de carta do cadastro mestre.

## Próxima etapa recomendada

1. Revisar os arquivos pendentes com você, usando a arte e os dados visíveis.
2. Confirmar quais são cartas do conjunto original e quais são cartas adicionais.
3. Definir a sequência de IDs para as cartas novas. Não criar IDs por dedução do nome do arquivo.
4. Só depois preparar alterações em `cartamestre.json` e qualquer índice/manifesto de imagens.

**Estado desta entrega:** relatório criado; nenhum registro do cadastro mestre foi alterado e nenhuma imagem foi renomeada ou sobrescrita.


## Revisão visual adicional — lote 01

As imagens abaixo foram abertas e inspecionadas visualmente. Os dados impressos na própria imagem foram transcritos quando legíveis. Nenhuma associação foi gravada em `cartamestre.json`.

### Candidatas identificadas, ainda sem ID definitivo

| Arquivo | Identificação visual provável | Atributo / estrelas | ATK / DEF | Situação |
|---|---|---|---:|---|
| `blue brilhante.jpeg` | Blue-Eyes Shining Dragon (provável) | LIGHT / 10 | 3000 / 2500 | Confirmar nome e se é carta nova |
| `blue caos.jpeg` | Blue-Eyes Chaos MAX Dragon (provável) | DARK / 8 | 3000 / 0 | Confirmar nome |
| `blue femea.jpeg` | Dragão Branco de Olhos Azuis em arte feminina/variante (nome incerto) | LIGHT / 8 | 2500 / 2500 | Identificação pendente |
| `blue max caos.jpeg` | Variante de Blue-Eyes Chaos MAX / dragão de olhos azuis (nome incerto) | DARK / 8 | 4000 / 0 | Confirmar identidade; não duplicar sem validação |
| `blue twin.jpeg` | Blue-Eyes Twin Burst Dragon (provável) | LIGHT / 10 | 3000 / 2500 | Confirmar nome |
| `Mago Negro (2).jpeg` | Dark Magician — outra arte | DARK / 7 | 2500 / 2100 | Forte candidata a arte alternativa do ID 35 |
| `copia mago negro.jpeg` | Mago/feiticeiro sombrio não identificado | DARK / 7 | 2100 / 2500 | Não associar ao ID 35 sem confirmação |
| `bola de rá.jpeg` | The Winged Dragon of Ra — Sphere Mode (provável) | DIVINE / 10 | ? / ? | Provável forma alternativa/forma distinta do ID 1000; confirmar regra do jogo |

### Arquivos numéricos 723–725 — pares diferentes

Os pares de arquivos abaixo não são duplicatas idênticas; cada extensão contém uma arte diferente. O número no nome não é suficiente para concluir que já sejam IDs oficiais do jogo.

| Arquivo | Leitura visual | Situação |
|---|---|---|
| `723.jpeg` | Dragão vermelho, DIVINE, 10 estrelas, ATK/DEF exibidos como X000 | Carta não identificada; conferir se é criação customizada |
| `723.webp` | Dark Magician Girl, DARK, 6 estrelas, 2000/1700 | Identidade visual provável; nome/registro a confirmar |
| `724.jpeg` | Criatura/dragão azul, DIVINE, 10 estrelas, 4000/4000 | Carta não identificada; conferir se é criação customizada |
| `724.webp` | Guerreira com armadura e espadas, LIGHT, 4 estrelas, 1500/1600 | Carta não identificada |
| `725.jpeg` | Dragão dourado, DIVINE, 10 estrelas, texto/atributos ilegíveis | Carta não identificada |
| `725.webp` | Guerreiro de armadura dourada, LIGHT, 4 estrelas, 1600/1400 | Carta não identificada |

### Decisão de cadastro

- Não atribuir automaticamente os números 723, 724 e 725 a esses arquivos: há duas imagens diferentes para cada número.
- Não sobrescrever nem renomear arquivos.
- Manter as candidatas em revisão até confirmar nome, tipo e se são cartas novas, formas alternativas ou artes alternativas.
- Próximo lote visual: arquivos nomeados restantes, começando pelas artes de Cyber Dragon, Dragões, Magos e fusões.


## Cadastro inicial dos IDs 723–725

O usuário confirmou que as imagens antigas dos deuses foram substituídas e que os arquivos atuais correspondem a monstros novos. A branch `homolog` foi sincronizada com as três imagens atuais da `main`, mantendo apenas os arquivos WebP numerados.

Registros adicionados a `basededados/cartamestre.json`:

| ID | Nome cadastrado | Dados lidos da arte | Observação |
|---:|---|---|---|
| 723 | Dark Magician Girl | DARK, Nível 6, 2000/1700, Spellcaster | Identificação visual e atributos coincidem. |
| 724 | D.D. Warrior Lady | LIGHT, Nível 4, 1500/1600, Warrior | Nome provável pela arte e correspondência exata dos atributos; confirmar visualmente. |
| 725 | Golden Armor Warrior (provisional) | LIGHT, Nível 4, 1600/1400, Warrior | Nome provisório; identidade oficial ainda não confirmada. |

- Total do cadastro após inclusão: 728 registros.
- IDs 723, 724 e 725 aparecem uma única vez.
- Arquivos correspondentes: `imagens/cartas/723.webp`, `724.webp`, `725.webp`.
- Os registros usam `CardCode: "00000000"`, sem inventar códigos oficiais.
- Nenhuma fusão foi cadastrada para essas cartas.
- O nome do ID 725 permanece explicitamente provisório até identificação.

