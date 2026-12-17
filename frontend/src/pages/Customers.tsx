import { useMemo, useState } from 'react'
import { MoreHorizontal, Plus, Search, Trash2 } from 'lucide-react'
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
import {
  customers,
  deleteCustomerAndQuotes,
  deleteVehicle,
  getCustomerVehicles,
  type Customer,
  type Vehicle,
  upsertVehicle,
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

type CustomerRow = Customer & {
  vehicles: Vehicle[]
}

export function Customers() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [storedQuotes, setStoredQuotes] = useState(() => [...quotes])
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null)
  const [customerForVehicles, setCustomerForVehicles] = useState<Customer | null>(null)
  const [vehicleToEdit, setVehicleToEdit] = useState<Vehicle | null>(null)
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null)
  const [vehicleCar, setVehicleCar] = useState('')
  const [vehiclePlate, setVehiclePlate] = useState('')

  const customersWithQuotes = useMemo<CustomerRow[]>(() => {
    return customers.map((customer) => {
      const customerQuotes = storedQuotes.filter(
        (quote) =>
          quote.customerId === customer.id ||
          (!quote.customerId &&
            normalizeText(quote.customerName) === normalizeText(customer.name)),
      )
      const lastQuoteDate = customerQuotes
        .map((quote) => quote.createdAt.slice(0, 10))
        .sort()
        .at(-1) ?? null

      return {
        ...customer,
        vehicles: getCustomerVehicles(customer.id),
        lastQuoteDate,
      }
    }).sort((first, second) =>
      first.name.localeCompare(second.name, 'pt-BR'),
    )
  }, [storedQuotes])

  const filteredCustomers = useMemo(() => {
    const query = normalizeText(search.trim())

    if (!query) return customersWithQuotes

    return customersWithQuotes.filter((customer) =>
      normalizeText(
        `${customer.name} ${customer.phone} ${customer.vehicles
          .map((vehicle) => `${vehicle.car} ${vehicle.plate}`)
          .join(' ')}`,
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

  function openVehicleForm(customer: Customer, vehicle?: Vehicle) {
    setCustomerForVehicles(customer)
    setVehicleToEdit(vehicle ?? null)
    setVehicleCar(vehicle?.car ?? '')
    setVehiclePlate(vehicle?.plate ?? '')
  }

  function handleSaveVehicle() {
    if (!customerForVehicles) return

    upsertVehicle({
      id: vehicleToEdit?.id,
      customerId: customerForVehicles.id,
      car: vehicleCar.trim(),
      plate: vehiclePlate.trim().toUpperCase(),
    })
    setStoredQuotes([...quotes])
    setPage(1)
    setCustomerForVehicles(null)
    setVehicleToEdit(null)
    setVehicleCar('')
    setVehiclePlate('')
  }

  function handleDeleteVehicle() {
    if (!vehicleToDelete) return

    deleteVehicle(vehicleToDelete.id)
    setStoredQuotes([...quotes])
    setVehicleToDelete(null)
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
          {customerForVehicles && (
            <div className="space-y-4">
              <div className="space-y-2">
                {getCustomerVehicles(customerForVehicles.id).map((vehicle) => (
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
                    placeholder="Marca e modelo"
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
                      setVehiclePlate(event.target.value.toUpperCase())
                    }
                    placeholder="ABC-1234"
                    value={vehiclePlate}
                  />
                </div>
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Fechar</AlertDialogCancel>
            <AlertDialogAction
              disabled={!vehicleCar.trim() || !vehiclePlate.trim()}
              onClick={handleSaveVehicle}
            >
              {vehicleToEdit ? 'Salvar veículo' : 'Adicionar veículo'}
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
                ? `A exclusão de ${vehicleToDelete.car} (${vehicleToDelete.plate}) também removerá os orçamentos vinculados a este veículo.`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-700 text-white hover:bg-red-800"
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
