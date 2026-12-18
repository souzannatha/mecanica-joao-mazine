import { useCallback, useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react'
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
import { Input } from '../components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table'
import { getApiErrorMessage } from '../lib/api'
import {
  createCustomer,
  createVehicle,
  deleteCustomer,
  deleteVehicle,
  fetchCustomerPage,
  updateCustomer,
  updateVehicle,
  type Customer,
  type CustomerInput,
  type CustomerWithVehicles,
  type Vehicle,
} from '../lib/customers-api'

const PAGE_SIZE = 10

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 2) return digits ? `(${digits}` : ''

  const areaCode = digits.slice(0, 2)
  const subscriber = digits.slice(2)
  if (subscriber.length <= 5) return `(${areaCode}) ${subscriber}`

  return `(${areaCode}) ${subscriber.slice(0, 5)}-${subscriber.slice(5)}`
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
    const fifthLetter = characters.slice(4, 5)
    const lastDigits = characters.slice(5, 7).replace(/\D/g, '')
    return `${firstThreeLetters}${fourthCharacter}${fifthLetter}${lastDigits}`
  }

  const remainingDigits = characters.slice(4, 7).replace(/\D/g, '')
  const plate = `${firstThreeLetters}${fourthCharacter}${remainingDigits}`
  return plate.length > 3 ? `${plate.slice(0, 3)}-${plate.slice(3)}` : plate
}

function isValidVehiclePlate(value: string) {
  return /^[A-Z]{3}-[0-9]{4}$/.test(value) || /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/.test(value)
}

function formatDate(date: string | null) {
  if (!date) return 'Sem orçamento'

  return new Intl.DateTimeFormat('pt-BR').format(new Date(`${date}T12:00:00`))
}

type CustomerFormValues = {
  name: string
  phone: string
  address: string
  city: string
  state: string
}

export function Customers() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [customerRows, setCustomerRows] = useState<CustomerWithVehicles[]>([])
  const [totalCustomers, setTotalCustomers] = useState(0)
  const [pageCount, setPageCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null)
  const [customerForVehicles, setCustomerForVehicles] =
    useState<CustomerWithVehicles | null>(null)
  const [customerToEdit, setCustomerToEdit] = useState<Customer | null>(null)
  const [customerFormOpen, setCustomerFormOpen] = useState(false)
  const [customerForm, setCustomerForm] = useState<CustomerFormValues>({
    name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
  })
  const [vehicleToEdit, setVehicleToEdit] = useState<Vehicle | null>(null)
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null)
  const [vehicleCar, setVehicleCar] = useState('')
  const [vehiclePlate, setVehiclePlate] = useState('')

  const loadPage = useCallback(
    async (signal?: AbortSignal, searchValue = search, pageValue = page) => {
      setIsLoading(true)
      setErrorMessage('')
      try {
        const { rows, pagination } = await fetchCustomerPage(
          searchValue,
          pageValue,
          signal,
        )
        setCustomerRows(rows)
        setTotalCustomers(pagination.total)
        setPageCount(pagination.totalPages)
      } catch (error) {
        if (signal?.aborted) return
        setErrorMessage(
          getApiErrorMessage(error, 'Não foi possível carregar os clientes.'),
        )
      } finally {
        if (!signal?.aborted) setIsLoading(false)
      }
    },
    [page, search],
  )

  useEffect(() => {
    const controller = new AbortController()
    void fetchCustomerPage(search, page, controller.signal)
      .then(({ rows, pagination }) => {
        setCustomerRows(rows)
        setTotalCustomers(pagination.total)
        setPageCount(pagination.totalPages)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setErrorMessage(
          getApiErrorMessage(error, 'Não foi possível carregar os clientes.'),
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [page, search])

  const currentPage = Math.min(page, pageCount || 1)
  const firstItem = totalCustomers ? (currentPage - 1) * PAGE_SIZE + 1 : 0
  const lastItem = Math.min(currentPage * PAGE_SIZE, totalCustomers)
  const pageCustomers = customerRows

  function handleSearch(value: string) {
    setIsLoading(true)
    setErrorMessage('')
    setSearch(value)
    setPage(1)
  }

  function openCustomerForm(customer?: Customer) {
    setCustomerToEdit(customer ?? null)
    setCustomerForm({
      name: customer?.name ?? '',
      phone: customer?.phone ?? '',
      address: customer?.address ?? '',
      city: customer?.city ?? (customer ? '' : 'Cornélio Procópio'),
      state: customer?.state ?? (customer ? '' : 'PR'),
    })
    setCustomerFormOpen(true)
    setErrorMessage('')
  }

  function openVehicleForm(customer: CustomerWithVehicles, vehicle?: Vehicle) {
    setCustomerForVehicles(customer)
    setVehicleToEdit(vehicle ?? null)
    setVehicleCar(vehicle?.car ?? '')
    setVehiclePlate(vehicle?.plate ?? '')
    setErrorMessage('')
  }

  async function handleSaveCustomer(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setErrorMessage('')
    const input: CustomerInput = {
      name: customerForm.name.trim(),
      phone: customerForm.phone.trim(),
      address: customerForm.address.trim() || null,
      city: customerForm.city.trim() || null,
      state: customerForm.state.trim().toUpperCase() || null,
    }

    try {
      if (customerToEdit) {
        await updateCustomer(customerToEdit.id, input)
      } else {
        await createCustomer({
          ...input,
          address: input.address ?? undefined,
          city: input.city ?? undefined,
          state: input.state ?? undefined,
        })
      }
      setCustomerFormOpen(false)
      setCustomerToEdit(null)
      setSearch('')
      setPage(1)
      await loadPage(undefined, '', 1)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'Não foi possível salvar o cliente.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveVehicle() {
    if (!customerForVehicles) return

    setIsSaving(true)
    setErrorMessage('')
    try {
      const input = {
        car: vehicleCar.trim(),
        plate: vehiclePlate.trim().toUpperCase(),
      }
      if (vehicleToEdit) {
        await updateVehicle(customerForVehicles.id, vehicleToEdit.id, input)
      } else {
        await createVehicle(customerForVehicles.id, input)
      }
      await loadPage()
      setCustomerForVehicles(null)
      setVehicleToEdit(null)
      setVehicleCar('')
      setVehiclePlate('')
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'Não foi possível salvar o veículo.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteVehicle() {
    if (!vehicleToDelete) return

    setIsSaving(true)
    setErrorMessage('')
    try {
      await deleteVehicle(vehicleToDelete.customerId, vehicleToDelete.id)
      setVehicleToDelete(null)
      setCustomerForVehicles((current) =>
        current
          ? {
              ...current,
              vehicles: current.vehicles.filter(
                (vehicle) => vehicle.id !== vehicleToDelete.id,
              ),
            }
          : current,
      )
      await loadPage()
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'Não foi possível excluir o veículo.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteCustomer() {
    if (!customerToDelete) return

    setIsSaving(true)
    setErrorMessage('')
    try {
      await deleteCustomer(customerToDelete.id)
      setCustomerToDelete(null)
      setPage(1)
      await loadPage(undefined, search, 1)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'Não foi possível excluir o cliente.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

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
        <Button
          className="h-10 bg-slate-800 px-4 text-white hover:bg-slate-700"
          onClick={() => openCustomerForm()}
        >
          <Plus aria-hidden="true" />
          Novo cliente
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
                  {customer.vehicles.length ? (
                    <div className="flex flex-col gap-1">
                      {customer.vehicles.map((vehicle) => (
                        <span key={vehicle.id}>
                          {vehicle.car}{' '}
                          <span className="text-slate-500">({vehicle.plate})</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-slate-400">Nenhum veículo</span>
                  )}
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
                    <DropdownMenuContent
                      align="end"
                      className="w-52 min-w-52"
                    >
                      <DropdownMenuItem
                        onClick={() => openVehicleForm(customer)}
                      >
                        <Plus aria-hidden="true" />
                        Gerenciar veículos
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => openCustomerForm(customer)}
                      >
                        <Pencil aria-hidden="true" />
                        Editar cliente
                      </DropdownMenuItem>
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
                        render={
                          <Link
                            to={`/quotes/new?customerId=${encodeURIComponent(customer.id)}&customerName=${encodeURIComponent(customer.name)}`}
                          />
                        }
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
            {isLoading ? (
              <TableRow>
                <TableCell
                  className="h-28 text-center text-slate-500"
                  colSpan={5}
                >
                  Carregando clientes...
                </TableCell>
              </TableRow>
            ) : pageCustomers.length === 0 && (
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
            Exibindo {firstItem}-{lastItem} de {totalCustomers}{' '}
            {totalCustomers === 1 ? 'cliente' : 'clientes'}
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
      </section>
      <AlertDialog
        onOpenChange={(open) => {
          if (!open) {
            setCustomerFormOpen(false)
            setCustomerToEdit(null)
            setErrorMessage('')
          }
        }}
        open={customerFormOpen}
      >
        <AlertDialogContent className="max-h-[90vh] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {customerToEdit ? 'Editar cliente' : 'Novo cliente'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Informe os dados de contato e endereço do cliente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {errorMessage && (
            <p className="text-sm text-red-800" role="alert">
              {errorMessage}
            </p>
          )}
          <form className="space-y-4" onSubmit={handleSaveCustomer}>
            <div className="space-y-2">
              <label
                className="text-sm font-medium text-slate-800"
                htmlFor="customer-form-name"
              >
                Nome
              </label>
              <Input
                autoComplete="name"
                id="customer-form-name"
                maxLength={120}
                onChange={(event) =>
                  setCustomerForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                required
                value={customerForm.name}
              />
            </div>
            <div className="space-y-2">
              <label
                className="text-sm font-medium text-slate-800"
                htmlFor="customer-form-phone"
              >
                Telefone
              </label>
              <Input
                autoComplete="tel"
                id="customer-form-phone"
                onChange={(event) =>
                  setCustomerForm((current) => ({
                    ...current,
                    phone: formatPhone(event.target.value),
                  }))
                }
                maxLength={15}
                pattern="\(\d{2}\) \d{5}-\d{4}"
                required
                type="tel"
                title="Use o formato (99) 99999-9999."
                value={customerForm.phone}
              />
            </div>
            <div className="space-y-2">
              <label
                className="text-sm font-medium text-slate-800"
                htmlFor="customer-form-address"
              >
                Endereço
              </label>
              <Input
                autoComplete="street-address"
                id="customer-form-address"
                maxLength={200}
                onChange={(event) =>
                  setCustomerForm((current) => ({
                    ...current,
                    address: event.target.value,
                  }))
                }
                value={customerForm.address}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_5rem]">
              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="customer-form-city"
                >
                  Cidade
                </label>
                <Input
                  autoComplete="address-level2"
                  id="customer-form-city"
                  maxLength={100}
                  onChange={(event) =>
                    setCustomerForm((current) => ({
                      ...current,
                      city: event.target.value,
                    }))
                  }
                  value={customerForm.city}
                />
              </div>
              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="customer-form-state"
                >
                  Estado
                </label>
                <Input
                  autoComplete="address-level1"
                  className="uppercase"
                  id="customer-form-state"
                  maxLength={2}
                  onChange={(event) =>
                    setCustomerForm((current) => ({
                      ...current,
                      state: event.target.value.toUpperCase(),
                    }))
                  }
                  value={customerForm.state}
                />
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isSaving}>Cancelar</AlertDialogCancel>
              <Button
                className="bg-slate-800 text-white hover:bg-slate-700"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? 'Salvando...' : 'Salvar cliente'}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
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
                ? `A exclusão de ${customerToDelete.name} também removerá seus veículos, orçamentos e itens relacionados. Essa ação não pode ser desfeita.`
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
              disabled={isSaving}
              onClick={handleDeleteCustomer}
            >
              Excluir cliente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        onOpenChange={(open) => {
          if (!open) {
            setCustomerForVehicles(null)
            setVehicleToEdit(null)
            setVehicleCar('')
            setVehiclePlate('')
          }
        }}
        open={customerForVehicles !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Veículos de {customerForVehicles?.name ?? 'cliente'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Cadastre ou edite os veículos vinculados a este cliente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {errorMessage && (
            <p className="text-sm text-red-800" role="alert">
              {errorMessage}
            </p>
          )}
          {customerForVehicles && (
            <div className="space-y-4">
              <div className="space-y-2">
                {customerForVehicles.vehicles.map((vehicle) => (
                  <div
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    key={vehicle.id}
                  >
                    <span className="text-sm text-slate-700">
                      {vehicle.car} <span className="text-slate-500">({vehicle.plate})</span>
                    </span>
                    <div className="flex gap-1">
                      <Button
                        onClick={() => openVehicleForm(customerForVehicles, vehicle)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        Editar
                      </Button>
                      <Button
                        aria-label={`Excluir veículo ${vehicle.car}`}
                        onClick={() => setVehicleToDelete(vehicle)}
                        size="icon"
                        type="button"
                        variant="ghost"
                        disabled={isSaving}
                      >
                        <Trash2 aria-hidden="true" className="text-red-700" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-800" htmlFor="vehicle-car">
                    Modelo
                  </label>
                  <Input
                    id="vehicle-car"
                    onChange={(event) => setVehicleCar(event.target.value)}
                    maxLength={100}
                    placeholder="Marca e modelo"
                    required
                    value={vehicleCar}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-800" htmlFor="vehicle-plate">
                    Placa
                  </label>
                  <Input
                    id="vehicle-plate"
                    onChange={(event) =>
                      setVehiclePlate(formatPlate(event.target.value))
                    }
                    maxLength={8}
                    pattern="([A-Z]{3}-[0-9]{4}|[A-Z]{3}[0-9][A-Z][0-9]{2})"
                    placeholder="ABC-1234"
                    required
                    title="Use o formato ABC-1234."
                    value={vehiclePlate}
                  />
                </div>
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Fechar</AlertDialogCancel>
            <AlertDialogAction
              disabled={
                !vehicleCar.trim() ||
                vehicleCar.trim().length > 100 ||
                !isValidVehiclePlate(vehiclePlate) ||
                isSaving
              }
              onClick={handleSaveVehicle}
            >
              {isSaving
                ? 'Salvando...'
                : vehicleToEdit
                  ? 'Salvar veículo'
                  : 'Adicionar veículo'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        onOpenChange={(open) => {
          if (!open) setVehicleToDelete(null)
        }}
        open={vehicleToDelete !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir veículo?</AlertDialogTitle>
            <AlertDialogDescription>
              {vehicleToDelete
                ? `A exclusão de ${vehicleToDelete.car} (${vehicleToDelete.plate}) também removerá os orçamentos vinculados a este veículo. Essa ação não pode ser desfeita.`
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
              disabled={isSaving}
              onClick={handleDeleteVehicle}
            >
              Excluir veículo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
