# Alterações

Lista acumulada de todas as versões, da mais nova para a mais antiga.

## 1.0.0 — primeira versão
**Geral**
- App novo no modelo do PWA Dependência de Campo: Dia, Semana e Mês, data navegável (‹ ›, calendário, arrastar o cartão, setas do teclado) e filtros de CO, Rede, Produto e Tipo de OS que valem para o app inteiro.
- Dados por `data.zip`, porque o envio pelo GitHub aceita só até 25 MB. Se o arquivo vier com erro ou sem internet, o app mostra os últimos dados válidos guardados no aparelho.
- Faixa "Dados atualizados" com o detalhe da base e os avisos (inclui aviso quando o log do MagicTool de um dia parece não ter sido carregado).
- Botão para compartilhar a imagem da página e prévia com imagem ao compartilhar o link.

**Painel**
- Acionamentos do CO separados em Devido, Indevido, Improdutivo e Indefinido, com o gráfico por período (pedido: acompanhar os acionamentos).
- % Indevido e Resolutividade com situação pela mediana dos demais períodos (pedido: resolutividade e progresso diário, semanal e mensal).
- Comparação por grupo (CO, Produto, Rede, Tipo de OS) e tabela de períodos.

**MagicTool**
- Usabilidade só nos fluxos elegíveis, como o técnico usou a ferramenta e usabilidade por funcionalidade (pedido: o técnico deve tentar a ferramenta antes de acionar o CO).
- Cartão "Quem define o acionamento": regra do MagicTool nos elegíveis × classificação do atendente nos fluxos Sem Funcionalidade.

**Fluxos**
- Desvios: fluxos Defeito › Problema › Solução que subiram ou caíram em relação à mediana (pedido: mostrar as variações para achar possíveis desvios).
- Árvore Defeito › Problema › Solução com participação, mediana, resolutividade e % indevido, e evolução de cada fluxo.
