// Every explanation shown next to a number, plus the "Como os números são calculados" section.
// Both read from here so the short and the long versions never disagree.
//
// `more` points to the id of the METHOD item the "Saiba mais" link opens.

export const EXPLAIN = {
  avgCost: {
    title: "Preço médio",
    text: "Custo médio do BTC que você ainda tem. Vendas não mudam o preço médio; só tiram BTC dele.",
    more: "custo-medio",
  },
  invested: {
    title: "Total investido",
    text: "Quanto custou o BTC que você tem hoje. O \"total que você já comprou\", logo abaixo, soma todas as compras, inclusive o que já foi vendido.",
    more: "custo-medio",
  },
  txPrice: {
    title: "Preço em cada transação",
    text: "Quando o extrato traz o valor em reais (Bipa), usamos esse valor, com as taxas. Quando não traz (Binance), usamos o preço médio negociado na Binance na hora da transação; aí spread e taxas não entram, e o custo real tende a ser um pouco maior.",
    more: "precos",
  },
  filePrice: {
    title: "Valor do extrato",
    text: "Valor em reais informado pela {exchange} no extrato, com as taxas. O preço é esse valor dividido pela quantidade de BTC.",
    more: "precos",
  },
  dayPrice: {
    title: "Preço do dia",
    text: "Ninguém negociou BTC nessa moeda nessa hora; usamos o preço médio do dia.",
    more: "precos",
  },
  lastPrice: {
    title: "Preço mais recente",
    text: "Transação mais nova que o nosso arquivo de preços; usamos o preço mais recente que temos.",
    more: "precos",
  },
  valueNow: {
    title: "Valor hoje",
    text: "Preço de {date} às {time} (último fechamento disponível). O arquivo de preços é atualizado uma vez por dia.",
    more: "precos",
  },
  deposit: {
    title: "Depósito",
    text: "Contamos como uma compra ao preço da hora. Se esse BTC voltou da sua própria carteira, marque a caixa para não mudar seu custo.",
    more: "depositos",
  },
  wallet: {
    title: "Na sua carteira",
    text: "Soma dos saques. Considera que você não moveu esse BTC desde então. Quando o extrato informa a taxa de rede (Bipa), ela fica de fora; quando não informa (Binance), ela está incluída.",
    more: "saques",
  },
  cycle: {
    title: "Desde a última venda",
    text: "Mostra só a rodada atual: o que sobrou da última venda, pelo custo médio daquele momento, mais o que você comprou depois.",
    more: "ciclos",
  },
  cycleLeft: {
    title: "O que sobrou da venda",
    text: "BTC que você não vendeu, pelo custo médio do dia da venda.",
    more: "ciclos",
  },
  usdOnly: {
    title: "Só em dólar",
    text: "Seu histórico começa antes de 13/10/2020, quando a Binance passou a negociar BTC em reais. Para não misturar moedas, tudo é mostrado em dólar.",
    more: "moedas",
  },
  noSale: {
    title: "Sem vendas",
    text: "Você ainda não vendeu BTC, então todo o histórico já é o ciclo atual.",
    more: "ciclos",
  },
  realized: {
    title: "Já embolsado em vendas",
    text: "Lucro (ou prejuízo) que você já realizou ao vender: a diferença entre o preço de venda e o seu custo médio, somada em todas as vendas.",
    more: "custo-medio",
  },
  unrealized: {
    title: "Se vendesse hoje",
    text: "Quanto o BTC que você tem vale hoje, menos quanto ele custou. É o lucro (ou prejuízo) \"não realizado\": só vira dinheiro se você vender.",
    more: "custo-medio",
  },
};

/** Explanation text with {placeholders} filled in. */
export function explain(key, vars = {}) {
  const entry = EXPLAIN[key];
  if (!entry) throw new Error(`Unknown explanation: ${key}`);
  return entry.text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
}

/** The long version, in the order it appears on the page. */
export const METHOD = [
  {
    id: "precos",
    title: "De onde vem o preço de cada transação",
    paragraphs: [
      "O extrato da Bipa traz quanto você pagou em cada compra e quanto recebeu em cada venda, em reais e com as taxas. Nesses casos usamos o valor do extrato, marcado como \"extrato\" na tabela de transações.",
      "O arquivo da Binance traz só a quantidade de BTC de cada operação, não quanto você pagou. Aí estimamos o valor pelo preço de mercado no momento da transação: o preço médio ponderado por volume (VWAP) da hora no par BTC/BRL da Binance (ou BTC/USDT, em dólar). É o preço médio que as pessoas realmente pagaram naquela hora. Quando ninguém negociou naquela hora, o que acontecia às vezes em reais em 2020 e 2021, usamos o preço médio do dia.",
      "Nas operações estimadas, spread e taxas não entram, então o seu custo real tende a ser um pouco maior que o mostrado. Depósitos, e qualquer valor em dólar, também usam o preço de mercado.",
      "Os preços vêm de um arquivo que o próprio site serve, atualizado uma vez por dia. Todo mundo baixa o mesmo arquivo inteiro, então ninguém fica sabendo quais datas importam para você. O \"valor hoje\" usa o último preço desse arquivo.",
    ],
  },
  {
    id: "custo-medio",
    title: "Preço médio, investido e lucro",
    paragraphs: [
      "Usamos o método do custo médio. Cada compra soma o BTC e o quanto ele custou. O preço médio é o custo total dividido pelo BTC que você tem.",
      "Uma venda tira BTC pelo preço médio daquele momento, então o preço médio não muda. A diferença entre o valor da venda e esse custo é o lucro (ou prejuízo) realizado.",
      "Total investido é o custo do BTC que você tem hoje. \"Total que você já comprou\" soma todas as compras, inclusive o BTC que você já vendeu. \"Se vendesse hoje\" (lucro não realizado) é o valor hoje menos o total investido; \"já embolsado em vendas\" (lucro realizado) soma o resultado de cada venda.",
      "Na Binance, contam como compra \"Buy Crypto With Fiat\" e \"Binance Convert\" que adiciona BTC; contam como venda \"Sell Crypto to Fiat\" e \"Binance Convert\" que tira BTC. Na Bipa, \"COMPRA\" e \"VENDA\".",
    ],
  },
  {
    id: "saques",
    title: "Saques para a sua carteira",
    paragraphs: [
      "Um saque (\"Withdraw\" na Binance; \"SAQUE\" ou \"ENVIO_ONCHAIN\" na Bipa) só muda o BTC de lugar: sai da corretora e vai para \"Na sua carteira\". O seu saldo total de BTC e o custo não mudam.",
      "Na Binance, o valor em \"Na sua carteira\" é a soma dos saques com a taxa de rede incluída, então chegou um pouco menos. A Bipa informa a taxa de rede de cada envio: ela aparece como \"Taxa de rede\", sai do seu saldo de BTC e o custo continua o mesmo, então o preço médio sobe um pouquinho.",
      "Consideramos que você não moveu o BTC da sua carteira desde então.",
    ],
  },
  {
    id: "depositos",
    title: "Depósitos",
    paragraphs: [
      "Um depósito de BTC na corretora pode ser BTC novo (comprado em outro lugar, recebido de alguém) ou BTC que voltou da sua própria carteira. O arquivo não diz qual dos dois.",
      "Por padrão contamos o depósito como uma compra ao preço da hora. Na tabela de transações, você pode marcar \"voltou da minha carteira\": aí o depósito só move BTC de \"Na sua carteira\" de volta para a corretora, sem mudar o custo. Essa marcação fica só nesta página e some quando você fecha a aba.",
    ],
  },
  {
    id: "ciclos",
    title: "Ciclo atual e ciclos anteriores",
    paragraphs: [
      "\"Desde a última venda\" mostra a rodada atual: o BTC que sobrou da última venda, pelo custo médio daquele momento, mais o que você comprou depois. As duas partes somam todo o seu BTC, com o mesmo preço médio da visão geral.",
      "O lucro realizado e as compras de antes da venda ficam de fora dessa visão. Saques não contam como venda.",
      "Em \"Ciclos anteriores\", cada venda vira uma linha: o período desde a venda anterior, quanto BTC você comprou e a que preço médio, quanto vendeu, por quanto e o lucro de cada rodada.",
    ],
  },
  {
    id: "moedas",
    title: "Reais e dólares",
    paragraphs: [
      "Os preços de mercado vêm da Binance, que negocia BTC em reais desde 13/10/2020 e em dólar (USDT) desde 17/08/2017. Se o seu histórico tem transações anteriores a 13/10/2020 sem valor em reais no extrato, não existe preço em reais para elas, e todo o painel passa a ser mostrado em dólar. Não misturamos as duas moedas no mesmo custo médio.",
      "Em dólar, até as compras da Bipa usam o preço de mercado da hora, porque o extrato só traz o valor em reais.",
      "Transações anteriores a 17/08/2017 ficam sem preço: entram só na quantidade de BTC e aparecem num aviso.",
    ],
  },
];
