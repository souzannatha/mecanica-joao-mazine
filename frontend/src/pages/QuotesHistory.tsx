import { useMemo, useState } from 'react'
import { FileText, Pencil, Plus, Printer, Search, Trash2 } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button } from '../components/ui/button'
import { QuotePrintDocument } from '../components/QuotePrintDocument'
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
import { quotes, type Quote } from '../mocks/quotes'
import { loadWorkshopSettings } from '../lib/workshop-settings'

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const PAGE_SIZE = 10

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Data indisponível'

  return new Intl.DateTimeFormat('pt-BR').format(date)
}

function getQuoteTotal(quote: Quote) {
  return quote.items.reduce(
    (total, item) =>
      total + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0,
  )
}

export function QuotesHistory() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const customerId = searchParams.get('customerId')
  const customerName = searchParams.get('customerName') ?? ''
  const [storedQuotes, setStoredQuotes] = useState(() => [...quotes])
  const [printQuote, setPrintQuote] = useState<Quote | null>(null)
  const [quoteToDelete, setQuoteToDelete] = useState<Quote | null>(null)
  const [loadedSettings] = useState(loadWorkshopSettings)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const filteredQuotes = useMemo(() => {
    const query = normalizeText(search.trim())
    const sortedQuotes = [...storedQuotes].sort(
      (first, second) =>
        new Date(second.createdAt).getTime() -
        new Date(first.createdAt).getTime(),
    )
    const customerQuotes = customerId
      ? sortedQuotes.filter(
          (quote) =>
            quote.customerId === customerId ||
            (!quote.customerId &&
              normalizeText(quote.customerName) === normalizeText(customerName)),
        )
      : sortedQuotes

    if (!query) return customerQuotes

    return customerQuotes.filter((quote) =>
      normalizeText(
        [
          quote.customerName,
          quote.phone,
          quote.car,
          quote.plate,
          ...quote.items.map((item) => item.description),
        ].join(' '),
      ).includes(query),
    )
  }, [customerId, customerName, search, storedQuotes])

  const pageCount = Math.ceil(filteredQuotes.length / PAGE_SIZE)
  const currentPage = Math.min(page, pageCount || 1)
  const pageQuotes = filteredQuotes.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )
  const firstItem = filteredQuotes.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0
  const lastItem = Math.min(currentPage * PAGE_SIZE, filteredQuotes.length)

  function handleSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handlePrint(quote: Quote) {
    setPrintQuote(quote)
    window.setTimeout(() => window.print(), 0)
  }

  function handleDeleteQuote() {
    if (!quoteToDelete) return

    const quoteIndex = quotes.findIndex((quote) => quote.id === quoteToDelete.id)
    if (quoteIndex !== -1) {
      quotes.splice(quoteIndex, 1)
      setStoredQuotes([...quotes])
    }
    setQuoteToDelete(null)
  }

  const printQuoteNumber = printQuote
    ? String(quotes.findIndex((quote) => quote.id === printQuote.id) + 1).padStart(
        4,
        '0',
      )
    : ''

  return (
    <main className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {customerId
              ? `Orçamentos de ${customerName || 'cliente'}`
              : 'Orçamentos'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {customerId
              ? 'Consulte e edite os orçamentos deste cliente.'
              : 'Consulte e edite os orçamentos salvos.'}
          </p>
        </div>
        <Button
          className="h-10 bg-slate-800 px-4 text-white hover:bg-slate-700"
          onClick={() => navigate('/quotes/new')}
        >
          <Plus aria-hidden="true" />
          Novo orçamento
        </Button>
      </div>

      <section
        aria-label="Histórico de orçamentos"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        {storedQuotes.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-stone-100 text-slate-600">
              <FileText aria-hidden="true" className="size-6" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              Nenhum orçamento salvo
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-600">
              Os orçamentos criados aparecerão aqui. Comece criando um novo
              orçamento para sua oficina.
            </p>
            <Button
              className="mt-5 bg-slate-800 text-white hover:bg-slate-700"
              onClick={() => navigate('/quotes/new')}
            >
              <Plus aria-hidden="true" />
              Criar primeiro orçamento
            </Button>
          </div>
        ) : (
          <>
            <div className="mb-5">
              <InputGroup className="h-10 max-w-lg bg-white">
                <InputGroupInput
                  aria-label="Pesquisar orçamentos"
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder="Buscar por cliente, veículo ou peça..."
                  value={search}
                />
                <InputGroupAddon align="inline-start">
                  <Search aria-hidden="true" className="size-4" />
                </InputGroupAddon>
              </InputGroup>
            </div>

            <Table className="min-w-3xl">
              <caption className="sr-only">
                Histórico de orçamentos salvos com cliente, veículo, quantidade
                de itens e valor total
              </caption>
              <TableHeader>
                <TableRow className="border-slate-200 hover:bg-transparent">
                  <TableHead className="h-11 px-3 font-semibold text-slate-700">
                    Data
                  </TableHead>
                  <TableHead className="h-11 px-3 font-semibold text-slate-700">
                    Cliente
                  </TableHead>
                  <TableHead className="h-11 px-3 font-semibold text-slate-700">
                    Veículo
                  </TableHead>
                  <TableHead className="h-11 px-3 text-right font-semibold text-slate-700">
                    Itens
                  </TableHead>
                  <TableHead className="h-11 px-3 text-right font-semibold text-slate-700">
                    Total
                  </TableHead>
                  <TableHead className="h-11 w-20 px-3 text-right font-semibold text-slate-700">
                    Ações
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageQuotes.map((quote) => (
                  <TableRow
                    className="border-slate-100 hover:bg-stone-50/80"
                    key={quote.id}
                  >
                    <TableCell className="px-3 py-4 text-slate-600">
                      {formatDate(quote.createdAt)}
                    </TableCell>
                    <TableCell className="px-3 py-4 font-medium text-slate-900">
                      <span className="block">{quote.customerName}</span>
                      {quote.phone && (
                        <span className="mt-1 block text-xs font-normal text-slate-500">
                          {quote.phone}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-slate-600">
                      {quote.car || quote.plate ? (
                        <>
                          {quote.car || 'Veículo'}
                          {quote.plate && (
                            <span className="ml-2 text-slate-500">
                              ({quote.plate})
                            </span>
                          )}
                        </>
                      ) : (
                        'Não informado'
                      )}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-right text-slate-600">
                      {quote.items.length}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-right font-medium text-slate-900">
                      {currencyFormatter.format(getQuoteTotal(quote))}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          aria-label={`Imprimir orçamento de ${quote.customerName}`}
                          className="size-8 text-slate-600 hover:text-slate-900"
                          onClick={() => handlePrint(quote)}
                          size="icon"
                          title="Imprimir orçamento"
                          variant="ghost"
                        >
                          <Printer aria-hidden="true" />
                        </Button>
                        <Button
                          aria-label={`Editar orçamento de ${quote.customerName}`}
                          className="size-8 text-slate-600 hover:text-slate-900"
                          onClick={() => navigate(`/quotes/${quote.id}/edit`)}
                          size="icon"
                          title="Editar orçamento"
                          variant="ghost"
                        >
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button
                          aria-label={`Excluir orçamento de ${quote.customerName}`}
                          className="size-8 text-red-700 hover:bg-red-50 hover:text-red-800"
                          onClick={() => setQuoteToDelete(quote)}
                          size="icon"
                          title="Excluir orçamento"
                          variant="ghost"
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredQuotes.length === 0 && (
                  <TableRow>
                    <TableCell
                      className="h-28 text-center text-slate-500"
                      colSpan={6}
                    >
                      Nenhum orçamento encontrado para “{search}”.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p aria-live="polite" className="text-sm text-slate-500">
                Exibindo {firstItem}-{lastItem} de {filteredQuotes.length}{' '}
                {filteredQuotes.length === 1 ? 'orçamento' : 'orçamentos'}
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
          </>
        )}
      </section>
      <QuotePrintDocument
        number={printQuoteNumber}
        quote={printQuote}
        settings={loadedSettings.settings}
      />
      <AlertDialog
        onOpenChange={(open) => {
          if (!open) setQuoteToDelete(null)
        }}
        open={quoteToDelete !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir orçamento?</AlertDialogTitle>
            <AlertDialogDescription>
              {quoteToDelete
                ? `O orçamento de ${quoteToDelete.customerName} e seus itens serão excluídos. Os demais orçamentos do cliente serão mantidos. Essa ação não pode ser desfeita.`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-700 text-white hover:bg-red-800"
              onClick={handleDeleteQuote}
            >
              Excluir orçamento
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
