# Documentação técnica do frontend

## Tecnologias e preferências

- React e TypeScript, com Vite.
- React Router para navegação declarativa no cliente.
- Tailwind CSS e shadcn/ui para estilos e componentes de interface.
- Use exports nomeados (`export function` ou `export const`); não use `export default`.
- Componentes compartilhados de interface ficam em `src/components/ui`. O alias `@/` aponta para `src/`.
- Para adicionar componentes shadcn/ui, entre em `frontend` e execute `npx shadcn@latest add <componente>`.

## Padrão visual das telas

- Adote uma abordagem mobile-first e os breakpoints padrão do Tailwind: `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px) e `2xl` (1536px).
- Use fundos claros em tons quentes, como branco suave e off-white, em vez de branco puro; reserve superfícies brancas ou levemente contrastantes para formulários e cards.
- Use azul-marinho ou tons escuros neutros para ações primárias e títulos; mantenha textos secundários em cinza e bordas discretas.
- Priorize hierarquia tipográfica clara, espaçamento consistente, cantos arredondados moderados, sombras sutis e estados visíveis de foco, erro e interação.
- Garanta que formulários, navegação e conteúdo se adaptem a telas pequenas sem rolagem horizontal. Elementos decorativos, como a imagem da tela de login, podem ser ocultados em telas menores quando necessário ao espaço.
- A tela de login usa uma imagem automotiva à esquerda a partir de `lg` (1024px); outras telas devem manter a paleta, tipografia e estilo dos componentes sem necessariamente repetir a imagem ou o layout de login.
- Prefira os utilitários padrão do Tailwind quando houver uma opção equivalente, como `min-h-160` em vez de `min-h-[640px]`; evite valores arbitrários entre colchetes sem necessidade.
- Para gradientes, use a sintaxe atual do Tailwind, como `bg-linear-to-t`, em vez de `bg-gradient-to-t`.

## Rotas atuais

As páginas são registradas declarativamente em `src/App.tsx`. Clientes, veículos e orçamentos são carregados e persistidos pela API REST do backend. O histórico e a lista usam a paginação e a pesquisa da API; o formulário permite criar e editar orçamentos.

As chamadas Axios e os tipos/conversores dos contratos ficam em `src/lib/customers-api.ts` e `src/lib/quotes-api.ts`. Configure `VITE_API_BASE_URL` para apontar ao backend quando ele não estiver no endereço padrão descrito acima. A impressão do orçamento continua usando a impressão do navegador para exportar em PDF.

| Caminho | Página |
| --- | --- |
| `/` | Redireciona para o login |
| `/login` | Login |
| `/quotes` | Histórico de orçamentos |
| `/quotes/new` | Criação de orçamento |
| `/quotes/:quoteId/edit` | Edição de orçamento |
| `/customers` | Clientes |
| `/settings` | Configurações |

As rotas de clientes, orçamentos e configurações exigem sessão autenticada. O frontend usa Axios com `withCredentials` para a API REST em `/api/v1`; configure `VITE_API_BASE_URL` com a URL base completa (por exemplo, `http://localhost:3333/api/v1`) quando a API não estiver nesse endereço. Login, restauração/renovação de sessão e logout usam cookies `HttpOnly` definidos pelo backend. A opção “Manter conectado” controla a duração da sessão no backend; nenhum token é armazenado em Web Storage.

## Estrutura de pastas

```text
frontend/
├── DOCUMENTACAO_TECNICA.md
├── README.md
├── package.json
└── src/
    ├── components/
    │   ├── AppLayout.tsx
    │   ├── Header.tsx
    │   └── ui/
    │       ├── alert-dialog.tsx
    │       ├── dropdown-menu.tsx
    │       └── button.tsx
    ├── lib/
    │   ├── customers-api.ts
    │   ├── quotes-api.ts
    │   └── utils.ts
    ├── mocks/
    │   ├── customers.ts
    │   └── quotes.ts
    ├── pages/
    │   ├── Customers.tsx
    │   ├── Login.tsx
    │   ├── QuoteForm.tsx
    │   ├── QuotesHistory.tsx
    │   └── Settings.tsx
    ├── App.tsx
    ├── index.css
    └── main.tsx
```

`pages/` contém as telas; `App.tsx` configura as rotas; `main.tsx` inicializa o React; `components/` contém componentes reutilizáveis, incluindo o cabeçalho compartilhado e o layout das telas autenticadas; `components/ui/` contém componentes de interface; e `lib/` contém utilitários.

## Executar comandos npm no diretório correto

O frontend tem seu próprio `package.json`. Não execute `npm install` na raiz do repositório sem informar o diretório do frontend, pois isso pode criar um novo `package.json` e instalar dependências na pasta pai.

Ao trabalhar a partir da raiz do repositório, prefira o prefixo explícito:

```sh
npm --prefix frontend install <pacote>
```

Ou entre no frontend e confirme o diretório antes de instalar:

```sh
cd frontend
pwd
npm prefix
```

Os dois comandos devem mostrar o caminho terminado em `/frontend`, e `npm prefix` deve apontar para o mesmo diretório. Só então execute `npm install <pacote>`.

Os comandos de desenvolvimento também podem ser iniciados da raiz sem trocar de diretório:

```sh
npm --prefix frontend run dev
npm --prefix frontend run build
npm --prefix frontend run lint
```
