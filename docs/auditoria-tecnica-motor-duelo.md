# Auditoria técnica — motor de duelo

**Branch:** homolog  
**Data:** 13/12/2026  
**Escopo:** leitura estática de `basededados/engine.js`, `basededados/effects.json`, `basededados/cartamestre.json` e integrações em `navegacao/duelo.html`.

## Inventário atual

- Cartas no mestre: 725.
- Magias (Type 20): 33.
- Armadilhas (Type 21): 10.
- Rituais (Type 22): 24.
- Equipamentos (Type 23): 34.
- Registros em `effects.json`: 35, sendo 34 efeitos `on_equip` e 1 efeito `on_attack`.
- Todos os 34 equipamentos possuem registro `on_equip`; não há chaves de efeitos apontando para IDs inexistentes.

## O que está implementado no código

### Equipamentos
- O motor identifica Type 23 como `EQUIP`.
- A interface permite selecionar Equipar e escolher um monstro próprio já no campo.
- O motor envia o equipamento da mão ao Cemitério.
- Existem ações para bônus de ATK/DEF, transformação em Máquina e cópias de Harpia.
- A interface diferencia animação de sucesso e falha e posterga a renderização da carta no Cemitério até o fim da animação.

**Ponto de atenção:** a compatibilidade depende das condições declaradas em `effects.json` ou de listas auxiliares no motor. É necessário validar carta por carta, especialmente efeitos com condições combinadas, e testar no navegador. A leitura estática não comprova execução visual correta.

### Magias, Armadilhas e Rituais
- O motor classifica Type 20, 21 e 22 separadamente.
- Magias podem ser setadas ou colocadas com modo `ACTIVATE`; o código atual apenas registra a ativação e coloca a carta na zona M/T.
- Armadilhas são forçadas para `SET`.
- Rituais são encaminhados para a zona M/T como cartas de suporte.

**Lacuna confirmada:** não existem registros desses 67 cards em `effects.json` (33 Magias + 10 Armadilhas + 24 Rituais). Na lógica examinada do motor, não foi encontrado um resolvedor geral para efeitos de Magia/Armadilha nem uma rotina de ativação de Armadilha; o turno do oponente executa invocação e combate simples. Rituais também não possuem, neste fluxo, validação de materiais ou invocação ritual.

## Próximas etapas recomendadas

1. Criar testes automatizados do motor para equipamentos: compatível, incompatível, bônus, transformação, Harpia e envio ao Cemitério.
2. Auditar a matriz de compatibilidade dos 34 equipamentos contra os 725 cards e conferir condições de atributo/tipo.
3. Definir um contrato de dados para efeitos de Magia, Armadilha e Ritual antes de cadastrar centenas de regras.
4. Implementar resolução de Magias e Armadilhas com janelas de ativação e prioridades apropriadas ao modo solo.
5. Implementar regras de Ritual com materiais, consumo e resultado.
6. Fazer testes de integração no navegador e só então promover alterações para `main`.

## Limitações desta auditoria

Esta é uma auditoria estática do código e dos dados disponíveis na branch `homolog`. Não representa teste de duelo no navegador, não confirma deploy do Cloudflare Pages e não altera regras do jogo. A branch de produção `main` permanece intocada por este relatório.
