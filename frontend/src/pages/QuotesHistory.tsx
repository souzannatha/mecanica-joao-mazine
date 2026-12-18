import { useEffect, useState } from 'react'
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
import { getApiErrorMessage } from '../lib/api'
import { deleteQuote, listQuotes, toQuoteView } from '../lib/quotes-api'
import { printQuotePdf } from '../lib/quote-print'
import type { Quote } from '../mocks/quotes'
import { loadWorkshopSettings } from '../lib/workshop-settings'

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const PAGE_SIZE = 10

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
  const [storedQuotes, setStoredQuotes] = useState<Quote[]>([])
  const [totalQuotes, setTotalQuotes] = useState(0)
  const [pageCount, setPageCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [printQuote, setPrintQuote] = useState<Quote | null>(null)
  const [quoteToDelete, setQuoteToDelete] = useState<Quote | null>(null)
  const [loadedSettings] = useState(loadWorkshopSettings)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const currentPage = Math.min(page, pageCount || 1)
  const firstItem = totalQuotes ? (currentPage - 1) * PAGE_SIZE + 1 : 0
  const lastItem = Math.min(currentPage * PAGE_SIZE, totalQuotes)

  useEffect(() => {
    const controller = new AbortController()
    void listQuotes(
      {
        search: search.trim() || undefined,
        customerId: customerId ?? undefined,
        page,
        pageSize: PAGE_SIZE,
        sort: '-createdAt',
      },
      controller.signal,
    )
      .then((response) => {
        setStoredQuotes(response.data.map(toQuoteView))
        setTotalQuotes(response.pagination.total)
        setPageCount(response.pagination.totalPages)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setErrorMessage(
          getApiErrorMessage(error, 'Não foi possível carregar os orçamentos.'),
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [customerId, page, search])

  function handleSearch(value: string) {
    setIsLoading(true)
    setErrorMessage('')
    setSearch(value)
    setPage(1)
  }

  function handlePrint(quote: Quote) {
    setPrintQuote(quote)
    printQuotePdf(quote)
  }

  async function handleDeleteQuote() {
    if (!quoteToDelete) return

    setIsLoading(true)
    setErrorMessage('')
    try {
      await deleteQuote(quoteToDelete.id)
      setQuoteToDelete(null)
      setPage(1)
      if (page === 1) {
        try {
          const response = await listQuotes({
            search: search.trim() || undefined,
            customerId: customerId ?? undefined,
            page: 1,
            pageSize: PAGE_SIZE,
            sort: '-createdAt',
          })
          setStoredQuotes(response.data.map(toQuoteView))
          setTotalQuotes(response.pagination.total)
          setPageCount(response.pagination.totalPages)
        } catch (error) {
          setErrorMessage(
            getApiErrorMessage(
              error,
              'O orçamento foi excluído, mas não foi possível atualizar a lista.',
            ),
          )
        } finally {
          setIsLoading(false)
        }
      }
    } catch (error) {
      setIsLoading(false)
      setErrorMessage(
        getApiErrorMessage(error, 'Não foi possível excluir o orçamento.'),
      )
    }
  }

  const printQuoteNumber = printQuote?.number ?? ''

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

      {errorMessage && (
        <p
          aria-live="polite"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {errorMessage}
        </p>
      )}

      <section
        aria-label="Histórico de orçamentos"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        {!isLoading && totalQuotes === 0 ? (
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
                {storedQuotes.map((quote) => (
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
                {isLoading ? (
                  <TableRow>
                    <TableCell
                      className="h-28 text-center text-slate-500"
                      colSpan={6}
                    >
                      Carregando orçamentos...
                    </TableCell>
                  </TableRow>
                ) : storedQuotes.length === 0 && (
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
                Exibindo {firstItem}-{lastItem} de {totalQuotes}{' '}
                {totalQuotes === 1 ? 'orçamento' : 'orçamentos'}
              </p>
              <div className="flex items-center justify-end gap-2">
                <Button
                  aria-label="Página anterior"
                  disabled={currentPage <= 1 || isLoading}
                  onClick={() => {
                    setIsLoading(true)
                    setPage((current) => Math.max(1, current - 1))
                  }}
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
                  disabled={currentPage >= pageCount || isLoading}
                  onClick={() => {
                    setIsLoading(true)
                    setPage((current) => Math.min(pageCount, current + 1))
                  }}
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
          {errorMessage && (
            <p className="text-sm text-red-800" role="alert">
              {errorMessage}
            </p>
          )}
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
