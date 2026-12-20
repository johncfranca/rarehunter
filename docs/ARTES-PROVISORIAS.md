# Artes provisórias de Forbidden Memories

O Rare Hunter tenta primeiro carregar a arte própria hospedada em `imagens/cartas/`. Para cartas originais de Forbidden Memories (IDs 1–722) sem arte local, a biblioteca, o modal de detalhes e a tela de duelo usam uma imagem provisória remota.

## Fonte de fallback

- Repositório: https://github.com/hzrqftr/yugioh-forbiddenmemories
- Imagens: https://raw.githubusercontent.com/hzrqftr/yugioh-forbiddenmemories/main/images/NNN.webp
- Mapeamento: ID da carta convertido para três dígitos (ex.: ID 1 → `001.webp`).
- Cobertura conferida: 722/722 arquivos de imagem presentes na fonte consultada.

A documentação da fonte informa que 618 imagens são artes de Forbidden Memories e 104 são imagens de outras impressões usadas como alternativa quando a arte original não estava disponível.

## Prioridade de carregamento

1. Arte local do Rare Hunter (PNG/JPG/JPEG/WebP).
2. Arte provisória remota de Forbidden Memories, somente para IDs 1–722.
3. Fallbacks já existentes, quando aplicáveis.
4. Placeholder da interface, sem imagem quebrada.

Quando uma arte definitiva for adicionada ao diretório local com o ID correto, ela será exibida antes da imagem provisória remota.

## Direitos e disponibilidade

As imagens são obras de terceiros; a licença do código ou dos dados do repositório de origem não transfere os direitos das artes. A documentação da fonte atribui as artes à Konami e recomenda observar os direitos/licenças aplicáveis. O fallback é carregado diretamente do repositório de origem, não copiado para este projeto. A disponibilidade depende do serviço externo e de sua permanência pública.

Fonte de dados e notas: https://github.com/hzrqftr/yugioh-forbiddenmemories/blob/main/DATASET.md
## Padrão obrigatório para novas artes locais

- Arte normal: usar o ID da carta com, no mínimo, quatro dígitos, preservando a extensão original. Exemplos: `0001.jpg`, `0035.webp`, `0723.png`, `1000.jpeg`.
- Diretório das artes normais: `imagens/cartas/`.
- Artes alternativas: manter o identificador de edição já adotado, sem zeros à esquerda, dentro de `imagens/cartas/alternativas/`. Exemplos: `374-ALT1.jpg`, `15-ALT1.jpg`.
- Não renomear IDs no cadastro mestre nem alterar os códigos das edições alternativas ao organizar os arquivos.
- O carregador `basededados/card-art.js` prioriza o nome com quatro dígitos e mantém compatibilidade de fallback para arquivos antigos.
