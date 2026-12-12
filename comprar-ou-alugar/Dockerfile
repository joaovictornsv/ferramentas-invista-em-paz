# Static site: one HTML page plus its icons and share image, served by nginx.
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html favicon.svg apple-touch-icon.png og.png /usr/share/nginx/html/
EXPOSE 8080
