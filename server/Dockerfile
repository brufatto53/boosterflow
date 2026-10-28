# Dockerfile para o Servidor de Licenciamento & Pagamentos Booster Flow
FROM node:22-alpine AS builder

WORKDIR /app

# Copiar manifests de dependências
COPY package.json package-lock.json ./
RUN npm ci

# Copiar arquivos de configuração TypeScript e código fonte
COPY tsconfig.json tsconfig.server.json tsconfig.electron.json ./
COPY server ./server
COPY electron ./electron

# Compilar o servidor TypeScript para JavaScript
RUN npm run build:server

# Estágio de Produção
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001
ENV DATA_DIR=/app/data

# Instalar utilitário curl para o healthcheck do docker
RUN apk add --no-cache curl

# Copiar apenas node_modules de produção e a compilação
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist-server ./dist-server

# Criar diretório de dados persistentes
RUN mkdir -p /app/data

# Expor porta da API
EXPOSE 3001

# Healthcheck do container
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1

# Inicializar o servidor Booster Flow
CMD ["node", "dist-server/server/src/index.js"]
