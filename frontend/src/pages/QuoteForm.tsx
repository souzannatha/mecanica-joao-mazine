import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, Plus, Printer, Search, Trash2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { Button } from '../components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../components/ui/input-group'
import { Input } from '../components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table'
import { customers } from '../mocks/customers'
import { quotes, type Quote, type QuoteItem } from '../mocks/quotes'

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function createEmptyItem(): QuoteItem {
  return {
    id: crypto.randomUUID(),
    quantity: '1',
    description: '',
    unitPrice: '',
  }
}

function loadInitialQuote(quoteId?: string) {
  if (!quoteId) return { quote: null, error: '' }

  const quote = quotes.find((savedQuote) => savedQuote.id === quoteId)
  return quote
    ? { quote, error: '' }
    : { quote: null, error: 'Não foi possível encontrar este orçamento.' }
}

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
}

export function QuoteForm() {
  const navigate = useNavigate()
  const { quoteId } = useParams()
  const [initialQuoteState] = useState(() => loadInitialQuote(quoteId))
  const initialQuote = initialQuoteState.quote
  const [customerName, setCustomerName] = useState(initialQuote?.customerName ?? '')
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false)
  const [phone, setPhone] = useState(initialQuote?.phone ?? '')
  const [address, setAddress] = useState(initialQuote?.address ?? '')
  const [city, setCity] = useState(initialQuote?.city ?? 'Cornélio Procópio')
  const [state, setState] = useState(initialQuote?.state ?? 'PR')
  const [car, setCar] = useState(initialQuote?.car ?? '')
  const [plate, setPlate] = useState(initialQuote?.plate ?? '')
  const [items, setItems] = useState<QuoteItem[]>(
    initialQuote?.items ?? [createEmptyItem()],
  )
  const [includeNotes, setIncludeNotes] = useState(
    initialQuote?.includeNotes ?? false,
  )
  const [notes, setNotes] = useState(initialQuote?.notes ?? '')
  const [formError, setFormError] = useState(initialQuoteState.error)
  const [savedMessage, setSavedMessage] = useState('')

  const matchingCustomers = useMemo(() => {
    const query = normalizeText(customerName.trim())
    if (!customerSearchOpen || !query) return []

    return customers.filter((customer) =>
      normalizeText(customer.name).includes(query),
    )
  }, [customerName, customerSearchOpen])

  const total = items.reduce((sum, item) => {
    const quantity = Number(item.quantity) || 0
    const unitPrice = Number(item.unitPrice) || 0
    return sum + quantity * unitPrice
  }, 0)

  function updateItem(
    itemId: string,
    field: keyof Omit<QuoteItem, 'id'>,
    value: string,
  ) {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item,
      ),
    )
  }

  function selectCustomer(customerId: string) {
    const customer = customers.find((entry) => entry.id === customerId)
    if (!customer) return

    setCustomerName(customer.name)
    setPhone(customer.phone)
    setCar(customer.car)
    setPlate(customer.plate)
    setCustomerSearchOpen(false)
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setSavedMessage('')

    const quote: Quote = {
      id: quoteId ?? crypto.randomUUID(),
      createdAt: initialQuote?.createdAt ?? new Date().toISOString(),
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim().toUpperCase(),
      car: car.trim(),
      plate: plate.trim().toUpperCase(),
      items: items.map((item) => ({
        ...item,
        description: item.description.trim(),
      })),
      includeNotes,
      notes: notes.trim(),
    }

    const savedQuoteIndex = quotes.findIndex(
      (savedQuote) => savedQuote.id === quote.id,
    )
    if (savedQuoteIndex === -1) {
      quotes.push(quote)
    } else {
      quotes[savedQuoteIndex] = quote
    }

    setSavedMessage('Orçamento salvo. Na janela de impressão, escolha “Salvar como PDF”.')
    window.print()
  }

  return (
    <main className="flex flex-1 flex-col gap-6">
      <form className="flex flex-1 flex-col gap-6" onSubmit={handleSave}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Button
              aria-label="Voltar para orçamentos"
              className="mt-0.5 text-slate-600"
              onClick={() => navigate('/quotes')}
              size="icon"
              type="button"
              variant="ghost"
            >
              <ArrowLeft aria-hidden="true" />
            </Button>
            <div>
              <p className="text-sm font-medium text-slate-500">
                Orçamentos / {quoteId ? 'Edição' : 'Novo orçamento'}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {quoteId ? 'Editar orçamento' : 'Novo orçamento'}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Preencha os dados do cliente e adicione peças ou serviços.
              </p>
            </div>
          </div>
          <div className="no-print flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              className="h-10"
              onClick={() => navigate('/quotes')}
              type="button"
              variant="outline"
            >
              Cancelar
            </Button>
            <Button
              className="h-10 bg-slate-800 px-4 text-white hover:bg-slate-700"
              type="submit"
            >
              <Printer aria-hidden="true" />
              Salvar e gerar PDF
            </Button>
          </div>
        </div>

        {formError && (
          <p
            aria-live="polite"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            role="alert"
          >
            {formError}
          </p>
        )}
        {savedMessage && (
          <p
            aria-live="polite"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 no-print"
            role="status"
          >
            {savedMessage}
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <section
            aria-labelledby="customer-details-heading"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 print:shadow-none"
          >
            <h2
              className="mb-5 text-lg font-semibold text-slate-900"
              id="customer-details-heading"
            >
              Dados do cliente
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="relative space-y-2 sm:col-span-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="customer-name"
                >
                  Cliente <span className="text-red-700">*</span>
                </label>
                <InputGroup className="h-10 bg-white">
                  <InputGroupInput
                    aria-autocomplete="list"
                    aria-controls="customer-suggestions"
                    aria-expanded={matchingCustomers.length > 0}
                    autoComplete="off"
                    id="customer-name"
                    onChange={(event) => {
                      setCustomerName(event.target.value)
                      setCustomerSearchOpen(true)
                    }}
                    onFocus={() => setCustomerSearchOpen(true)}
                    placeholder="Pesquisar ou informar nome do cliente"
                    required
                    value={customerName}
                  />
                  <InputGroupAddon align="inline-end">
                    <Search aria-hidden="true" className="size-4" />
                  </InputGroupAddon>
                </InputGroup>
                {matchingCustomers.length > 0 && (
                  <ul
                    className="no-print absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                    id="customer-suggestions"
                    role="listbox"
                  >
                    {matchingCustomers.map((customer) => (
                      <li key={customer.id} role="option" aria-selected={false}>
                        <button
                          className="flex w-full flex-col rounded-md px-3 py-2 text-left text-sm hover:bg-stone-100 focus-visible:bg-stone-100 focus-visible:outline-none"
                          onClick={() => selectCustomer(customer.id)}
                          type="button"
                        >
                          <span className="font-medium text-slate-900">
                            {customer.name}
                          </span>
                          <span className="text-xs text-slate-500">
                            {customer.phone} · {customer.car} ({customer.plate})
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="customer-address"
                >
                  Endereço
                </label>
                <Input
                  autoComplete="street-address"
                  id="customer-address"
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Rua, número e bairro"
                  value={address}
                />
              </div>
              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="customer-city"
                >
                  Cidade
                </label>
                <Input
                  autoComplete="address-level2"
                  id="customer-city"
                  onChange={(event) => setCity(event.target.value)}
                  value={city}
                />
              </div>
              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="customer-state"
                >
                  Estado
                </label>
                <Input
                  autoComplete="address-level1"
                  className="uppercase"
                  id="customer-state"
                  maxLength={2}
                  onChange={(event) => setState(event.target.value)}
                  value={state}
                />
              </div>
            </div>
          </section>

          <section
            aria-labelledby="vehicle-details-heading"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 print:shadow-none"
          >
            <h2
              className="mb-5 text-lg font-semibold text-slate-900"
              id="vehicle-details-heading"
            >
              Contato e veículo
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="customer-phone"
                >
                  Telefone
                </label>
                <Input
                  autoComplete="tel"
                  id="customer-phone"
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="(00) 00000-0000"
                  type="tel"
                  value={phone}
                />
              </div>
              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="vehicle-plate"
                >
                  Placa
                </label>
                <Input
                  className="uppercase"
                  id="vehicle-plate"
                  onChange={(event) => setPlate(event.target.value)}
                  placeholder="ABC-1234"
                  value={plate}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="vehicle-model"
                >
                  Carro
                </label>
                <Input
                  id="vehicle-model"
                  onChange={(event) => setCar(event.target.value)}
                  placeholder="Marca e modelo do veículo"
                  value={car}
                />
              </div>
            </div>
          </section>
        </div>

        <section
          aria-labelledby="quote-items-heading"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 print:shadow-none"
        >
          <div className="mb-4 flex flex-col gap-1">
            <h2
              className="text-lg font-semibold text-slate-900"
              id="quote-items-heading"
            >
              Peças e serviços
            </h2>
            <p className="text-sm text-slate-500">
              Informe a quantidade, descrição e valor unitário de cada item.
            </p>
          </div>

          <Table className="min-w-3xl">
            <caption className="sr-only">
              Itens do orçamento com quantidade, descrição, valor unitário e total
            </caption>
            <TableHeader>
              <TableRow className="border-slate-200 hover:bg-transparent">
                <TableHead className="h-11 w-28 px-3 font-semibold text-slate-700">
                  Quantidade
                </TableHead>
                <TableHead className="h-11 px-3 font-semibold text-slate-700">
                  Descrição
                </TableHead>
                <TableHead className="h-11 w-44 px-3 text-right font-semibold text-slate-700">
                  Valor unitário
                </TableHead>
                <TableHead className="h-11 w-36 px-3 text-right font-semibold text-slate-700">
                  Total
                </TableHead>
                <TableHead className="no-print h-11 w-12 px-2">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => {
                const itemTotal =
                  (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0)

                return (
                  <TableRow
                    className="border-slate-100 hover:bg-transparent"
                    key={item.id}
                  >
                    <TableCell className="px-3 py-3">
                      <Input
                        aria-label={`Quantidade do item ${index + 1}`}
                        className="h-9 min-w-20 text-right"
                        min="1"
                        onChange={(event) =>
                          updateItem(item.id, 'quantity', event.target.value)
                        }
                        required
                        type="number"
                        value={item.quantity}
                      />
                    </TableCell>
                    <TableCell className="px-3 py-3">
                      <Input
                        aria-label={`Descrição do item ${index + 1}`}
                        className="h-9 min-w-48"
                        onChange={(event) =>
                          updateItem(item.id, 'description', event.target.value)
                        }
                        placeholder="Peça ou serviço"
                        required
                        value={item.description}
                      />
                    </TableCell>
                    <TableCell className="px-3 py-3">
                      <Input
                        aria-label={`Valor unitário do item ${index + 1}`}
                        className="h-9 min-w-32 text-right"
                        min="0"
                        onChange={(event) =>
                          updateItem(item.id, 'unitPrice', event.target.value)
                        }
                        placeholder="R$ 0,00"
                        required
                        step="0.01"
                        type="number"
                        value={item.unitPrice}
                      />
                    </TableCell>
                    <TableCell className="px-3 py-3 text-right font-medium text-slate-800">
                      {currencyFormatter.format(itemTotal)}
                    </TableCell>
                    <TableCell className="no-print px-2 py-3 text-right">
                      <Button
                        aria-label={`Remover item ${index + 1}`}
                        className="text-slate-500 hover:bg-red-50 hover:text-red-700"
                        onClick={() =>
                          setItems((currentItems) =>
                            currentItems.filter(
                              (currentItem) => currentItem.id !== item.id,
                            ),
                          )
                        }
                        size="icon"
                        type="button"
                        variant="ghost"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
              {items.length === 0 && (
                <TableRow>
                  <TableCell
                    className="h-24 text-center text-slate-500"
                    colSpan={5}
                  >
                    Nenhum item adicionado ao orçamento.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          <div className="no-print mt-4">
            <Button
              className="h-9"
              onClick={() =>
                setItems((currentItems) => [...currentItems, createEmptyItem()])
              }
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" />
              Adicionar item
            </Button>
          </div>
        </section>

        <section className="flex flex-col gap-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-start sm:justify-between sm:p-6 print:shadow-none">
          <div className="space-y-4">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
              <input
                checked={includeNotes}
                className="size-4 rounded border-slate-300 accent-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
                onChange={(event) => setIncludeNotes(event.target.checked)}
                type="checkbox"
              />
              Incluir observações no rodapé do PDF
            </label>
            {includeNotes && (
              <div className="no-print space-y-2 sm:w-96">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="quote-notes"
                >
                  Observações
                </label>
                <textarea
                  className="min-h-24 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  id="quote-notes"
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Condições, prazo ou informações adicionais..."
                  value={notes}
                />
              </div>
            )}
            {includeNotes && notes && (
              <p className="hidden text-sm text-slate-600 print:block">
                <span className="font-semibold">Observações: </span>
                {notes}
              </p>
            )}
          </div>
          <div className="flex min-w-56 items-center justify-between gap-6 rounded-lg bg-stone-100 px-5 py-4 sm:min-w-64 sm:justify-end">
            <span className="text-sm font-medium text-slate-600">Total geral</span>
            <output
              aria-label="Total geral do orçamento"
              className="text-xl font-semibold tabular-nums text-slate-900"
            >
              {currencyFormatter.format(total)}
            </output>
          </div>
        </section>

        <div className="no-print flex flex-col-reverse gap-2 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
          <Button
            className="h-10"
            onClick={() => navigate('/quotes')}
            type="button"
            variant="outline"
          >
            Cancelar
          </Button>
          <Button
            className="h-10 bg-slate-800 px-4 text-white hover:bg-slate-700"
            type="submit"
          >
            <Printer aria-hidden="true" />
            Salvar e gerar PDF
          </Button>
        </div>
      </form>
    </main>
  )
}
