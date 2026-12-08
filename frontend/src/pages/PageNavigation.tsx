import { Link } from "react-router";

export function PageNavigation() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold">Páginas disponíveis</h1>
      <nav aria-label="Páginas do sistema" className="flex flex-col items-start gap-3">
        <Link className="underline" to="/login">Login</Link>
        <Link className="underline" to="/quotes">Histórico de orçamentos</Link>
        <Link className="underline" to="/quotes/new">Criação de orçamento</Link>
        <Link className="underline" to="/customers">Clientes</Link>
        <Link className="underline" to="/settings">Configurações</Link>
      </nav>
    </main>
  )
}