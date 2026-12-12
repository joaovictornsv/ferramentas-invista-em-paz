# One static site: the landing page at / and each tool under its own path.
FROM nginx:1.27-alpine
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/snippets/ /etc/nginx/snippets/
COPY site/ /usr/share/nginx/html/
COPY ibkr-ir/web/ /usr/share/nginx/html/ibkr-ir/
COPY btc-view/web/ /usr/share/nginx/html/btc-view/
COPY comprar-ou-alugar/index.html comprar-ou-alugar/favicon.svg comprar-ou-alugar/apple-touch-icon.png comprar-ou-alugar/og.png /usr/share/nginx/html/comprar-ou-alugar/
# estudos/_dados/ (the numbers behind the charts) stays out: .dockerignore drops it.
COPY estudos/ /usr/share/nginx/html/estudos/
COPY pdfs/ /usr/share/nginx/html/pdfs/
EXPOSE 8080
