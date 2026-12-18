import { api } from './api'

export type Customer = {
  id: string
  name: string
  phone: string
  address: string | null
  city: string | null
  state: string | null
  lastQuoteDate: string | null
}

export type Vehicle = {
  id: string
  customerId: string
  car: string
  plate: string
}

export type CustomerWithVehicles = Customer & {
  vehicles: Vehicle[]
}

export type Pagination = {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export type CustomerListResponse = {
  data: Customer[]
  pagination: Pagination
}

export type CustomerInput = {
  name: string
  phone: string
  address?: string | null
  city?: string | null
  state?: string | null
}

export async function fetchCustomerPage(
  search: string,
  page: number,
  signal?: AbortSignal,
) {
  const response = await listCustomers(
    {
      search: search.trim() || undefined,
      page,
      pageSize: 10,
      sort: 'name',
    },
    signal,
  )
  const rows = await Promise.all(
    response.data.map(async (customer) => ({
      ...customer,
      vehicles: await listCustomerVehicles(customer.id, signal),
    })),
  )
  return { rows, pagination: response.pagination }
}

export async function listCustomers(
  params: { search?: string; page: number; pageSize: number; sort?: string },
  signal?: AbortSignal,
) {
  const { data } = await api.get<CustomerListResponse>('/customers', {
    params,
    signal,
  })
  return data
}

export async function getCustomer(id: string, signal?: AbortSignal) {
  const { data } = await api.get<Customer>(`/customers/${id}`, { signal })
  return data
}

export async function listCustomerVehicles(id: string, signal?: AbortSignal) {
  const { data } = await api.get<Vehicle[]>(`/customers/${id}/vehicles`, {
    signal,
  })
  return data
}

export async function createCustomer(input: CustomerInput) {
  const { data } = await api.post<Customer>('/customers', input)
  return data
}

export async function updateCustomer(id: string, input: CustomerInput) {
  const { data } = await api.patch<Customer>(`/customers/${id}`, input)
  return data
}

export async function deleteCustomer(id: string) {
  await api.delete(`/customers/${id}`)
}

export async function createVehicle(
  customerId: string,
  input: Pick<Vehicle, 'car' | 'plate'>,
) {
  const { data } = await api.post<Vehicle>(
    `/customers/${customerId}/vehicles`,
    input,
  )
  return data
}

export async function updateVehicle(
  customerId: string,
  vehicleId: string,
  input: Pick<Vehicle, 'car' | 'plate'>,
) {
  const { data } = await api.patch<Vehicle>(
    `/customers/${customerId}/vehicles/${vehicleId}`,
    input,
  )
  return data
}

export async function deleteVehicle(customerId: string, vehicleId: string) {
  await api.delete(`/customers/${customerId}/vehicles/${vehicleId}`)
}
