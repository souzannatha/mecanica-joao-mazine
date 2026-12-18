import { useState } from 'react'
import { CarFront, LogOut, Menu, Power } from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '@/contexts/useAuth'
import { getApiErrorMessage } from '@/lib/api'
import { Button } from './ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

const navigationLinks = [
  { label: 'Clientes', to: '/customers' },
  { label: 'Orçamentos', to: '/quotes' },
  { label: 'Configurações', to: '/settings' },
]

export function Header() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    setLogoutError(null)
    try {
      await logout()
      setLogoutDialogOpen(false)
      navigate('/login', { replace: true })
    } catch (error) {
      setLogoutError(
        getApiErrorMessage(error, 'Não foi possível encerrar a sessão.'),
      )
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <header className="border-b border-slate-200 bg-stone-50 print:hidden">
      <AlertDialog
        onOpenChange={(open) => {
          setLogoutDialogOpen(open)
          if (!open) setLogoutError(null)
        }}
        open={logoutDialogOpen}
      >
        <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center px-4 py-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:px-6 lg:px-8">
          <Link
            aria-label="João Mazine Auto Mecânica - clientes"
            className="flex min-w-0 items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-700"
            to="/customers"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-white">
              <CarFront
                aria-hidden="true"
                className="size-6"
                strokeWidth={1.8}
              />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                João Mazine
              </span>
              <span className="mt-1 block text-[0.65rem] font-medium uppercase tracking-[0.16em] text-slate-500">
                Auto Mecânica
              </span>
            </span>
          </Link>

          <nav
            aria-label="Navegação principal"
            className="hidden items-center justify-center gap-1 md:flex"
          >
            {navigationLinks.map(({ label, to }) => (
              <NavLink
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 ${
                    isActive
                      ? 'bg-slate-200/70 font-medium text-slate-900'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
                key={to}
                to={to}
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex justify-self-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                className="inline-flex size-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 md:hidden"
                aria-label="Abrir menu de navegação"
                title="Abrir menu de navegação"
              >
                <Menu aria-hidden="true" className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="min-w-52"
                sideOffset={8}
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Navegação</DropdownMenuLabel>
                  {navigationLinks.map(({ label, to }) => (
                    <DropdownMenuItem
                      key={to}
                      render={
                        <NavLink
                          className={({ isActive }) =>
                            isActive ? 'font-medium text-slate-900' : ''
                          }
                          to={to}
                        />
                      }
                    >
                      {label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-red-700 focus:text-red-700"
                  onClick={() => setLogoutDialogOpen(true)}
                >
                  <LogOut aria-hidden="true" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <AlertDialogTrigger
              render={
                <Button
                  aria-label="Encerrar sessão"
                  className="hidden size-10 justify-self-end rounded-full text-slate-600 hover:bg-slate-100 hover:text-red-700 md:inline-flex"
                  size="icon"
                  title="Encerrar sessão"
                  variant="ghost"
                />
              }
            >
              <Power aria-hidden="true" className="size-5" />
            </AlertDialogTrigger>
          </div>

          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Encerrar sessão?</AlertDialogTitle>
              <AlertDialogDescription>
                Você será direcionado para a tela de login. Deseja continuar?
              </AlertDialogDescription>
              {logoutError && (
                <p aria-live="polite" className="text-sm text-red-700" role="alert">
                  {logoutError}
                </p>
              )}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Não, continuar conectado</AlertDialogCancel>
              <AlertDialogAction
                className="bg-slate-800 text-white hover:bg-slate-700"
                disabled={isLoggingOut}
                onClick={(event) => {
                  event.preventDefault()
                  void handleLogout()
                }}
              >
                {isLoggingOut ? 'Encerrando...' : 'Sim, encerrar'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </div>
      </AlertDialog>
    </header>
  )
}
