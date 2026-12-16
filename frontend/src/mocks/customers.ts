import { quotes } from './quotes'

export type Customer = {
  id: string
  name: string
  phone: string
  car: string
  plate: string
  lastQuoteDate: string | null
}

export const customers: Customer[] = [
  {
    id: '1',
    name: 'Rioner',
    phone: '(43) 99999-1234',
    car: 'BMW X3',
    plate: 'RION-123',
    lastQuoteDate: '2026-11-26',
  },
  {
    id: '2',
    name: 'Eduardo Silva',
    phone: '(43) 98888-5678',
    car: 'Ford Fiesta',
    plate: 'EDU-456',
    lastQuoteDate: '2026-11-26',
  },
  {
    id: '3',
    name: 'Mariana Costa',
    phone: '(43) 99111-2233',
    car: 'Chevrolet Onix',
    plate: 'MAR-789',
    lastQuoteDate: '2026-11-25',
  },
  {
    id: '4',
    name: 'Marcos Souza',
    phone: '(43) 99666-4455',
    car: 'Volkswagen Gol',
    plate: 'MAR-321',
    lastQuoteDate: '2026-11-24',
  },
  {
    id: '5',
    name: 'Ana Paula',
    phone: '(43) 98444-7788',
    car: 'Fiat Uno',
    plate: 'ANA-098',
    lastQuoteDate: '2026-11-20',
  },
  {
    id: '6',
    name: 'Carlos Mendes',
    phone: '(43) 99777-1020',
    car: 'Honda Civic',
    plate: 'CAR-654',
    lastQuoteDate: '2026-11-18',
  },
  {
    id: '7',
    name: 'Juliana Ribeiro',
    phone: '(43) 98222-3344',
    car: 'Toyota Corolla',
    plate: 'JUL-147',
    lastQuoteDate: '2026-11-15',
  },
  {
    id: '8',
    name: 'Paulo Henrique',
    phone: '(43) 99333-5566',
    car: 'Renault Sandero',
    plate: 'PAU-258',
    lastQuoteDate: '2026-12-02',
  },
]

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
