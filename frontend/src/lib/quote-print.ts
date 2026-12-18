import type { Quote } from '../mocks/quotes'

function sanitizeFilenamePart(value: string) {
  return Array.from(value.trim(), (character) => {
    const codePoint = character.codePointAt(0) ?? 0
    return codePoint < 32 || '<>:"/\\|?*'.includes(character)
      ? '-'
      : character
  })
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/[. ]+$/g, '')
}

export function printQuotePdf(quote: Pick<Quote, 'customerName' | 'car'>) {
  const filename = ['Orçamento', quote.customerName, quote.car]
    .map(sanitizeFilenamePart)
    .filter(Boolean)
    .join(' - ')
  const previousTitle = document.title

  document.title = filename || 'Orçamento'
  window.setTimeout(() => {
    try {
      window.print()
    } finally {
      document.title = previousTitle
    }
  }, 0)
}
