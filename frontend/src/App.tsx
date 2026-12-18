import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import { Button } from './components/ui/button'
import { AppLayout } from './components/AppLayout'
import { AuthProvider } from './contexts/AuthContext'
import { useAuth } from './contexts/useAuth'
import { Customers } from './pages/Customers'
import { Login } from './pages/Login'
import { QuoteForm } from './pages/QuoteForm'
import { QuotesHistory } from './pages/QuotesHistory'
import { Settings } from './pages/Settings'

function RequireAuth() {
  const { user } = useAuth()
  return user ? <Outlet /> : <Navigate to="/login" replace />
}

function GuestOnly() {
  const { user } = useAuth()
  return user ? <Navigate to="/customers" replace /> : <Login />
}

function AppRoutes() {
  const { isLoading, initializationError, retryInitialization } = useAuth()

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-100 px-4 text-sm text-stone-600">
        Verificando sua sessão...
      </main>
    )
  }

  if (initializationError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-100 px-4">
        <section className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">
            Não foi possível conectar
          </h1>
          <p className="mt-3 text-sm text-stone-600">{initializationError}</p>
          <Button
            className="mt-6 bg-slate-800 text-white hover:bg-slate-900"
            onClick={() => void retryInitialization()}
          >
            Tentar novamente
          </Button>
        </section>
      </main>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<GuestOnly />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/quotes" element={<QuotesHistory />} />
          <Route path="/quotes/new" element={<QuoteForm />} />
          <Route path="/quotes/:quoteId/edit" element={<QuoteForm />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
