import { useMemo, useState } from 'react'
import { MoreHorizontal, Search, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '../components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../components/ui/input-group'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table'
import {
  deleteCustomerAndQuotes,
  type Customer,
} from '../mocks/customers'
import { quotes } from '../mocks/quotes'

const PAGE_SIZE = 10

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
}

function formatDate(date: string | null) {
  if (!date) return 'Sem orçamento'

  return new Intl.DateTimeFormat('pt-BR').format(new Date(`${date}T12:00:00`))
}

export function Customers() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [storedQuotes, setStoredQuotes] = useState(() => [...quotes])
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null)

  const customersWithQuotes = useMemo(() => {
    const customersById = new Map<string, Customer>()

    for (const quote of storedQuotes) {
      const identity = quote.customerId ?? normalizeText(quote.customerName)
      const id = quote.customerId ?? `name:${identity}`
      const existingCustomer = customersById.get(id)
      const quoteDate = quote.createdAt.slice(0, 10)

      if (
        existingCustomer &&
        existingCustomer.lastQuoteDate &&
        existingCustomer.lastQuoteDate >= quoteDate
      ) {
        continue
      }

      customersById.set(id, {
        id,
        name: quote.customerName,
        phone: quote.phone,
        car: quote.car,
        plate: quote.plate,
        lastQuoteDate: quoteDate,
      })
    }

    return [...customersById.values()].sort((first, second) =>
      first.name.localeCompare(second.name, 'pt-BR'),
    )
  }, [storedQuotes])

  const filteredCustomers = useMemo(() => {
    const query = normalizeText(search.trim())

    if (!query) return customersWithQuotes

    return customersWithQuotes.filter((customer) =>
      normalizeText(
        `${customer.name} ${customer.phone} ${customer.car} ${customer.plate}`,
      ).includes(query),
    )
  }, [customersWithQuotes, search])

  const pageCount = Math.ceil(filteredCustomers.length / PAGE_SIZE)
  const currentPage = Math.min(page, pageCount || 1)
  const pageCustomers = filteredCustomers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )
  const firstItem = filteredCustomers.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0
  const lastItem = Math.min(currentPage * PAGE_SIZE, filteredCustomers.length)

  function handleSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleDeleteCustomer() {
    if (!customerToDelete) return

    deleteCustomerAndQuotes(customerToDelete.id, customerToDelete.name)
    setStoredQuotes([...quotes])
    setPage(1)
    setCustomerToDelete(null)
  }

  const customerQuoteCount = customerToDelete
    ? quotes.filter(
        (quote) =>
          quote.customerId === customerToDelete.id ||
          (!quote.customerId &&
            normalizeText(quote.customerName) ===
              normalizeText(customerToDelete.name)),
      ).length
    : 0

  return (
    <main className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Clientes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Consulte os clientes e os veículos cadastrados.
          </p>
        </div>
      </div>

      <section
        aria-label="Lista de clientes"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="mb-5">
          <InputGroup className="h-10 max-w-lg bg-white">
            <InputGroupInput
              aria-label="Pesquisar clientes"
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Buscar por nome, telefone ou carro..."
              value={search}
            />
            <InputGroupAddon align="inline-start">
              <Search aria-hidden="true" className="size-4" />
            </InputGroupAddon>
          </InputGroup>
        </div>

        <Table className="min-w-3xl">
          <caption className="sr-only">
            Clientes, seus telefones, veículos e data do último orçamento
          </caption>
          <TableHeader>
            <TableRow className="border-slate-200 hover:bg-transparent">
              <TableHead className="h-11 px-3 font-semibold text-slate-700">
                Nome
              </TableHead>
              <TableHead className="h-11 px-3 font-semibold text-slate-700">
                Telefone
              </TableHead>
              <TableHead className="h-11 px-3 font-semibold text-slate-700">
                Carro / Placa
              </TableHead>
              <TableHead className="h-11 px-3 font-semibold text-slate-700">
                Último orçamento
              </TableHead>
              <TableHead className="h-11 w-24 px-3 text-right font-semibold text-slate-700">
                Ações
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageCustomers.map((customer) => (
              <TableRow
                className="border-slate-100 hover:bg-stone-50/80"
                key={customer.id}
              >
                <TableCell className="px-3 py-4 font-medium text-slate-900">
                  {customer.name}
                </TableCell>
                <TableCell className="px-3 py-4 text-slate-600">
                  {customer.phone}
                </TableCell>
                <TableCell className="px-3 py-4 text-slate-600">
                  <span>{customer.car}</span>
                  <span className="ml-2 text-slate-500">({customer.plate})</span>
                </TableCell>
                <TableCell className="px-3 py-4 text-slate-600">
                  {formatDate(customer.lastQuoteDate)}
                </TableCell>
                <TableCell className="px-3 py-4 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={`Ações para ${customer.name}`}
                      render={
                        <Button
                          className="text-slate-600 hover:text-slate-900"
                          size="icon"
                          variant="ghost"
                        />
                      }
                    >
                      <MoreHorizontal aria-hidden="true" className="size-5" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        render={
                          <Link
                            to={`/quotes?customerId=${encodeURIComponent(customer.id)}&customerName=${encodeURIComponent(customer.name)}`}
                          />
                        }
                      >
                        Ver orçamentos
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        render={<Link to="/quotes/new" />}
                      >
                        Criar orçamento
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-red-700 focus:text-red-700"
                        onClick={() => setCustomerToDelete(customer)}
                      >
                        <Trash2 aria-hidden="true" />
                        Excluir cliente
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {pageCustomers.length === 0 && (
              <TableRow>
                <TableCell
                  className="h-28 text-center text-slate-500"
                  colSpan={5}
                >
                  Nenhum cliente encontrado para “{search}”.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className="text-sm text-slate-500">
            Exibindo {firstItem}-{lastItem} de {filteredCustomers.length}{' '}
            {filteredCustomers.length === 1 ? 'cliente' : 'clientes'}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button
              aria-label="Página anterior"
              disabled={currentPage <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              size="sm"
              variant="outline"
            >
              Anterior
            </Button>
            <span className="min-w-16 text-center text-sm text-slate-600">
              {currentPage} / {pageCount || 1}
            </span>
            <Button
              aria-label="Próxima página"
              disabled={currentPage >= pageCount}
              onClick={() =>
                setPage((current) => Math.min(pageCount, current + 1))
              }
              size="sm"
              variant="outline"
            >
              Próxima
            </Button>
          </div>
        </div>
      </section>
      <AlertDialog
        onOpenChange={(open) => {
          if (!open) setCustomerToDelete(null)
        }}
        open={customerToDelete !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              {customerToDelete
                ? `A exclusão de ${customerToDelete.name} também removerá ${customerQuoteCount} ${
                    customerQuoteCount === 1 ? 'orçamento' : 'orçamentos'
                  } e todos os itens relacionados. Essa ação não pode ser desfeita.`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-700 text-white hover:bg-red-800"
              onClick={handleDeleteCustomer}
            >
              Excluir cliente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
