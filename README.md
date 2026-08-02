# Rascunho — treino de raciocínio lógico

App de preparação para testes de raciocínio lógico de processo seletivo.
Simulados cronometrados de 20 questões em 90 minutos (formato da prova real,
aprovação em 14 acertos / 70%), prática por tema de 10 questões,
dashboard de desempenho com dados reais e ranking global. As questões são
**geradas proceduralmente** a partir das fórmulas de cada tema — não existe
banco fixo, e a mesma questão praticamente nunca se repete.

Stack: Next.js (App Router) · Tailwind CSS v4 · shadcn/ui + Radix · lucide-react ·
Supabase (Auth + Postgres) · PWA instalável.

---

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha com os dados do seu projeto Supabase
npm run dev
```

### 1. Variáveis de ambiente

`.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
```

Sem elas o app abre numa tela explicando o que falta, em vez de quebrar.

### 2. Banco de dados

Abra o **SQL Editor** do projeto no Supabase e rode o arquivo inteiro:

```
supabase/migrations/0001_esquema_inicial.sql
```

Ele cria as tabelas `perfis`, `tentativas` e `respostas`, ativa Row Level
Security (cada usuário só lê e escreve o que é dele), cria o trigger que gera o
perfil no cadastro e a função `ranking_global()` usada pelo leaderboard.

### 3. Autenticação

Em **Authentication › Providers**:

- **Email**: mantenha "Confirm email" ligado (o fluxo do app depende disso).
- **Google**: habilite e cole Client ID/Secret do Google Cloud. No Google Cloud,
  a Authorized redirect URI é `https://SEU-PROJETO.supabase.co/auth/v1/callback`.

Em **Authentication › URL Configuration**:

- **Site URL**: `http://localhost:3000` em desenvolvimento (troque pela URL da
  Vercel em produção).
- **Redirect URLs**: adicione `http://localhost:3000/auth/callback` e
  `https://SEU-DOMINIO/auth/callback`.

Opcional, em **Authentication › Email Templates › Confirm signup**, troque o link
por:

```
{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=email
```

O app aceita os dois formatos (`/auth/callback?code=` do fluxo PKCE padrão e
`/auth/confirmar?token_hash=`), então isso é só preferência.

### 4. Deploy (Vercel)

1. **Importe o repositório** em vercel.com/new. O framework é detectado como
   Next.js; build command, output e install command ficam no padrão.
2. **Environment Variables** — adicione as duas, marcando Production, Preview e
   Development:

   | Nome | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://SEU-PROJETO.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | a anon key do projeto |

   Ambas são públicas por natureza (vão para o browser). O que protege os dados
   é a RLS do Postgres, não o segredo da chave. **Não** coloque a `service_role`
   key aqui — o app não usa nenhuma chave de servidor.
3. **Depois do primeiro deploy**, volte ao Supabase e ajuste
   **Authentication › URL Configuration**:
   - Site URL: `https://SEU-APP.vercel.app`
   - Redirect URLs: `https://SEU-APP.vercel.app/auth/callback` e, para os
     previews, `https://*.vercel.app/auth/callback`
4. Se o login com Google estiver ligado, confira que a Authorized redirect URI
   no Google Cloud continua sendo a do Supabase
   (`https://SEU-PROJETO.supabase.co/auth/v1/callback`) — ela não muda com o
   domínio do app.

Sem o passo 3 o OAuth volta para `localhost` e o login quebra em produção.

---

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (limite de header do Node em 64 KB) |
| `npm run build` / `npm start` | Build e execução em produção |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run verificar` | Gera ~20 mil questões e valida os invariantes dos geradores |
| `npm run amostrar <tema> <nivel> <n>` | Imprime questões de exemplo no terminal |
| `npm run icones` | Regera os ícones PNG/SVG do PWA |

`npm run verificar` é a rede de segurança dos geradores: checa que toda questão
tem 4–5 alternativas, que o gabarito existe entre elas, que não há alternativa
duplicada, que nenhum texto contém `undefined`/`NaN`, que o simulado respeita a
distribuição de temas e que nenhuma sessão repete enunciado.

### Se aparecer `431 Request Header Fields Too Large`

Cookies de `localhost` são compartilhados entre **todas as portas**, então
qualquer outro projeto que você já rodou em `localhost:3001`, `:5173`, `:8080`…
deixou cookies que continuam sendo enviados aqui. Passando de 16 KB (limite
padrão do Node), o servidor responde 431 antes de chegar na rota.

- `npm run dev` já sobe com `NODE_OPTIONS=--max-http-header-size=65536`, o que
  resolve na prática.
- Para limpar de vez: DevTools → Application → Storage → Cookies →
  `http://localhost:3000` → "Clear all cookies". Isso desloga você dos outros
  projetos locais, e só deles.
- Alternativa instantânea: acessar por `http://127.0.0.1:3000`, que é outro
  origin e não recebe os cookies de `localhost`.

---

## Como as questões são geradas

Cada tema tem um gerador procedural em `src/lib/questoes/geradores/`, que
parametriza a fórmula ou o padrão clássico daquele tema:

| Tema | Capítulo | O que o gerador faz |
| --- | --- | --- |
| Sequências | 1 | PA, PG, Fibonacci, triangulares, quadrados, cubos, diferença variável, recursiva composta, intercaladas, primos, fatoriais e séries de letras (posição no alfabeto) |
| Relógios | 2 | ângulo `\|30H − 5,5M\|`, sobreposição (`30H ÷ 5,5`), oposição, ângulo reto, espelho (`11h60 − hora`) e relógios adiantados/atrasados |
| Matrizes | 3 | Seis regras declarativas (rotação, contagem, alternância, translação, tamanho, forma) combinadas conforme a dificuldade; renderizadas como SVG a partir de `CelulaSpec` |
| Dominós/dados/cartas | 3.4 | Metades em PA ou soma constante, faces opostas somando 7, PA de valor com alternância de naipe |
| Argumentos | 4 | Modus Ponens/Tollens, as duas falácias-espelho, cadeias com contrapositiva, categóricas e verdade/mentira resolvido por força bruta |
| Proposições | 5 | Tabela de negações completa, equivalências do condicional, valor-verdade dos conectivos, tautologia/contradição/contingência |
| Conjuntos | 6 | Valores sorteados por região do diagrama, com totais derivados — nenhum enunciado inconsistente |
| Combinatória | 7 | Permutação, permutação com repetição, arranjo, combinação, circular e PFC |
| Probabilidade | 8 | Contagem exata de casos, com e sem reposição, regras do E e do OU, média/mediana/moda, casa dos pombos |
| Clássicos | 9 | Idade, calendário, pesagens (`log₃`), torneio, equação disfarçada, ordenação e correspondência (ambos validados por força bruta) |

A dificuldade não é cosmética: muda faixas numéricas, quantidade de regras
combinadas (matriz fácil usa 1 regra, difícil usa 3), o tipo de pergunta (próximo
termo × n-ésimo termo × posição) e o tempo esperado de resolução.

Distribuição do simulado de 20 questões, proporcional à frequência típica desse
estilo de prova: sequências 4, argumentos 3, relógios 3, matrizes 3, proposições 2,
combinatória 1, probabilidade 1, conjuntos 1, dominós 1, clássicos 1.

---

## Arquitetura

```
src/
  app/
    (app)/            telas autenticadas: perfil, simulado, prática, sessão, resultado, ranking
    auth/             callback OAuth, confirmação de e-mail, logout
    entrar, registrar, verificar-email, offline
    manifest.ts       manifest do PWA
  components/
    questao/visual.tsx  renderiza matriz, dominó, dado, carta, relógio e Venn como SVG
    sessao/             executor da prova e revisão pós-sessão
    marcas.tsx          círculo vermelho, check verde e carimbo (SVG à mão)
    graficos.tsx        evolução, radar por tema e barras de tempo (recharts)
  lib/
    questoes/         tipos, RNG determinístico, helpers e os 10 geradores
    acoes/sessoes.ts  server actions: criar sessão, finalizar (correção no servidor), descartar
    analise.ts        agregações por tema e o resumo textual do dashboard
    supabase/         clientes browser/servidor e tipagem do banco
  proxy.ts            renovação de sessão e proteção de rotas
public/sw.js          service worker (offline para telas já visitadas)
```

Decisões que valem registro:

- **A correção acontece no servidor.** A tentativa guarda um snapshot das questões
  geradas (`questoes jsonb`); o cliente recebe as questões **sem** `correta` e
  sem `explicacao` e envia só o que marcou. Isso mantém o gabarito fora do
  alcance do navegador durante a prova e torna o reenvio idempotente.
- **O cronômetro é ancorado em `iniciado_em`**, não num contador do cliente:
  fechar a aba não ganha tempo extra.
- **As respostas ficam em `localStorage` durante a sessão**, então queda de rede
  ou refresh não perde o que já foi marcado.
- **Pontuação é `acertos / total`** — sem índice inventado. O diagnóstico do
  dashboard vem de agregações por tema sobre `respostas`.
- **O ranking é uma função agregada** (`ranking_global()`), não uma tabela
  redundante: `SECURITY DEFINER` porque o leaderboard é público, enquanto a RLS
  de `tentativas` restringe a leitura bruta ao dono.

---

## Exportar o resultado

A tela de resultado tem três saídas, todas com o conteúdo completo da sessão —
enunciado, todas as alternativas, o que foi marcado, o gabarito comentado e o
tempo de cada questão:

| Botão | O que faz |
| --- | --- |
| **Exportar PDF** | Abre `/resultado/[id]/imprimir`, uma tela de impressão dedicada, e dispara o diálogo do navegador. Escolha "Salvar como PDF". |
| **Copiar para IA** | Copia o relatório em Markdown para a área de transferência, pronto para colar num chat. |
| **Baixar .md** | Mesmo conteúdo como arquivo, servido por `/resultado/[id]/markdown?download=1`. |

O PDF sai pelo motor de impressão do navegador em vez de uma lib de PDF: o
texto continua selecionável e as figuras continuam vetoriais, que é
exatamente o que faz o arquivo ser legível depois. `@media print` em
`globals.css` força o tema claro, remove o grão de papel e a navegação, e
impede que uma questão seja partida entre duas páginas.

**Questões visuais viram texto.** Matriz, dominó, carta, dado, relógio e Venn
não sobrevivem a uma leitura automática se forem só desenho, então
`src/lib/relatorio.ts` gera uma descrição textual de cada figura —
`"linha 3, coluna 2: 1 seta preta, girada 225°, ponto no canto superior
direito"` — que aparece tanto no PDF quanto no Markdown. É o que permite pedir
a uma IA para analisar também os erros de raciocínio visual.

---

## Identidade visual

Modo claro é um caderno de prova (papel `#EDE6D3`, tinta azul-escura `#1C2B4A`,
correções em vermelho e verde de caneta); modo escuro é uma lousa (verde
`#1B2B22` com giz). Cartões têm borda sólida de tinta, sem sombra difusa; sessões
concluídas ganham canto dobrado em CSS puro. As marcas de correção — círculo
vermelho irregular, check verde e carimbo rotacionado — são SVG desenhados à mão
e animados por `stroke-dasharray`, respeitando `prefers-reduced-motion`.

Tipografia: Source Serif 4 (títulos), Inter (corpo), IBM Plex Mono (cronômetro,
numeração e fórmulas).
