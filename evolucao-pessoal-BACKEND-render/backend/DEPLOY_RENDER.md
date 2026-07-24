# Deploy do Backend — Render

Este pacote é **só o backend** (API + banco de dados). Suba ele no Render.

## Passo a passo

### 1. Coloque este código num repositório do GitHub

O Render precisa de um repositório Git (não aceita upload direto de zip). Se você ainda não tem:

1. Crie um repositório novo no GitHub (ex: `evolucao-pessoal-backend`)
2. Extraia este zip numa pasta
3. Dentro da pasta:
   ```bash
   git init
   git add .
   git commit -m "Backend inicial"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/evolucao-pessoal-backend.git
   git push -u origin main
   ```

### 2. Criar o Web Service no Render

1. Acesse https://dashboard.render.com → **New** → **Web Service**
2. Conecte o repositório que você acabou de criar
3. Configure:
   - **Name**: `evolucao-pessoal-backend` (o nome vira parte da URL, ex: `evolucao-pessoal-backend.onrender.com`)
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: qualquer um que suporte disco persistente (o plano gratuito NÃO suporta disco — se ficar no free, seu banco zera toda vez que o serviço reinicia/dorme)

### 3. Adicionar o disco persistente (IMPORTANTE)

Sem isso, seus dados (peso, treino, humor, tudo) somem quando o Render reinicia o serviço.

1. Na página do serviço, vá em **Disks** → **Add Disk**
2. Nome: `evolucao-pessoal-disk`
3. Mount Path: `/var/data`
4. Size: 1 GB já é mais que suficiente

### 4. Configurar variáveis de ambiente

Na aba **Environment**, adicione:

| Key | Value |
|---|---|
| `ANTHROPIC_API_KEY` | sua chave real, pegue em https://console.anthropic.com/settings/keys |
| `DB_PATH` | `/var/data/app.db` (precisa ser exatamente o mesmo caminho do Mount Path + `/app.db`) |

### 5. Deploy

O Render faz o deploy automaticamente após salvar. Acompanhe os logs — quando aparecer `Servidor rodando em http://localhost:...`, está no ar.

Teste acessando: `https://evolucao-pessoal-backend.onrender.com/api/health` — deve responder `{"status":"ok"}`.

**Guarde essa URL** (`https://evolucao-pessoal-backend.onrender.com`) — você vai precisar dela para configurar o frontend no Netlify.

## Observações

- Se você usar o plano gratuito do Render, o serviço "dorme" depois de um tempo sem uso e demora ~30-60s para acordar na primeira requisição do dia. Isso é normal, só espere carregar.
- Toda vez que você fizer `git push` de novo, o Render redeploya automaticamente.
- O arquivo `render.yaml` incluso já descreve essa configuração inteira — se preferir, você pode usar "Blueprint" no Render e importar direto esse arquivo, em vez de configurar manualmente pelos passos acima.
