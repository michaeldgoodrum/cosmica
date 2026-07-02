# Amor Astral ☾

App de namoro guiado pelo horóscopo: todo dia as estrelas revelam 5 pessoas em
sintonia com você, e o horóscopo do dia pode ser curtido e enviado como
mensagem para puxar assunto.

**Stack:** React 19 + Vite (frontend), Express + MongoDB/Mongoose (backend em
`server/`), Auth0 para login. Mesma estrutura do `achehoje-client`.

## Funcionalidades

- **Login via Auth0** (redirect / Universal Login). Sem credenciais Auth0
  configuradas, roda em *modo demo* para desenvolvimento local.
- **Onboarding**: nome + data de nascimento (o signo é calculado no servidor)
  e um questionário de 8 perguntas — o núcleo do algoritmo de matching.
- **Leitura diária**: horóscopo do dia (determinístico por signo + data) e 5
  matches revelados por dia, cacheados em MongoDB — a leitura é estável o dia
  todo e muda à meia-noite.
- **Matching**: 45% afinidade astrológica (elementos fogo/terra/ar/água) +
  55% similaridade das respostas do questionário.
- **Constelação interativa**: os matches do dia como estrelas em volta de
  você; brilho = compatibilidade. Lista e mapa se destacam mutuamente.
- **Curtir & puxar assunto**: curta o horóscopo do dia ou envie-o como
  primeira mensagem para um match.
- **Mensagens**: conversas 1:1 persistidas em MongoDB.
- **Responsivo**: coluna única + tab bar no mobile, duas colunas com o céu
  fixo no desktop (breakpoint 900px).

## Rodando localmente

Requisitos: Node 20+, MongoDB local (ou Docker).

```bash
# 1. Backend
cd server
npm install
npm run seed     # carrega 16 perfis demo (subs "seed|*")
npm run dev      # API em http://localhost:3000

# 2. Frontend (na raiz)
npm install
npm run dev      # http://localhost:5173 — /api é proxy para :3000
```

Sem `AUTH0_*` no ambiente, o backend aceita a identidade via header
`x-demo-sub` e o frontend mostra um login de demonstração — útil para
desenvolver sem tenant Auth0. **Nunca use o modo demo em produção.**

### Docker (stack completa)

```bash
docker compose up --build
# Frontend → http://localhost:8080 (nginx faz proxy de /api)
# API      → http://localhost:3000
```

## Configurando o Auth0

1. Em [manage.auth0.com](https://manage.auth0.com), crie uma **Application →
   Single Page Application**. Em *Allowed Callback URLs*, *Logout URLs* e
   *Web Origins*, adicione `http://localhost:5173` (e a URL de produção).
2. Crie uma **API** (Applications → APIs) e anote o *Identifier* — ele é o
   `AUDIENCE`.
3. Preencha os envs:

```bash
# .env (frontend — ver .env.example)
VITE_AUTH0_DOMAIN=seu-tenant.us.auth0.com
VITE_AUTH0_CLIENT_ID=xxxxxxxx
VITE_AUTH0_AUDIENCE=https://api.amorastral.com

# server/.env (backend — ver server/.env.example)
AUTH0_DOMAIN=seu-tenant.us.auth0.com
AUTH0_AUDIENCE=https://api.amorastral.com
```

O backend valida o JWT via JWKS (`express-oauth2-jwt-bearer`); o `sub` do
token identifica o usuário (`User.sub`).

## Testes

```bash
cd server
npm test         # node --test — unidade (zodíaco/compatibilidade/horóscopo)
                 # + API (supertest contra MongoDB em memória)
```

Defina `MONGO_TEST_URI` para rodar os testes de API contra um MongoDB
existente em vez do `mongodb-memory-server`.

## Estrutura

```
src/                  # frontend (Vite + React)
  api/                # camada de API (fetch + token Auth0)
  auth/               # AuthProvider (Auth0 ⇄ modo demo)
  components/         # Navbar, HoroscopeCard, DailyReveal, ConstellationMap...
  pages/              # Entrar, Cadastro, Hoje, Perfil, Mensagens, Conversa
  utils/              # zodíaco, compatibilidade, horóscopo (espelhados no server)
  data/quiz.js        # as 8 perguntas do questionário
server/
  src/models/         # User, Reading (leitura diária), Message
  src/routes/         # /api/users, /api/daily, /api/messages
  src/utils/          # zodíaco, compatibilidade, horóscopo (fonte da verdade)
  src/seed.js         # perfis demo
  test/               # node --test + supertest
```

## API

Todas as rotas exigem autenticação (Bearer JWT do Auth0, ou `x-demo-sub` no
modo demo).

| Método | Rota                  | Descrição                                    |
| ------ | --------------------- | -------------------------------------------- |
| GET    | `/api/users/me`       | Perfil próprio (404 → fazer onboarding)      |
| PUT    | `/api/users/me`       | Criar/atualizar perfil + respostas do quiz   |
| GET    | `/api/users/:id`      | Perfil público + % de sintonia               |
| GET    | `/api/daily`          | Horóscopo do dia + 5 matches revelados       |
| POST   | `/api/daily/like`     | Curtir/descurtir o horóscopo de hoje         |
| GET    | `/api/messages`       | Lista de conversas                           |
| GET    | `/api/messages/:id`   | Thread com uma pessoa                        |
| POST   | `/api/messages/:id`   | Enviar mensagem (`isOpener` = horóscopo)     |
