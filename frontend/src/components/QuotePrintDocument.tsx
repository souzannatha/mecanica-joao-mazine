import type { Quote } from '../mocks/quotes'
import type { WorkshopSettings } from '../lib/workshop-settings'

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const dateFormatter = new Intl.DateTimeFormat('pt-BR')

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Data indisponível'
    : dateFormatter.format(date)
}

function formatAddress(settings: WorkshopSettings) {
  const street = [settings.street, settings.streetNumber]
    .filter((part) => part.trim())
    .join(', ')
  const city = [settings.city, settings.state]
    .filter((part) => part.trim())
    .join(' - ')

  return [
    street,
    settings.neighborhood,
    city,
  ]
    .filter((part) => part.trim())
    .join(' - ')
}

type QuotePrintDocumentProps = {
  quote: Quote | null
  number: string
  settings: WorkshopSettings
}

export function QuotePrintDocument({
  quote,
  number,
  settings,
}: QuotePrintDocumentProps) {
  if (!quote) return null

  const brandName = settings.workshopName.replace(/\s+AUTO MECÂNICA$/i, '')
  const total = quote.items.reduce(
    (sum, item) =>
      sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0,
  )
  const paymentDetails = [
    settings.pixKey.trim() ? `Chave PIX: ${settings.pixKey.trim()}` : '',
    settings.beneficiary.trim()
      ? `Beneficiário: ${settings.beneficiary.trim()}`
      : '',
  ].filter((detail) => detail !== '')

  return (
    <article aria-label="Orçamento para impressão" className="quote-print-document">
      <header className="quote-print-header">
        <h1 className="quote-print-brand">{brandName}</h1>
        <p className="quote-print-subtitle">AUTO MECÂNICA</p>
        <p className="quote-print-contact">
          E-mail: {settings.email} &nbsp; | &nbsp; Fone: {settings.phone}
          {settings.whatsapp && ` / ${settings.whatsapp}`}
        </p>
        <p className="quote-print-business-details">
          {settings.taxId}
          <br />
          {formatAddress(settings)}
        </p>
        {paymentDetails.length > 0 && (
          <p className="quote-print-payment-details">
            {paymentDetails.join(' | ')}
          </p>
        )}
      </header>

      <section aria-label="Dados do orçamento" className="quote-print-summary">
        <div className="quote-print-summary-title">
          <h2>ORÇAMENTO</h2>
          <p>
            <strong>Nº:</strong> {number}
          </p>
        </div>
        <div className="quote-print-fields">
          <p className="quote-print-field quote-print-field-wide">
            <strong>Data de emissão:</strong> {formatDate(quote.createdAt)}
          </p>
          <p className="quote-print-field quote-print-field-wide">
            <strong>Cliente:</strong> {quote.customerName || 'Não informado'}
          </p>
          <p className="quote-print-field quote-print-field-wide">
            <strong>Endereço:</strong> {quote.address || 'Não informado'}
          </p>
          <p className="quote-print-field">
            <strong>Cidade:</strong> {quote.city || 'Não informado'}
          </p>
          <p className="quote-print-field">
            <strong>Estado:</strong> {quote.state || 'Não informado'}
          </p>
          <p className="quote-print-field quote-print-field-wide">
            <strong>Carro:</strong>{' '}
            {[quote.car, quote.plate && `Placa: ${quote.plate}`]
              .filter(Boolean)
              .join(' - ') || 'Não informado'}
          </p>
          <p className="quote-print-field quote-print-field-wide">
            <strong>Fone:</strong> {quote.phone || 'Não informado'}
          </p>
        </div>
      </section>

      <table className="quote-print-items">
        <thead>
          <tr>
            <th className="quote-print-quantity">QUANT.</th>
            <th>DISCRIMINAÇÃO</th>
            <th className="quote-print-unit-price">P. UNIT.</th>
            <th className="quote-print-item-total">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          {quote.items.map((item) => {
            const itemTotal =
              (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0)

            return (
              <tr key={item.id}>
                <td className="quote-print-quantity">{item.quantity}</td>
                <td>{item.description || '—'}</td>
                <td className="quote-print-unit-price">
                  {currencyFormatter.format(Number(item.unitPrice) || 0)}
                </td>
                <td className="quote-print-item-total">
                  {currencyFormatter.format(itemTotal)}
                </td>
              </tr>
            )
          })}
          {quote.items.length === 0 && (
            <tr>
              <td colSpan={4}>Nenhum item informado.</td>
            </tr>
          )}
        </tbody>
      </table>

      {quote.includeNotes && quote.notes.trim() && (
        <p className="quote-print-notes">
          <strong>Observações:</strong> {quote.notes}
        </p>
      )}

      <footer className="quote-print-footer">
        <div className="quote-print-total-row">
          <strong>NÃO VALE COMO RECIBO</strong>
          <div className="quote-print-total">
            <span>TOTAL R$</span>
            <strong>{currencyFormatter.format(total)}</strong>
          </div>
        </div>
        <div className="quote-print-signatures">
          <div>
            <span />
            Assinatura do Cliente
          </div>
          <div>
            <span />
            Assinatura do Responsável
          </div>
        </div>
      </footer>
    </article>
  )
}
