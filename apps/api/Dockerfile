FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

# Copia manifestos do monorepo para cache de camadas
COPY package.json package-lock.json turbo.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

# Instala todas as dependências (hoisted no root node_modules)
RUN npm install --legacy-peer-deps

# Copia o código-fonte
COPY packages/shared/ ./packages/shared/
COPY apps/api/ ./apps/api/

# Gera o Prisma Client
RUN cd apps/api && npx prisma generate

EXPOSE 3333

CMD ["sh", "-c", "cd apps/api && npx prisma db push && cd /app && npm run dev --workspace=apps/api"]
