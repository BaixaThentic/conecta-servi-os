# Conecta Serviços

App mobile que conecta prestadores autônomos de serviços domésticos e pequenos reparos (diarista, pedreiro, eletricista, montador etc.) a quem precisa contratá-los, com foco em **Patos–PB**.

Projeto do Laboratório de Engenharia de Software II (UEPB) — **Equipe E4**.

**Stack:** React Native (Expo) + TypeScript · Node.js + Express + Prisma · PostgreSQL

## Estrutura
```
conecta-servicos/
├── backend/   API REST (src/modules/*, prisma/schema.prisma, tests/)
├── mobile/    App Expo (src/screens, src/components, src/api, src/navigation, src/theme)
└── docker-compose.yml   (PostgreSQL)
```

## Pré-requisitos
- Node.js 20 ou 22 (LTS) e npm
- Docker Desktop **aberto** (sobe o PostgreSQL)
- Expo Go no celular, na mesma rede Wi-Fi do computador

## Como rodar
Terminal 1 — banco e API:
```bash
docker compose up -d
cd backend
cp .env.example .env          # só na primeira vez
npm install
npx prisma generate
npx prisma migrate dev        # cria as tabelas
npm run db:seed               # categorias, bairros e dicas de segurança
npm run dev                   # http://localhost:3333/health
```

Terminal 2 — app:
```bash
cd mobile
npm install
npx expo start                # escaneie o QR code com o Expo Go
```

Em celular físico, troque `API_URL` em `mobile/src/api/client.ts` pelo IP da sua máquina, **com a porta** (ex.: `http://192.168.0.10:3333`). No Windows, libere a porta 3333 no firewall se o app não conectar.

## Testes
```bash
cd backend && npm test
```
Cobrem a API de saúde, o upload de fotos e a liberação do contato (estes dois usam o Prisma simulado, sem banco). O fluxo completo do pedido ainda precisa de testes com banco.

## Requisitos → onde estão implementados
| Requisito | Backend | Mobile |
|---|---|---|
| RF01 cadastro | `POST /auth/register`, `/auth/login` | Welcome, Register, Login |
| RF02 perfil do prestador | `PUT /providers/me`, `POST/DELETE /providers/me/photos` (upload em base64; arquivos em `backend/uploads`) | MyProfile, FotosTrabalho |
| RF03 busca | `GET /providers?categoryId&neighborhoodId` | Home, Results |
| RF04 solicitar e combinar | `/requests`, `GET /requests/:id` (+ `/counter`, `/confirm`, `/refuse`, `/cancel`, `/complete`) | RequestForm, MyRequests, RequestDetail |
| RF05 avaliações | `POST /reviews`, `GET /providers/:id` | ProviderProfile, RequestDetail |
| RF06 segurança | `GET /safety-tips` | SafetyTips |
| RF07 redes sociais | campos `instagramUrl` / `facebookUrl` | MyProfile, ProviderProfile |
| BL08 avisos | `GET /notifications`, `POST /notifications/read-all` | Notifications (aba Avisos) |
| BL10 faixa de preço | `GET /categories/:id/price-range` | Results, RequestForm (FaixaPreco) |
| RNF02 privacidade | busca não expõe contato; perfil exige login; telefone só é liberado após o combinado ser confirmado | ProviderProfile, RequestDetail |

## Navegação do app
Abas (`Main.tsx`): **Início** (só quem contrata), **Pedidos**, **Avisos** e **Perfil**. As telas de detalhe (resultados, perfil do prestador, formulário e detalhe do pedido) ficam na pilha do `App.tsx`. Se o login vencer durante o uso, o app volta para a tela inicial.

## Decisões de projeto
- **Contato protegido:** o telefone do prestador só aparece quando o pedido está confirmado pelas duas partes (RNF02).
- **Sem chat integrado:** a conversa acontece por telefone ou WhatsApp, a partir dos botões liberados após a confirmação.
- **Gratuito na v1:** sem pagamento dentro do app.
- **Data e horário digitados** (`DD/MM/AAAA`, `HH:MM`) com máscara, para evitar mais uma biblioteca nativa.

## Limitações conhecidas
- Avisos aparecem dentro do app; notificação push fica para uma versão futura.
- Qualquer uma das partes pode marcar o pedido como concluído, a qualquer momento.
- A faixa de preço só considera serviços concluídos, então começa vazia.
- Fotos ficam no disco do servidor (`backend/uploads`); em produção, trocar por armazenamento externo.
- Lista de bairros do seed é parcial (7 bairros de Patos).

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
  COUNTER_PROPOSED --> REFUSED: prestador recusa
  PENDING --> CANCELLED: cancelar
  COUNTER_PROPOSED --> CANCELLED: cancelar
  CONFIRMED --> CANCELLED: cancelar
  CONFIRMED --> COMPLETED: concluir
  COMPLETED --> [*]
```
