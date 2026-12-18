import { api } from './api'
import type { Quote, QuoteItem } from '../mocks/quotes'
import type { Pagination } from './customers-api'

export type QuoteApiItem = {
  id: string
  quantity: number
  description: string
  unitPrice: number
  total: number
}

export type QuoteApiRecord = {
  id: string
  number: string
  customerId: string
  vehicleId: string
  customerName: string
  phone: string
  address: string | null
  city: string | null
  state: string | null
  car: string
  plate: string
  includeNotes: boolean
  notes: string
  subtotal: number
  total: number
  createdAt: string
  items: QuoteApiItem[]
}

export type QuoteListResponse = {
  data: QuoteApiRecord[]
  pagination: Pagination
}

export type QuoteInput = {
  customerId: string
  vehicleId: string
  phone: string
  address: string
  city: string
  state?: string
  includeNotes: boolean
  notes: string
  items: Array<{
    quantity: number
    description: string
    unitPrice: number
  }>
}

export function toQuoteView(quote: QuoteApiRecord): Quote {
  return {
    id: quote.id,
    number: quote.number,
    customerId: quote.customerId,
    vehicleId: quote.vehicleId,
    createdAt: quote.createdAt,
    customerName: quote.customerName,
    phone: quote.phone,
    address: quote.address ?? '',
    city: quote.city ?? '',
    state: quote.state ?? '',
    car: quote.car,
    plate: quote.plate,
    items: quote.items.map((item) => ({
      id: item.id,
      quantity: String(item.quantity),
      description: item.description,
      unitPrice: (item.unitPrice / 100).toFixed(2),
    })),
    includeNotes: quote.includeNotes,
    notes: quote.notes,
  }
}

export function toQuoteInput(quote: {
  customerId: string
  vehicleId: string
  phone: string
  address: string
  city: string
  state: string
  includeNotes: boolean
  notes: string
  items: QuoteItem[]
}): QuoteInput {
  return {
    customerId: quote.customerId,
    vehicleId: quote.vehicleId,
    phone: quote.phone,
    address: quote.address,
    city: quote.city,
    state: quote.state.trim()
      ? quote.state.trim().toUpperCase()
      : undefined,
    includeNotes: quote.includeNotes,
    notes: quote.notes,
    items: quote.items.map((item) => ({
      quantity: Number(item.quantity),
      description: item.description,
      unitPrice: Math.round(Number(item.unitPrice) * 100),
    })),
  }
}

export async function listQuotes(
  params: {
    search?: string
    customerId?: string
    page: number
    pageSize: number
    sort?: string
  },
  signal?: AbortSignal,
) {
  const { data } = await api.get<QuoteListResponse>('/quotes', {
    params,
    signal,
  })
  return data
}

export async function getQuote(id: string, signal?: AbortSignal) {
  const { data } = await api.get<QuoteApiRecord>(`/quotes/${id}`, { signal })
  return data
}

export async function createQuote(input: QuoteInput) {
  const { data } = await api.post<QuoteApiRecord>('/quotes', input)
  return data
}

export async function updateQuote(id: string, input: QuoteInput) {
  const { data } = await api.put<QuoteApiRecord>(`/quotes/${id}`, input)
  return data
}

export async function deleteQuote(id: string) {
  await api.delete(`/quotes/${id}`)
}
