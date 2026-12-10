# btc-view

Veja quanto você tem de bitcoin na Binance ou na Bipa, quanto pagou e quanto vale hoje, a partir do histórico de transações exportado da corretora. A corretora é detectada pelo formato do arquivo (dá para trocar no painel), e arquivos das duas podem ser enviados juntos.

O painel mostra:

- **Holding atual**, em BTC e sats, separado por corretora ("Na Binance", "Na Bipa") e "Na sua carteira" (soma dos saques).
- **Preço médio**, **total investido**, **total aportado** e **valor hoje**.
- **Lucro/prejuízo** não realizado, realizado e total.
- **Desde a última venda**: a rodada atual, com o que sobrou da última venda (pelo custo médio daquele momento) e o que você comprou depois. Abaixo, uma linha por venda nos ciclos anteriores.
- Gráfico do preço com cada compra marcada, gráfico de investido × valor de mercado e a tabela de transações.

## É seguro?

O arquivo é lido pelo seu navegador e não sai do seu computador. Não há conta, servidor de dados, cookies nem armazenamento: recarregar a página apaga tudo. A página só baixa o próprio código e um arquivo de preços que é igual para todo mundo. A política de segurança (CSP) bloqueia qualquer conexão com outros sites.

Dá para testar: abra o painel, desligue a internet e envie o arquivo. Os preços já foram baixados quando a página abriu, então tudo funciona offline.

## Como exportar da Binance

1. Na Binance, abra **Carteira → Histórico de transações** (*Wallet → Transaction History*).
2. Clique em **Exportar**, escolha **Histórico de transações** em CSV e o período desde a sua primeira compra de BTC.
3. Se a Binance limitar o período, exporte em partes. Envie todos os arquivos juntos: linhas repetidas contam uma vez só.

O nome do arquivo traz o fuso, como `(UTC-3)`; o painel usa esse fuso e permite trocar.

## Como exportar da Bipa

No app da Bipa, exporte o **extrato** em CSV com os meses desde a sua primeira compra de BTC. Os horários são de Brasília.

## Como os números são calculados

- **Bipa**: o extrato traz o valor em reais de cada compra (com a taxa) e de cada venda (líquido). Esses valores são usados direto. A taxa de rede dos envios sai do saldo de BTC sem mudar o custo.
- **Binance**: o arquivo traz só a quantidade de BTC. O valor de cada transação é estimado pelo **preço médio negociado na Binance naquela hora** (VWAP por hora, BTC/BRL ou BTC/USDT). Spread e taxas não entram, então o custo real tende a ser um pouco maior. Depósitos, e qualquer valor em dólar, também usam esse preço.
- **Custo médio**: compras somam BTC e custo; vendas tiram BTC pelo preço médio e geram lucro realizado.
- **Saques** só movem BTC para a sua carteira. **Depósitos** contam como compra, a não ser que você marque "voltou da minha carteira".
- Os preços de mercado vêm da Binance, que negocia BTC em reais desde 13/10/2020. Históricos que começam antes disso são mostrados inteiros em dólar.

Os valores são estimativas, não comprovantes, e não são recomendação de investimento. O btc-view não é afiliado à Binance nem à Bipa.

Licença MIT. Detalhes técnicos em [TECH_README.md](TECH_README.md).
