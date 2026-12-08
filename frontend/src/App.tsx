import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Customers } from './pages/Customers'
import { Login } from './pages/Login'
import { QuoteForm } from './pages/QuoteForm'
import { QuotesHistory } from './pages/QuotesHistory'
import { Settings } from './pages/Settings'
import { PageNavigation } from '@/pages/PageNavigation.tsx'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PageNavigation />} />
        <Route path="/login" element={<Login />} />
        <Route path="/quotes" element={<QuotesHistory />} />
        <Route path="/quotes/new" element={<QuoteForm />} />
        <Route path="/quotes/:quoteId/edit" element={<QuoteForm />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
