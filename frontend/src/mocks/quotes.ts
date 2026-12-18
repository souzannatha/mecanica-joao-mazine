export type QuoteItem = {
  id: string
  quantity: string
  description: string
  unitPrice: string
}

export type Quote = {
  id: string
  number?: string
  customerId?: string
  vehicleId?: string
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

export const quotes: Quote[] = [
  {
    id: 'quote-rioner-1',
    customerId: '1',
    vehicleId: 'vehicle-1-bmw',
    createdAt: '2026-11-26T10:30:00',
    customerName: 'Rioner',
    phone: '(43) 99999-1234',
    address: 'Rua das Palmeiras, 240',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'BMW X3',
    plate: 'RION-123',
    items: [
      { id: 'quote-rioner-1-1', quantity: '1', description: 'Troca de óleo do motor', unitPrice: '420.00' },
      { id: 'quote-rioner-1-2', quantity: '1', description: 'Filtro de óleo', unitPrice: '185.00' },
      { id: 'quote-rioner-1-3', quantity: '1', description: 'Alinhamento 3D', unitPrice: '160.00' },
    ],
    includeNotes: true,
    notes: 'O óleo deve ser revisado após 1.000 km.',
  },
  {
    id: 'quote-rioner-2',
    customerId: '1',
    vehicleId: 'vehicle-1-honda',
    createdAt: '2026-09-14T15:20:00',
    customerName: 'Rioner',
    phone: '(43) 99999-1234',
    address: 'Rua das Palmeiras, 240',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'BMW X3',
    plate: 'RION-123',
    items: [
      { id: 'quote-rioner-2-1', quantity: '2', description: 'Pastilha de freio dianteira', unitPrice: '390.00' },
      { id: 'quote-rioner-2-2', quantity: '1', description: 'Serviço de troca de pastilhas', unitPrice: '280.00' },
    ],
    includeNotes: false,
    notes: '',
  },
  {
    id: 'quote-eduardo-1',
    customerId: '2',
    vehicleId: 'vehicle-2-fiesta',
    createdAt: '2026-11-26T09:10:00',
    customerName: 'Eduardo Silva',
    phone: '(43) 98888-5678',
    address: 'Avenida Brasil, 580',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Ford Fiesta',
    plate: 'EDU-456',
    items: [
      { id: 'quote-eduardo-1-1', quantity: '1', description: 'Diagnóstico eletrônico', unitPrice: '150.00' },
      { id: 'quote-eduardo-1-2', quantity: '1', description: 'Limpeza de bicos injetores', unitPrice: '320.00' },
      { id: 'quote-eduardo-1-3', quantity: '1', description: 'Troca de vela de ignição', unitPrice: '240.00' },
    ],
    includeNotes: true,
    notes: 'Retornar caso a luz de injeção acenda novamente.',
  },
  {
    id: 'quote-eduardo-2',
    customerId: '2',
    vehicleId: 'vehicle-2-gol',
    createdAt: '2026-10-08T14:45:00',
    customerName: 'Eduardo Silva',
    phone: '(43) 98888-5678',
    address: 'Avenida Brasil, 580',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Ford Fiesta',
    plate: 'EDU-456',
    items: [
      { id: 'quote-eduardo-2-1', quantity: '1', description: 'Revisão de freios', unitPrice: '260.00' },
      { id: 'quote-eduardo-2-2', quantity: '1', description: 'Líquido de freio', unitPrice: '95.00' },
    ],
    includeNotes: false,
    notes: '',
  },
  {
    id: 'quote-mariana-1',
    customerId: '3',
    createdAt: '2026-11-25T11:20:00',
    customerName: 'Mariana Costa',
    phone: '(43) 99111-2233',
    address: 'Rua São João, 75',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Chevrolet Onix',
    plate: 'MAR-789',
    items: [
      { id: 'quote-mariana-1-1', quantity: '1', description: 'Troca da correia dentada', unitPrice: '780.00' },
      { id: 'quote-mariana-1-2', quantity: '1', description: 'Bomba d’água', unitPrice: '340.00' },
      { id: 'quote-mariana-1-3', quantity: '1', description: 'Mão de obra', unitPrice: '450.00' },
    ],
    includeNotes: true,
    notes: 'Recomendado substituir também as polias.',
  },
  {
    id: 'quote-mariana-2',
    customerId: '3',
    createdAt: '2026-08-19T16:05:00',
    customerName: 'Mariana Costa',
    phone: '(43) 99111-2233',
    address: 'Rua São João, 75',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Chevrolet Onix',
    plate: 'MAR-789',
    items: [
      { id: 'quote-mariana-2-1', quantity: '1', description: 'Troca de bateria', unitPrice: '560.00' },
      { id: 'quote-mariana-2-2', quantity: '1', description: 'Teste do sistema elétrico', unitPrice: '120.00' },
    ],
    includeNotes: false,
    notes: '',
  },
  {
    id: 'quote-marcos-1',
    customerId: '4',
    createdAt: '2026-11-24T08:40:00',
    customerName: 'Marcos Souza',
    phone: '(43) 99666-4455',
    address: 'Rua Minas Gerais, 315',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Volkswagen Gol',
    plate: 'MAR-321',
    items: [
      { id: 'quote-marcos-1-1', quantity: '2', description: 'Pneu aro 14', unitPrice: '380.00' },
      { id: 'quote-marcos-1-2', quantity: '1', description: 'Balanceamento', unitPrice: '90.00' },
      { id: 'quote-marcos-1-3', quantity: '1', description: 'Alinhamento', unitPrice: '140.00' },
    ],
    includeNotes: true,
    notes: 'Consultar calibragem após 7 dias.',
  },
  {
    id: 'quote-marcos-2',
    customerId: '4',
    createdAt: '2026-07-22T13:30:00',
    customerName: 'Marcos Souza',
    phone: '(43) 99666-4455',
    address: 'Rua Minas Gerais, 315',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Volkswagen Gol',
    plate: 'MAR-321',
    items: [
      { id: 'quote-marcos-2-1', quantity: '1', description: 'Troca de embreagem', unitPrice: '950.00' },
      { id: 'quote-marcos-2-2', quantity: '1', description: 'Kit de embreagem', unitPrice: '680.00' },
    ],
    includeNotes: false,
    notes: '',
  },
  {
    id: 'quote-ana-1',
    customerId: '5',
    createdAt: '2026-11-20T10:15:00',
    customerName: 'Ana Paula',
    phone: '(43) 98444-7788',
    address: 'Rua Paraná, 190',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Fiat Uno',
    plate: 'ANA-098',
    items: [
      { id: 'quote-ana-1-1', quantity: '1', description: 'Revisão dos 10.000 km', unitPrice: '280.00' },
      { id: 'quote-ana-1-2', quantity: '1', description: 'Filtro de ar condicionado', unitPrice: '135.00' },
    ],
    includeNotes: true,
    notes: 'Lavar o filtro caso o ar não tenha refrigerado.',
  },
  {
    id: 'quote-ana-2',
    customerId: '5',
    createdAt: '2026-06-11T17:00:00',
    customerName: 'Ana Paula',
    phone: '(43) 98444-7788',
    address: 'Rua Paraná, 190',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Fiat Uno',
    plate: 'ANA-098',
    items: [
      { id: 'quote-ana-2-1', quantity: '1', description: 'Troca de amortecedores', unitPrice: '820.00' },
      { id: 'quote-ana-2-2', quantity: '1', description: 'Alinhamento', unitPrice: '140.00' },
    ],
    includeNotes: false,
    notes: '',
  },
  {
    id: 'quote-carlos-1',
    customerId: '6',
    createdAt: '2026-11-18T14:10:00',
    customerName: 'Carlos Mendes',
    phone: '(43) 99777-1020',
    address: 'Avenida 9 de Janeiro, 920',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Honda Civic',
    plate: 'CAR-654',
    items: [
      { id: 'quote-carlos-1-1', quantity: '1', description: 'Troca de óleo sintético', unitPrice: '510.00' },
      { id: 'quote-carlos-1-2', quantity: '1', description: 'Filtro de óleo', unitPrice: '210.00' },
      { id: 'quote-carlos-1-3', quantity: '1', description: 'Inspeção geral', unitPrice: '180.00' },
    ],
    includeNotes: true,
    notes: 'Próxima troca recomendada em 10.000 km.',
  },
  {
    id: 'quote-carlos-2',
    customerId: '6',
    createdAt: '2026-05-27T09:50:00',
    customerName: 'Carlos Mendes',
    phone: '(43) 99777-1020',
    address: 'Avenida 9 de Janeiro, 920',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Honda Civic',
    plate: 'CAR-654',
    items: [
      { id: 'quote-carlos-2-1', quantity: '1', description: 'Limpeza do ar-condicionado', unitPrice: '220.00' },
      { id: 'quote-carlos-2-2', quantity: '1', description: 'Filtro de cabine', unitPrice: '145.00' },
    ],
    includeNotes: false,
    notes: '',
  },
  {
    id: 'quote-juliana-1',
    customerId: '7',
    createdAt: '2026-11-15T16:25:00',
    customerName: 'Juliana Ribeiro',
    phone: '(43) 98222-3344',
    address: 'Rua Rio Branco, 430',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Toyota Corolla',
    plate: 'JUL-147',
    items: [
      { id: 'quote-juliana-1-1', quantity: '1', description: 'Substituição da bateria', unitPrice: '690.00' },
      { id: 'quote-juliana-1-2', quantity: '1', description: 'Teste do alternador', unitPrice: '130.00' },
    ],
    includeNotes: true,
    notes: 'Verificar a carga da bateria em 30 dias.',
  },
  {
    id: 'quote-juliana-2',
    customerId: '7',
    createdAt: '2026-04-30T11:35:00',
    customerName: 'Juliana Ribeiro',
    phone: '(43) 98222-3344',
    address: 'Rua Rio Branco, 430',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Toyota Corolla',
    plate: 'JUL-147',
    items: [
      { id: 'quote-juliana-2-1', quantity: '1', description: 'Troca de fluido de arrefecimento', unitPrice: '180.00' },
      { id: 'quote-juliana-2-2', quantity: '1', description: 'Teste de estanqueidade', unitPrice: '120.00' },
      { id: 'quote-juliana-2-3', quantity: '1', description: 'Troca da tampa do reservatório', unitPrice: '95.00' },
    ],
    includeNotes: false,
    notes: '',
  },
  {
    id: 'quote-paulo-1',
    customerId: '8',
    createdAt: '2026-12-02T09:25:00',
    customerName: 'Paulo Henrique',
    phone: '(43) 99333-5566',
    address: 'Rua Santa Catarina, 128',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Renault Sandero',
    plate: 'PAU-258',
    items: [
      { id: 'quote-paulo-1-1', quantity: '1', description: 'Troca da caixa de direção', unitPrice: '1250.00' },
      { id: 'quote-paulo-1-2', quantity: '1', description: 'Alinhamento e balanceamento', unitPrice: '230.00' },
    ],
    includeNotes: true,
    notes: 'Aguardar aprovação antes da substituição.',
  },
  {
    id: 'quote-paulo-2',
    customerId: '8',
    createdAt: '2026-10-21T15:15:00',
    customerName: 'Paulo Henrique',
    phone: '(43) 99333-5566',
    address: 'Rua Santa Catarina, 128',
    city: 'Cornélio Procópio',
    state: 'PR',
    car: 'Renault Sandero',
    plate: 'PAU-258',
    items: [
      { id: 'quote-paulo-2-1', quantity: '1', description: 'Troca dos discos de freio', unitPrice: '480.00' },
      { id: 'quote-paulo-2-2', quantity: '1', description: 'Pastilhas de freio', unitPrice: '350.00' },
      { id: 'quote-paulo-2-3', quantity: '1', description: 'Serviço de instalação', unitPrice: '220.00' },
    ],
    includeNotes: false,
    notes: '',
  },
]

export function upsertQuote(quote: Quote) {
  const quoteIndex = quotes.findIndex((entry) => entry.id === quote.id)
  if (quoteIndex === -1) {
    quotes.push(quote)
    return
  }

  quotes[quoteIndex] = quote
}
