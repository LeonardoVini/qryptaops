FROM node:20-alpine

WORKDIR /app

# Copia manifestos do monorepo para cache de camadas
COPY package.json package-lock.json turbo.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/web/package.json ./apps/web/

# Instala todas as dependências
RUN npm install --legacy-peer-deps

# Copia o código-fonte
COPY packages/shared/ ./packages/shared/
COPY apps/web/ ./apps/web/

EXPOSE 5173

# --host expõe o servidor vite para fora do container
CMD ["npm", "run", "dev", "--workspace=apps/web", "--", "--host"]
