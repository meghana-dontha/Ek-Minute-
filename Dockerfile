FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY app/ ./app/
EXPOSE 3000

# Health check: verify Ek Minute server is serving the app
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/ | grep -qi "ek minute" || exit 1

CMD ["node", "server.js"]
