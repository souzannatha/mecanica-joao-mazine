import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { ArrowRight, CarFront, Eye, EyeOff, Wrench } from 'lucide-react'
import loginImage from '@/images/img-login.avif'
import { useAuth } from '@/contexts/useAuth'
import { getApiErrorMessage } from '@/lib/api'
import { Button } from '../components/ui/button'

interface LoginFormValues {
  email: string
  password: string
  rememberMe: boolean
}

const inputClassName =
  'h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-slate-500 focus:ring-4 focus:ring-slate-900/5'

export function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const {
    clearErrors,
    handleSubmit,
    register,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  })

  const onSubmit = async ({
    email,
    password,
    rememberMe,
  }: LoginFormValues) => {
    try {
      await login({ email: email.trim(), password, rememberMe })
      navigate('/customers', { replace: true })
    } catch (error) {
      setError('root', {
        type: 'server',
        message: getApiErrorMessage(
          error,
          'Não foi possível entrar. Tente novamente.',
        ),
      })
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-stone-100 px-4 py-6 sm:px-6 sm:py-8 lg:flex-row lg:items-stretch lg:justify-center lg:p-8">
      <div className="mx-auto grid min-h-160 w-full flex-1 overflow-hidden rounded-4xl border border-stone-200/80 bg-stone-50 shadow-2xl lg:min-h-160 lg:flex-none lg:grid-cols-2">
        <aside className="relative hidden min-h-160 overflow-hidden bg-slate-900 lg:block">
          <img
            src={loginImage}
            alt="Mecânico trabalhando em um veículo dentro de uma oficina"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/40 to-slate-950/15" />
          <div className="relative flex h-full min-h-160 flex-col justify-between p-10 text-white xl:p-14">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
                <Wrench aria-hidden="true" className="size-5" />
              </span>
              <span className="text-sm font-semibold tracking-widest">
                JOÃO MAZINE
                <span className="mt-1 block text-xs font-normal tracking-widest text-white/70">
                  AUTO MECÂNICA
                </span>
              </span>
            </div>

            <div className="max-w-lg pb-2">
              <p className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-blue-100">
                <span className="h-px w-8 bg-blue-200/80" />
                Cuidado em cada detalhe
              </p>
              <h2 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
                Seu veículo em boas mãos.
              </h2>
              <p className="mt-5 max-w-md text-base leading-7 text-white/75">
                Organize os serviços e acompanhe os orçamentos da sua oficina em
                um só lugar.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-white/60">
              <CarFront aria-hidden="true" className="size-4" />
              <span>Sistema de gestão de orçamentos</span>
            </div>
          </div>
        </aside>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-12 xl:px-20">
          <div className="w-full max-w-md">
            <div className="mb-10 flex items-center gap-3 lg:hidden">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-slate-800 text-white">
                <Wrench aria-hidden="true" className="size-5" />
              </span>
              <span className="text-sm font-semibold tracking-widest text-slate-800">
                JOÃO MAZINE
                <span className="mt-1 block text-xs font-normal tracking-widest text-stone-500">
                  AUTO MECÂNICA
                </span>
              </span>
            </div>

            <div className="mb-8">
              <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-slate-500">
                Bem-vindo de volta
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                Acesse sua conta
              </h1>
              <p className="mt-3 text-sm leading-6 text-stone-600">
                Entre para gerenciar os clientes e orçamentos da oficina.
              </p>
            </div>

            <form
              className="space-y-5"
              onChange={() => clearErrors('root')}
              onSubmit={handleSubmit(onSubmit)}
              noValidate
            >
              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="email"
                >
                  E-mail
                </label>
                <input
                  autoComplete="email"
                  className={inputClassName}
                  id="email"
                  placeholder="seuemail@exemplo.com"
                  type="email"
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  aria-invalid={Boolean(errors.email)}
                  {...register('email', {
                    required: 'Informe seu e-mail.',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Informe um e-mail válido.',
                    },
                  })}
                />
                {errors.email && (
                  <p className="text-sm text-red-700" id="email-error">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label
                  className="text-sm font-medium text-slate-800"
                  htmlFor="password"
                >
                  Senha
                </label>
                <div className="relative">
                  <input
                    autoComplete="current-password"
                    className={`${inputClassName} pr-12`}
                    id="password"
                    placeholder="Digite sua senha"
                    type={isPasswordVisible ? 'text' : 'password'}
                    aria-describedby={
                      errors.password ? 'password-error' : undefined
                    }
                    aria-invalid={Boolean(errors.password)}
                    {...register('password', {
                      required: 'Informe sua senha.',
                    })}
                  />
                  <button
                    aria-label={
                      isPasswordVisible ? 'Ocultar senha' : 'Mostrar senha'
                    }
                    aria-pressed={isPasswordVisible}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-stone-500 transition hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
                    onClick={() => setIsPasswordVisible((visible) => !visible)}
                    type="button"
                  >
                    {isPasswordVisible ? (
                      <EyeOff aria-hidden="true" className="size-5" />
                    ) : (
                      <Eye aria-hidden="true" className="size-5" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-sm text-red-700" id="password-error">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex items-center pt-1">
                <label className="flex cursor-pointer items-center gap-3 text-sm text-stone-600">
                  <input
                    className="size-4 rounded border-stone-300 accent-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
                    type="checkbox"
                    {...register('rememberMe')}
                  />
                  Manter conectado neste aparelho
                </label>
              </div>

              {errors.root && (
                <p
                  aria-live="polite"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  role="alert"
                >
                  {errors.root.message}
                </p>
              )}

              <Button
                className="h-12 w-full rounded-xl bg-slate-800 text-sm font-semibold tracking-wide text-white shadow-sm transition hover:bg-slate-900 focus-visible:ring-slate-800/30"
                disabled={isSubmitting}
                type="submit"
              >
                <span>{isSubmitting ? 'Entrando...' : 'Entrar'}</span>
                <ArrowRight aria-hidden="true" className="ml-1 size-4" />
              </Button>
            </form>
          </div>
        </section>
      </div>
    </main>
  )
}
