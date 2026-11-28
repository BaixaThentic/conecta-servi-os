# Conecta Serviços

App mobile que conecta prestadores autônomos e contratantes em Patos–PB. Projeto de Lab. de Engenharia de Software II (UEPB) — Equipe E4.

**Stack:** React Native (Expo) + TypeScript · Node.js + Express + Prisma · PostgreSQL

## Estrutura
```
conecta-servicos/
├── backend/   API REST (src/modules/*, prisma/schema.prisma, tests/)
├── mobile/    App Expo (src/screens, src/api, src/theme)
├── docs/      diagramas e decisões
└── docker-compose.yml   (PostgreSQL)
```

## Como rodar
```bash
docker compose up -d                       # banco
cd backend && cp .env.example .env && npm install
npx prisma migrate dev --name init         # cria tabelas
npm run db:seed                            # categorias, bairros, dicas
npm run dev                                # http://localhost:3333/health

cd ../mobile && npm install && npx expo install --fix && npm start
```
Em celular físico, troque `API_URL` em `mobile/src/api/client.ts` pelo IP da sua máquina.

## Rastreabilidade (requisito → onde implementar)
| Requisito | Backend | Mobile |
|---|---|---|
| RF01 cadastro | `POST /auth/register`, `/auth/login` | Welcome, Register |
| RF02 perfil do prestador | `PUT /providers/me`, `POST /providers/me/photos` | MyProfile |
| RF03 busca | `GET /providers?categoryId&neighborhoodId` | Home, Results |
| RF04 solicitar/combinar | `/requests` (+ `/counter`, `/confirm`, `/refuse`, `/cancel`, `/complete`) | RequestForm, MyRequests, RequestDetail |
| RF05 avaliações | `POST /reviews`, `GET /providers/:id` | ProviderProfile, RequestDetail |
| RF06 segurança | `GET /safety-tips` | SafetyTips |
| RF07 redes sociais | campos `instagramUrl/facebookUrl` | MyProfile, ProviderProfile |
| BL08 avisos | `GET /notifications` (push fica para depois) | MyRequests |
| BL10 faixa de preço | `GET /categories/:id/price-range` | Home/Results |
| RNF02 privacidade | busca não expõe contato; perfil exige login | — |

## Divisão sugerida
- **Marcelo (Backend):** regras de `requests`, banco, migrations
- **Artur (Frontend):** telas conforme Figma + integração com a API
- **João (Fullstack):** auth, integração, upload de fotos, deploy
- **Gabriel (QA):** testes em `backend/tests`, roteiro de testes manuais

## Git
`main` (estável) ← `develop` ← branches `feat/RF03-busca`. Commits: `feat:`, `fix:`, `test:`, `docs:`. Pull Request com 1 revisão.

## Modelo de dados
```mermaid
erDiagram
  User ||--o| ProviderProfile : "tem (se prestador)"
  ProviderProfile }o--o{ Category : oferece
  ProviderProfile }o--o{ Neighborhood : atende
  ProviderProfile ||--o{ WorkPhoto : mostra
  User ||--o{ ServiceRequest : "contratante"
  User ||--o{ ServiceRequest : "prestador"
  ServiceRequest ||--o| Review : recebe
  User ||--o{ Notification : recebe
```

## Ciclo do pedido
```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> COUNTER_PROPOSED: propor alteração
  COUNTER_PROPOSED --> COUNTER_PROPOSED: nova proposta
  PENDING --> CONFIRMED: ambos confirmam
  COUNTER_PROPOSED --> CONFIRMED: ambos confirmam
  PENDING --> REFUSED: prestador recusa
  CONFIRMED --> COMPLETED
  CONFIRMED --> CANCELLED
  COMPLETED --> [*]
```
