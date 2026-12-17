import { quotes } from './quotes'

export type Vehicle = {
  id: string
  customerId: string
  car: string
  plate: string
}

export type Customer = {
  id: string
  name: string
  phone: string
  lastQuoteDate: string | null
}

export const customers: Customer[] = [
  {
    id: '1',
    name: 'Rioner',
    phone: '(43) 99999-1234',
    lastQuoteDate: '2026-11-26',
  },
  {
    id: '2',
    name: 'Eduardo Silva',
    phone: '(43) 98888-5678',
    lastQuoteDate: '2026-11-26',
  },
  {
    id: '3',
    name: 'Mariana Costa',
    phone: '(43) 99111-2233',
    lastQuoteDate: '2026-11-25',
  },
  {
    id: '4',
    name: 'Marcos Souza',
    phone: '(43) 99666-4455',
    lastQuoteDate: '2026-11-24',
  },
  {
    id: '5',
    name: 'Ana Paula',
    phone: '(43) 98444-7788',
    lastQuoteDate: '2026-11-20',
  },
  {
    id: '6',
    name: 'Carlos Mendes',
    phone: '(43) 99777-1020',
    lastQuoteDate: '2026-11-18',
  },
  {
    id: '7',
    name: 'Juliana Ribeiro',
    phone: '(43) 98222-3344',
    lastQuoteDate: '2026-11-15',
  },
  {
    id: '8',
    name: 'Paulo Henrique',
    phone: '(43) 99333-5566',
    lastQuoteDate: '2026-12-02',
  },
]

export const vehicles: Vehicle[] = [
  { id: 'vehicle-1-bmw', customerId: '1', car: 'BMW X3', plate: 'RION-123' },
  { id: 'vehicle-1-honda', customerId: '1', car: 'Honda Civic', plate: 'RIO2-456' },
  { id: 'vehicle-1-toro', customerId: '1', car: 'Fiat Toro', plate: 'RIO3-789' },
  { id: 'vehicle-2-fiesta', customerId: '2', car: 'Ford Fiesta', plate: 'EDU-456' },
  { id: 'vehicle-2-gol', customerId: '2', car: 'Volkswagen Gol', plate: 'EDU2-123' },
  { id: 'vehicle-3-onix', customerId: '3', car: 'Chevrolet Onix', plate: 'MAR-789' },
  { id: 'vehicle-4-gol', customerId: '4', car: 'Volkswagen Gol', plate: 'MAR-321' },
  { id: 'vehicle-5-uno', customerId: '5', car: 'Fiat Uno', plate: 'ANA-098' },
  { id: 'vehicle-6-civic', customerId: '6', car: 'Honda Civic', plate: 'CAR-654' },
  { id: 'vehicle-7-corolla', customerId: '7', car: 'Toyota Corolla', plate: 'JUL-147' },
  { id: 'vehicle-8-sandero', customerId: '8', car: 'Renault Sandero', plate: 'PAU-258' },
]

export function getCustomerVehicles(customerId: string) {
  return vehicles.filter((vehicle) => vehicle.customerId === customerId)
}

export function upsertVehicle(vehicle: Omit<Vehicle, 'id'> & { id?: string }) {
  if (vehicle.id) {
    const index = vehicles.findIndex((entry) => entry.id === vehicle.id)
    if (index !== -1) {
      vehicles[index] = { ...vehicle, id: vehicle.id }
    }
    return
  }

  vehicles.push({
    ...vehicle,
    id: crypto.randomUUID(),
  })
}

export function deleteVehicle(vehicleId: string) {
  const vehicleIndex = vehicles.findIndex((vehicle) => vehicle.id === vehicleId)
  if (vehicleIndex === -1) return

  vehicles.splice(vehicleIndex, 1)
  for (let index = quotes.length - 1; index >= 0; index -= 1) {
    if (quotes[index].vehicleId === vehicleId) quotes.splice(index, 1)
  }
}

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
}

export function deleteCustomerAndQuotes(customerId: string, customerName: string) {
  const customerIndex = customers.findIndex(
    (customer) => customer.id === customerId,
  )
  if (customerIndex !== -1) customers.splice(customerIndex, 1)

  for (let index = vehicles.length - 1; index >= 0; index -= 1) {
    if (vehicles[index].customerId === customerId) vehicles.splice(index, 1)
  }

  const normalizedName = normalizeText(customerName)
  for (let index = quotes.length - 1; index >= 0; index -= 1) {
    const quote = quotes[index]
    if (
      quote.customerId === customerId ||
      (!quote.customerId && normalizeText(quote.customerName) === normalizedName)
    ) {
      quotes.splice(index, 1)
    }
  }
}
