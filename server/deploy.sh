#!/bin/bash
# ============================================================
#  Script de Implantação Automatizada — Booster Flow Server
# ============================================================

set -e

echo "🚀 Iniciando implantação do Servidor Booster Flow..."

# 1. Verificar dependências básicas
command -v node >/dev/null 2>&1 || { echo "❌ Node.js não instalado. Instale o Node.js v20+."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm não instalado."; exit 1; }

# 2. Criar diretório de dados persistentes caso não exista
mkdir -p data

# 3. Instalar dependências
echo "📦 Instalando dependências de produção..."
npm ci

# 4. Compilar servidor TypeScript
echo "🔨 Compilando o servidor TypeScript..."
npm run build:server

# 5. Executar suíte de testes de integração antes de subir
echo "🧪 Executando testes automatizados de segurança e pagamentos..."
npm run test:server

# 6. Reiniciar processo com PM2 ou Docker
if command -v pm2 >/dev/null 2>&1; then
    echo "🔄 Reiniciando serviço no PM2..."
    pm2 restart ecosystem.config.js || pm2 start ecosystem.config.js
    pm2 save
    echo "✅ Servidor Booster Flow em execução no PM2!"
elif command -v docker >/dev/null 2>&1; then
    echo "🐳 Construindo e subindo container Docker..."
    docker compose -f server/docker-compose.yml up -d --build
    echo "✅ Servidor Booster Flow em execução no Docker!"
else
    echo "⚠️ Nem PM2 nem Docker encontrados. Você pode rodar diretamente com: npm run start:server"
fi

echo "============================================================"
echo "🎉 Implantação concluída com sucesso!"
echo "📡 Health check disponível em: http://localhost:3001/api/health"
echo "============================================================"
