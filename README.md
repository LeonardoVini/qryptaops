# QryptaOps AI — MVP

---

## 🎬 Demonstração do Sistema

> **[▶️ Assistir ao vídeo do sistema funcionando](https://drive.google.com/file/d/1KP2hb3vHT1ewg9jNm91Vn7O4G-xKeoZF/view?usp=share_link)**

---

## 📊 Apresentação do Projeto

- 📑 [QryptaOps_AI_MVP.pptx](QryptaOps_AI_MVP.pptx) — PowerPoint
- 🍎 [QryptaOps_AI_MVP.key](QryptaOps_AI_MVP.key) — Keynote

---

## 🎓 Empreendedorismo e Inovação — Entregável Parcial 4 (Protótipo)

**Prazo de Entrega:** 12/04/2026

### Integrantes do Grupo

| Nome | RM |
|---|---|
| Guilherme Henrique Marin | 360561 |
| Hugo Araújo Andrade | 364065 |
| Leonardo Vinícius Loiola de Oliveira | 363493 |
| Rene Mauricio Manzatto Sepulveda | 362018 |

---

Plataforma SaaS de logística inteligente para o middle-mile industrial brasileiro.
Monorepo Turborepo com **API Fastify**, **Web Vite + TanStack Router** e **Mobile Expo**.

---

## Estrutura

```
qryptaops/
├── apps/
│   ├── api/        # Backend Fastify + Prisma + Socket.io
│   ├── web/        # Dashboard Vite + TanStack Router + Shadcn
│   └── mobile/     # App do motorista (Expo + React Native)
├── packages/
│   └── shared/     # Tipos TypeScript compartilhados
├── docker-compose.yml
└── turbo.json
```

---

## Funcionalidades do MVP

| Feature | Onde | Status |
|---|---|---|
| Rastreamento GPS ao vivo | API + Web + Mobile | OK |
| Cadeia de custódia digital | API + Web + Mobile | OK |
| Dashboard do embarcador (OTIF, KPIs) | Web | OK |
| Classificação de ocorrências por IA | API + Web + Mobile | OK (mock) |
| Updates em tempo real (WebSocket) | API + Web + Mobile | OK |
| Gamificação de motoristas | API + Mobile | OK |
| Criação de fretes | Web | OK |
| Login com perfis rápidos | Web | OK |
| Pull-to-refresh | Mobile | OK |
| Logout | Mobile | OK |

---

## Como rodar

### Pré-requisitos

- **Docker** + **Docker Compose** (para a versão web completa)
- **Node.js 20+** e **npm 10+** (para o mobile)
- **Expo Go** instalado no celular (iOS/Android) para testar o app mobile

### Opção 1 — Docker (Web + API + Banco)

Sobe toda a stack (PostgreSQL, Redis, API e Web) com um único comando:

```bash
docker compose up -d --build
```

Aguarde os containers ficarem saudáveis e acesse:

| Serviço | URL |
|---|---|
| Web (Dashboard) | http://localhost:5173 |
| API | http://localhost:3333 |
| PostgreSQL | localhost:5433 |
| Redis | localhost:6379 |

Para popular o banco com dados de demonstração:

```bash
docker exec qryptaops_api sh -c "cd apps/api && npx prisma db seed"
```

Para parar tudo:

```bash
docker compose down
```

Para reiniciar:

```bash
docker compose up -d
```

> Use `--build` apenas se houve alteração no código-fonte.

### Opção 2 — Sem Docker (desenvolvimento local)

```bash
# 1. Instalar dependências
npm install --legacy-peer-deps

# 2. Subir PostgreSQL e Redis (pode usar Docker só para isso)
docker compose up -d postgres redis

# 3. Configurar o banco
cd apps/api
cp .env.example .env          # ajuste a DATABASE_URL se necessário
npx prisma db push
npx prisma generate
npm run db:seed               # dados de demonstração
cd ../..

# 4. Rodar API + Web em paralelo
npm run dev
```

### Mobile (Expo)

O app mobile roda fora do Docker, direto na sua máquina:

```bash
# 1. Instalar dependências (se ainda não fez)
npm install --legacy-peer-deps

# 2. Iniciar o Expo
cd apps/mobile
npx expo start
```

Escaneie o QR Code com o **Expo Go** no celular (ou pressione `i` para iOS Simulator / `a` para Android Emulator).

> O app detecta automaticamente o IP da sua máquina via Expo Constants — não é necessário configurar `.env` para desenvolvimento local. Basta que o celular e o computador estejam na mesma rede Wi-Fi e que a API esteja rodando na porta 3333.

---

## Credenciais de demonstração

Todos os usuários usam a senha `demo123`.

| Email | Perfil | Empresa | Uso |
|---|---|---|---|
| `admin@qryptaops.ai` | ADMIN | — | Dashboard administrativo (web) |
| `embarcador@franca.com` | SHIPPER | Calçados Franca Premium | Criar fretes, acompanhar KPIs (web) |
| `joao@transportadora.com` | CARRIER | Trans Sul de Minas | App do motorista (mobile) |

Na tela de login do **web**, há botões de acesso rápido para cada perfil.
No **mobile**, use `joao@transportadora.com` para simular o motorista.

---

## Fluxo de demonstração

1. **Web** — Logue como `embarcador@franca.com` e crie um novo frete em "Fretes" > "Novo Frete", selecionando origem, destino e veículo
2. **Mobile** — Logue como `joao@transportadora.com` e veja o frete aparecer automaticamente na Home (WebSocket)
3. **Mobile** — Na aba "Trajeto", ative o compartilhamento de localização GPS
4. **Web** — Acompanhe o veículo se movendo no mapa em tempo real
5. **Mobile** — Na aba "Custódia", registre uma coleta (PICKUP) com GPS
6. **Web** — O status do frete muda para "Em trânsito" automaticamente
7. **Mobile** — Na aba "Ocorrência", descreva um problema e classifique com IA
8. **Web** — A ocorrência aparece no dashboard instantaneamente

---

## Sobre os mocks de API externa

O MVP **não exige** chaves de API reais. Os providers de IA e Maps usam interfaces que podem ser trocadas trivialmente:

- **`apps/api/src/services/ai.ts`** — `MockAIProvider` classifica ocorrências por palavras-chave em português. Para usar OpenAI real, crie `OpenAIProvider implements AIProvider` e ative em `createAIProvider()`.
- **`apps/api/src/services/maps.ts`** — `MockMapsProvider` calcula ETA via Haversine + velocidade média. Para usar Google Routes, crie `GoogleRoutesProvider`.
- **Web Maps** — usa Leaflet.js + OpenStreetMap (zero chaves).

---

## Arquitetura

```
┌──────────────────┐         ┌──────────────────┐
│  Web Dashboard   │◄───────►│   Fastify API    │
│ (Vite/TanStack)  │ HTTP +  │  + Socket.io     │
└──────────────────┘ WS      └────────┬─────────┘
                                      │ Prisma
┌──────────────────┐                  │
│  Mobile Driver   │◄───────►        ▼
│  (Expo + RN)     │ HTTP + ┌──────────────────┐
└──────────────────┘ WS     │   PostgreSQL     │
                            │   + Redis        │
                            └──────────────────┘
```

**Comunicação em tempo real:** Web e Mobile recebem eventos via Socket.io (WebSocket). Qualquer ação em uma ponta atualiza a outra automaticamente.

---

## Comandos úteis

| Comando | O que faz |
|---|---|
| `docker compose up -d --build` | Sobe tudo com rebuild |
| `docker compose down` | Para todos os containers |
| `docker restart qryptaops_api` | Reinicia só a API |
| `docker logs qryptaops_api --tail 30` | Ver logs da API |
| `docker logs qryptaops_web --tail 30` | Ver logs do Web |
| `npx expo start` (em apps/mobile) | Inicia o app mobile |
