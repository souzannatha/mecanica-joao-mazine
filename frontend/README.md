# João Mazine Auto Mecânica (Frontend)

Interface web para emissão, consulta e impressão de orçamentos da **João Mazine Auto Mecânica**, substituindo os talões manuais por geração de PDF sob demanda no navegador.

## Tecnologias e preferências

- **React** + **TypeScript** (Vite)
- **React Router** (gerenciamento de rotas e proteção de páginas privadas)
- **Tailwind CSS** + **shadcn/ui** (componentes de interface)
- **Geração de PDF client-side** (sem necessidade de armazenamento externo de arquivos)
- **Exports nomeados:** usar sempre exports nomeados (`export function`, `export const`); nunca usar `export default`.

## Tailwind CSS e shadcn/ui

Tailwind CSS e shadcn/ui já estão configurados. Para adicionar um componente, execute `npx shadcn@latest add <componente>` dentro de `frontend`; os componentes ficam em `src/components/ui` e usam o alias `@/components/ui/...`.

## Funcionalidades Principais

- **Autenticação:** Login restrito para acesso interno da oficina.
- **Histórico de Orçamentos:** Listagem, busca por cliente/veículo/número, edição e duplicação de orçamentos anteriores.
- **Emissão de Orçamento:** Cadastro dinâmico de peças e mão de obra com cálculo automático de subtotais e total geral.
- **PDF e Compartilhamento:** Geração instantânea do documento fiel ao layout da oficina para impressão ou envio via WhatsApp.
- **Clientes e Configurações:** Consulta rápida de clientes e edição dos dados do cabeçalho do PDF (telefone, endereço, chave PIX e numeração sequencial).

## Estrutura de Pastas

```text
src/
├── components/
│   ├── ui/               # Componentes base do shadcn/ui
│   ├── Layout.tsx        # Cabeçalho e estrutura padrão das telas
│   └── QuotePdf.tsx      # Template do PDF para impressão/download
├── pages/
│   ├── Login.tsx         # Tela de autenticação
│   ├── QuotesHistory.tsx # Listagem e busca de orçamentos
│   ├── QuoteForm.tsx     # Criação e edição de orçamento
│   ├── Customers.tsx     # Consulta de clientes
│   └── Settings.tsx      # Dados da oficina e numeração sequencial
├── services/
│   └── api.ts            # Comunicação com a API Fastify (axios)
├── types/
│   └── index.ts          # Tipagens TypeScript
├── App.tsx               # Definição das rotas
└── main.tsx