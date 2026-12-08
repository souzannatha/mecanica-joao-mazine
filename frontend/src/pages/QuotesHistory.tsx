import { useNavigate } from 'react-router'
import { Button } from '../components/ui/button'

export function QuotesHistory() {
  const navigate = useNavigate()

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold">Histórico de orçamentos</h1>
      <Button onClick={() => navigate('/')}>Voltar</Button>
    </main>
  )
}
