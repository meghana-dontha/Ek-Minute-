FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY app/ ./app/
ENV PORT=3000 HOST=0.0.0.0
EXPOSE 3000

# Health check: verify Ek Minute Node server is serving the app on IPv4 loopback
HEALTHCHECK --interval=5s --timeout=5s --start-period=3s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/ | grep -qi "ek minute" || exit 1

CMD ["node", "server.js"]
