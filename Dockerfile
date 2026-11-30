FROM nginx:alpine

# Copy custom nginx config and app files
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY app/ /usr/share/nginx/html/

EXPOSE 3000

# Health check: verify nginx is serving the app
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/ | grep -q "ek minute" || exit 1
