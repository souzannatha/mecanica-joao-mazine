import { useMemo, useState } from 'react'
import type { SubmitEvent } from 'react'
import {
  ArrowLeft,
  LoaderCircle,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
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
import { QuotePrintDocument } from '../components/QuotePrintDocument'
import {
  customers,
  getCustomerVehicles,
} from '../mocks/customers'
import {
  quotes,
  upsertQuote,
  type Quote,
  type QuoteItem,
} from '../mocks/quotes'
import { loadWorkshopSettings } from '../lib/workshop-settings'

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

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 2) return digits ? `(${digits}` : ''

  const areaCode = digits.slice(0, 2)
  const subscriber = digits.slice(2)
  const prefixLength = digits.length === 11 ? 5 : 4
  if (subscriber.length <= prefixLength) return `(${areaCode})${subscriber}`

  return `(${areaCode})${subscriber.slice(0, prefixLength)}-${subscriber.slice(prefixLength)}`
}

function formatPlate(value: string) {
  const characters = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7)
  if (/^[A-Z]{4}/.test(characters)) {
    return `${characters.slice(0, 4)}${characters.slice(4).replace(/\D/g, '')}`
  }

  const firstThreeLetters = characters.slice(0, 3).replace(/[^A-Z]/g, '')
  const fourthCharacter = characters.slice(3, 4).replace(/\D/g, '')
  const isMercosul = /^[A-Z]$/.test(characters.slice(4, 5))

  if (isMercosul) {
    const fifthLetter = characters.slice(4, 5).replace(/[^A-Z]/g, '')
    const lastDigits = characters.slice(5, 7).replace(/\D/g, '')
    return `${firstThreeLetters}${fourthCharacter}${fifthLetter}${lastDigits}`
  }

  const remainingDigits = characters.slice(4, 7).replace(/\D/g, '')
  const plate = `${firstThreeLetters}${fourthCharacter}${remainingDigits}`
  return plate.length > 3 ? `${plate.slice(0, 3)}-${plate.slice(3)}` : plate
}

export function QuoteForm() {
  const navigate = useNavigate()
  const { quoteId } = useParams()
  const [initialQuoteState] = useState(() => loadInitialQuote(quoteId))
  const initialQuote = initialQuoteState.quote
  const [savedQuote, setSavedQuote] = useState(initialQuote)
  const [loadedSettings] = useState(loadWorkshopSettings)
  const savedQuoteIndex = savedQuote
    ? quotes.findIndex((quote) => quote.id === savedQuote.id)
    : -1
  const quoteNumber =
    savedQuoteIndex < 0
      ? ''
      : String(savedQuoteIndex + 1).padStart(4, '0')
  const [customerName, setCustomerName] = useState(initialQuote?.customerName ?? '')
  const [customerId, setCustomerId] = useState(initialQuote?.customerId)
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false)
  const [vehicleId, setVehicleId] = useState(() => {
    if (initialQuote?.vehicleId) return initialQuote.vehicleId
    if (!initialQuote?.customerId) return undefined
    return getCustomerVehicles(initialQuote.customerId).find(
      (vehicle) =>
        vehicle.car === initialQuote.car && vehicle.plate === initialQuote.plate,
    )?.id
  })
  const [phone, setPhone] = useState(formatPhone(initialQuote?.phone ?? ''))
  const [address, setAddress] = useState(initialQuote?.address ?? '')
  const [city, setCity] = useState(initialQuote?.city ?? 'Cornélio Procópio')
  const [state, setState] = useState(initialQuote?.state ?? 'PR')
  const [car, setCar] = useState(initialQuote?.car ?? '')
  const [plate, setPlate] = useState(formatPlate(initialQuote?.plate ?? ''))
  const [items, setItems] = useState<QuoteItem[]>(
    initialQuote?.items ?? [createEmptyItem()],
  )
  const [includeNotes, setIncludeNotes] = useState(
    initialQuote?.includeNotes ?? false,
  )
  const [notes, setNotes] = useState(initialQuote?.notes ?? '')
  const [formError, setFormError] = useState(initialQuoteState.error)
  const [savedMessage, setSavedMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isPdfDialogOpen, setIsPdfDialogOpen] = useState(false)
  const [isZeroTotalDialogOpen, setIsZeroTotalDialogOpen] = useState(false)
  const [shouldGeneratePdfAfterZero, setShouldGeneratePdfAfterZero] =
    useState(false)

  const matchingCustomers = useMemo(() => {
    const query = normalizeText(customerName.trim())
    if (!customerSearchOpen || !query) return []

    return customers.filter((customer) =>
      normalizeText(customer.name).includes(query),
    )
  }, [customerName, customerSearchOpen])

  const customerVehicles = useMemo(
    () => (customerId ? getCustomerVehicles(customerId) : []),
    [customerId],
  )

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
    setCustomerId(customer.id)
    setPhone(formatPhone(customer.phone))
    const [firstVehicle] = getCustomerVehicles(customer.id)
    setVehicleId(firstVehicle?.id)
    setCar(firstVehicle?.car ?? '')
    setPlate(formatPlate(firstVehicle?.plate ?? ''))
    setCustomerSearchOpen(false)
  }

  function selectVehicle(vehicleId: string) {
    const vehicle = customerVehicles.find((entry) => entry.id === vehicleId)
    if (!vehicle) return

    setVehicleId(vehicle.id)
    setCar(vehicle.car)
    setPlate(formatPlate(vehicle.plate))
  }

  async function persistQuote(shouldGeneratePdf: boolean) {
    if (!quoteId) {
      setIsSaving(true)
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 200)
      })
    }

    const quote: Quote = {
      id: quoteId ?? crypto.randomUUID(),
      customerId,
      vehicleId,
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
      includeNotes: total === 0 || includeNotes,
      notes: notes.trim(),
    }

    upsertQuote(quote)

    setSavedQuote(quote)
    setSavedMessage(
      quoteId
        ? 'Orçamento atualizado com sucesso.'
        : 'Orçamento salvo com sucesso.',
    )
    if (quoteId && shouldGeneratePdf) {
      window.setTimeout(() => window.print(), 0)
      return
    }
    if (quoteId) return

    setIsSaving(false)
    setIsPdfDialogOpen(true)
  }

  function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setSavedMessage('')

    if (!customerId) {
      setFormError('Selecione um cliente cadastrado para montar o orçamento.')
      return
    }
    if (!vehicleId) {
      setFormError('Selecione o veículo deste cliente para montar o orçamento.')
      return
    }
    if (!car.trim() || !plate.trim()) {
      setFormError('Informe o modelo e a placa do veículo.')
      return
    }

    const submitter = event.submitter
    const shouldGeneratePdf =
      submitter instanceof HTMLButtonElement &&
      submitter.value === 'generate-pdf'

    if (Number(total.toFixed(2)) === 0) {
      setShouldGeneratePdfAfterZero(shouldGeneratePdf)
      setIncludeNotes(true)
      setIsZeroTotalDialogOpen(true)
      return
    }

    void persistQuote(shouldGeneratePdf)
  }

  return (
    <main className="flex flex-1 flex-col gap-6">
      <form
        className="quote-editor-form flex flex-1 flex-col gap-6"
        onSubmit={handleSave}
      >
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
        {loadedSettings.feedback && (
          <p
            aria-live="polite"
            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 no-print"
            role="alert"
          >
            {loadedSettings.feedback} Os dados padrão da oficina serão usados
            no documento.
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
                      setCustomerId(undefined)
                      setVehicleId(undefined)
                      setCar('')
                      setPlate('')
                      setCustomerSearchOpen(true)
                    }}
                    onFocus={() => setCustomerSearchOpen(true)}
                    placeholder="Pesquisar cliente cadastrado"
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
                            {customer.phone} · {getCustomerVehicles(customer.id).length}{' '}
                            {getCustomerVehicles(customer.id).length === 1
                              ? 'veículo'
                              : 'veículos'}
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
                  className="no-print"
                  id="customer-address"
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Rua, número e bairro"
                  value={address}
                />
                <p className="hidden text-sm text-slate-800 print:block">
                  {address.trim() || 'Não preenchido'}
                </p>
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
                  className="no-print"
                  id="customer-city"
                  onChange={(event) => setCity(event.target.value)}
                  value={city}
                />
                <p className="hidden text-sm text-slate-800 print:block">
                  {city.trim() || 'Não preenchido'}
                </p>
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
                  className="no-print uppercase"
                  id="customer-state"
                  maxLength={2}
                  onChange={(event) => setState(event.target.value)}
                  value={state}
                />
                <p className="hidden text-sm text-slate-800 print:block">
                  {state.trim() || 'Não preenchido'}
                </p>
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
              <div className="space-y-2 sm:col-span-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="vehicle-select"
                >
                  Veículo <span className="text-red-700">*</span>
                </label>
                <select
                  className="no-print h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-400"
                  disabled={!customerId}
                  id="vehicle-select"
                  onChange={(event) => selectVehicle(event.target.value)}
                  required
                  value={vehicleId ?? ''}
                >
                  <option value="">
                    {customerId
                      ? 'Selecione um veículo'
                      : 'Selecione um cliente primeiro'}
                  </option>
                  {customerVehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.car} - {vehicle.plate}
                    </option>
                  ))}
                </select>
                {!customerId && (
                  <p className="text-xs text-slate-500">
                    O veículo precisa estar vinculado ao cliente.
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="customer-phone"
                >
                  Telefone
                </label>
                <Input
                  autoComplete="tel"
                  className="no-print"
                  id="customer-phone"
                  onChange={(event) => setPhone(formatPhone(event.target.value))}
                  placeholder="(00)00000-0000"
                  type="tel"
                  value={phone}
                />
                <p className="hidden text-sm text-slate-800 print:block">
                  {phone.trim() || 'Não preenchido'}
                </p>
              </div>
              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="vehicle-plate"
                >
                  Placa
                </label>
                <Input
                  className="no-print uppercase"
                  id="vehicle-plate"
                  maxLength={8}
                  onChange={(event) => setPlate(formatPlate(event.target.value))}
                  placeholder="ABC-1234 ou ABC1D23"
                  value={plate}
                />
                <p className="hidden text-sm text-slate-800 print:block">
                  {plate.trim() || 'Não preenchido'}
                </p>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="vehicle-model"
                >
                  Carro
                </label>
                <Input
                  className="no-print"
                  id="vehicle-model"
                  onChange={(event) => setCar(event.target.value)}
                  placeholder="Marca e modelo do veículo"
                  value={car}
                />
                <p className="hidden text-sm text-slate-800 print:block">
                  {car.trim() || 'Não preenchido'}
                </p>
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
                        <Trash2 aria-hidden="true" className="cursor-pointer" />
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
            <label className="no-print flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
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
            {includeNotes && (
              <p className="hidden text-sm text-slate-600 print:block">
                <span className="font-semibold">Observações: </span>
                {notes.trim() || 'Não preenchido'}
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
          {quoteId && (
            <Button
              className="h-10"
              name="saveAction"
              type="submit"
              value="save-only"
              variant="outline"
            >
              Salvar
            </Button>
          )}
          <Button
            className="h-10 bg-slate-800 px-4 text-white hover:bg-slate-700"
            disabled={!quoteId && isSaving}
            name="saveAction"
            type="submit"
            value={quoteId ? 'generate-pdf' : 'save'}
          >
            {quoteId ? (
              <Printer aria-hidden="true" />
            ) : isSaving ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : null}
            {quoteId ? 'Gerar PDF' : isSaving ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </form>

      <QuotePrintDocument
        number={quoteNumber}
        quote={savedQuote}
        settings={loadedSettings.settings}
      />

      <AlertDialog
        onOpenChange={setIsPdfDialogOpen}
        open={isPdfDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Orçamento salvo</AlertDialogTitle>
            <AlertDialogDescription>
              Deseja gerar o PDF deste orçamento agora?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsPdfDialogOpen(false)}>
              Não
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-slate-800 text-white hover:bg-slate-700"
              onClick={() => {
                setIsPdfDialogOpen(false)
                window.setTimeout(() => window.print(), 0)
              }}
            >
              Sim, gerar PDF
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        onOpenChange={setIsZeroTotalDialogOpen}
        open={isZeroTotalDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Informe o motivo do orçamento zerado</AlertDialogTitle>
            <AlertDialogDescription>
              Para salvar um orçamento de R$ 0,00, informe o motivo nas
              observações. Essa informação será incluída no orçamento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label
              className="text-sm font-medium text-slate-800"
              htmlFor="zero-total-reason"
            >
              Motivo <span className="text-red-700">*</span>
            </label>
            <textarea
              autoFocus
              className="min-h-24 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              id="zero-total-reason"
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Descreva o motivo do orçamento sem cobrança..."
              required
              value={notes}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setIsZeroTotalDialogOpen(false)}
            >
              Voltar ao orçamento
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-slate-800 text-white hover:bg-slate-700"
              disabled={!notes.trim() || isSaving}
              onClick={() => {
                setIsZeroTotalDialogOpen(false)
                void persistQuote(shouldGeneratePdfAfterZero)
              }}
            >
              {isSaving ? 'Salvando...' : 'Salvar orçamento'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
