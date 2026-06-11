# GPS — Bom Pastor

App em tempo real para conduzir os **Grupos Pequenos em Sintonia (GPS)** da Bom Pastor.
O líder conduz a discussão slide a slide; os participantes entram por QR code, escolhem
idioma (PT / EN / ES) e acompanham — tudo sincronizado ao vivo.

---

## O que ele faz

- **3 papéis:** Administrador Geral, Líder do GPS e Participante.
- **Admin** monta a discussão da semana em seções (capa, enquetes, textos, perguntas,
  desafio, versículos) e gerencia os grupos (nome + senha). Só a discussão **publicada**
  da semana aparece para os líderes; o restante fica no histórico.
- **Líder** faz login no seu grupo, mostra um **QR code**, clica em **Iniciar GPS** e
  controla o avanço dos slides. Vê quantos participantes estão conectados.
- **Participante** escaneia o QR, escolhe o idioma, espera na **sala de espera**
  ("Nosso GPS já está iniciando" + roda girando) e acompanha só o slide que o líder
  está mostrando no momento.
- **Enquetes anônimas** em tempo real: todos respondem em texto livre e as respostas
  aparecem para todos, sem identificação.
- **Versículos por referência:** o admin digita só "João 3:16" e cada participante vê o
  texto na tradução oficial do seu idioma (NVI em PT), não uma tradução de máquina.
- **Tradução automática** do conteúdo: o admin escreve em português e gera EN/ES com um
  clique, podendo revisar antes de publicar. A interface inteira já é traduzida.

---

## Como rodar e publicar

### 1. Instale as dependências
```bash
npm install
```

### 2. Configure o Supabase
1. Crie um projeto em supabase.com
2. No **SQL Editor**, cole e rode o conteúdo de `supabase_schema.sql`
3. Em **Project Settings -> API**, copie a **URL** e a **anon key**
4. Copie `.env.example` para `.env` e preencha:
```bash
cp .env.example .env
```
```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```

> Sem o `.env`, o app roda em **modo preview** com dados de exemplo em memória
> (ótimo para testar o visual, mas sem persistência nem tempo real entre dispositivos).

### 3. Rode localmente
```bash
npm run dev
```

### 4. Publique na Vercel
- Suba o projeto para o GitHub
- Importe na Vercel
- Em **Settings -> Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`
- Deploy. O `vercel.json` já cuida do roteamento (necessário para os links do QR code)

---

## Senhas iniciais (troque depois!)

- **Admin Geral:** `bompastor` (definida em `app_config` no banco)
- **Grupos de exemplo:** `1234`

Para mudar a senha do admin, edite a linha em `app_config` no Supabase.

---

## Rotas

| Rota | Quem usa |
|------|----------|
| `/` | Tela de login (admin ou líder) |
| `/admin` | Painel do administrador |
| `/leader/:groupId` | Sala do líder (QR + controle) |
| `/sala/:roomCode` | Sala do participante (via QR) |

---

## Stack

- **React + Vite**
- **Supabase** (banco + Realtime via broadcast/presence)
- **react-router-dom**, **qrcode.react**
- API de Bíblia: wldeh/bible-api (gratuita, sem chave)
- Tradução automática: endpoint público do Google Translate (sem chave)

## Identidade

Azul elétrico `#0033FF` sobre preto profundo `#101216`, tipografia Kanit, e as ondas
concêntricas que ecoam o símbolo da gota/chama da marca Bom Pastor.
