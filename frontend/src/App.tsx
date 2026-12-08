import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './components/AppLayout'
import { Customers } from './pages/Customers'
import { Login } from './pages/Login'
import { QuoteForm } from './pages/QuoteForm'
import { QuotesHistory } from './pages/QuotesHistory'
import { Settings } from './pages/Settings'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route element={<AppLayout />}>
          <Route path="/quotes" element={<QuotesHistory />} />
          <Route path="/quotes/new" element={<QuoteForm />} />
          <Route path="/quotes/:quoteId/edit" element={<QuoteForm />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
