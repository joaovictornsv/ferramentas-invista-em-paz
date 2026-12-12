# btc-view: product

## Who it's for

Brazilians who buy bitcoin on Binance or Bipa, usually in small recurring buys, and want a straight answer to three questions: how much BTC do I have, how much did I pay, and how much is it worth today. The exchanges' own screens don't show an average cost for BTC bought over years, and Binance's export has no BRL values.

## Promise

- Your file never leaves your browser. No account, no storage, no tracking.
- Numbers you can check: every rule that changes a number is explained right next to it, and the code is open.
- Honest about estimates: when the file has the BRL paid (Bipa), we use it; when it doesn't (Binance), costs come from market prices, not from what the exchange charged you.

## Scope (v1)

- Binance Transaction History CSV (Portuguese columns; the English export also works) and the Bipa statement CSV. The exchange is detected from the header and can be changed per file; files from both can be mixed.
- BRL by default, USD as an alternative; USD only when the history predates BTC/BRL on Binance.
- Overview and "since the last sale" views, previous cycles, two charts and the transaction table.

## Not in v1

Other exchanges, real BRL values typed by the user, tax reports, saving the panel offline, custom start dates.

## Tone

Plain Portuguese, short sentences, no jargon without explanation. Calm by default: info icons for rules, colored alerts only for real problems (wrong file, unrecognized operations, missing history).
