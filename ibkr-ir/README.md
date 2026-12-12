# IBKR para IRPF

Ferramenta gratuita que lê o **Activity Statement** (extrato de atividades) da **Interactive Brokers** e gera um relatório com os valores para a declaração do **IRPF**: Bens e Direitos, dividendos, ganho de capital e avisos sobre DARF, GCAP e CBE.

**Use em: https://invistaempaz.joaovictornsv.dev/ibkr-ir**

> Ferramenta não oficial, sem ligação com a Interactive Brokers. **Não é assessoria fiscal** — confira tudo com um contador antes de enviar a declaração.

---

## Como usar

1. **Exporte o extrato da IBKR**: no Client Portal, *Performance & Reports → Statements → Activity*, período de 1º de janeiro a 31 de dezembro, formato **CSV** (não use o "Transactions" nem o PDF). O passo a passo completo está no site.
2. **Abra a página de geração** e envie o extrato. O ano é preenchido sozinho.
3. **Diga como obter os valores do ano anterior**: envie o `irpf-ANO.json` do ano passado, marque que abriu a conta neste ano, ou envie também o extrato do ano anterior.
4. Clique em **Gerar relatório**.
5. **Baixe e guarde os dois arquivos**:
   - `irpf-ANO.html` — o relatório, com botões para copiar os valores no programa do IRPF;
   - `irpf-ANO.json` — **guarde**: no ano que vem você envia este arquivo para preencher os valores do ano anterior.

O site não guarda nada (não há conta nem histórico). Por isso, mantenha uma pasta sua com o extrato, o relatório e o `.json` de cada ano — no computador ou no seu armazenamento em nuvem:

```text
IRPF/
├── 2025/
│   ├── extrato-ibkr-2025.csv
│   ├── irpf-2025.html
│   └── irpf-2025.json   ← envie ao gerar o relatório de 2026
└── 2026/
    └── ...
```

---

## O que a ferramenta não cobre

Feita para ações e ETFs negociados em dólar. Opções, desdobramentos/grupamentos (eventos corporativos), compras, vendas ou dividendos em outras moedas e vendas de ações compradas antes do período do extrato não são calculados corretamente — quando o extrato tem algum desses casos, o relatório mostra um aviso no início listando os ativos afetados.

---

## Privacidade

- O extrato é lido **pelo seu navegador** e **não é enviado** para nenhum servidor.
- A única busca na internet são as cotações do dólar (**PTAX**), no site do Banco Central.
- Não há login, cookies de rastreamento nem armazenamento no navegador.
- Não compartilhe publicamente o extrato, o relatório nem o `.json`: eles têm dados da sua conta.

---

## Problemas comuns

| Problema | O que fazer |
| -------- | ----------- |
| Erro ao ler o arquivo | Confira se exportou o **Activity Statement** (não o "Transactions") em **CSV** (não PDF). |
| Valores provisórios | O extrato não cobre o ano inteiro. Exporte de novo em janeiro, de 1º/jan a 31/dez. |
| Valores do ano anterior zerados | Gere de novo enviando o `irpf-ANO.json` do ano passado ou o extrato do ano anterior. |
| Erro ao buscar a PTAX | A página precisa de internet para consultar o Banco Central. Tente de novo em alguns minutos. |

Algo não funcionou? Abra uma [issue no GitHub](https://github.com/joaovictornsv/ferramentas-invista-em-paz/issues) ou escreva para [hi@joaovictornsv.dev](mailto:hi@joaovictornsv.dev).

---

## Para desenvolvedores

Detalhes técnicos, testes e publicação: **[TECH_README.md](TECH_README.md)**
