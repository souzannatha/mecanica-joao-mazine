export type QuoteItem = {
  id: string
  quantity: string
  description: string
  unitPrice: string
}

export type Quote = {
  id: string
  customerId?: string
  createdAt: string
  customerName: string
  phone: string
  address: string
  city: string
  state: string
  car: string
  plate: string
  items: QuoteItem[]
  includeNotes: boolean
  notes: string
}

export const quotes: Quote[] = []
