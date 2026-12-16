import { useState, type SubmitEvent } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import {
  loadWorkshopSettings,
  workshopSettingsStorageKey,
  type WorkshopSettings,
} from '../lib/workshop-settings'

type TextFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'email' | 'tel'
  className?: string
}

function TextField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  className,
}: TextFieldProps) {
  return (
    <label className={`grid min-w-0 gap-1.5 ${className ?? ''}`} htmlFor={id}>
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <Input
        className="h-10 border-slate-200 bg-white text-slate-900"
        id={id}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />
    </label>
  )
}

export function Settings() {
  const [loadedSettings] = useState(loadWorkshopSettings)
  const [settings, setSettings] = useState(loadedSettings.settings)
  const [savedSettings, setSavedSettings] = useState(loadedSettings.settings)
  const [feedback, setFeedback] = useState(loadedSettings.feedback)

  function updateField(field: keyof WorkshopSettings, value: string) {
    setSettings((current) => ({ ...current, [field]: value }))
    setFeedback('')
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      window.localStorage.setItem(
        workshopSettingsStorageKey,
        JSON.stringify(settings),
      )
    } catch {
      setFeedback('Não foi possível salvar as configurações. Tente novamente.')
      return
    }

    setSavedSettings(settings)
    setFeedback('Alterações salvas com sucesso.')
  }

  function handleCancel() {
    setSettings(savedSettings)
    setFeedback('Alterações descartadas.')
  }

  return (
    <main className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Configurações da Oficina
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Gerencie os dados que aparecem nos orçamentos da sua oficina.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            className="h-10"
            onClick={handleCancel}
            type="button"
            variant="outline"
          >
            <RotateCcw aria-hidden="true" />
            Cancelar
          </Button>
          <Button
            className="h-10 bg-slate-800 px-4 text-white hover:bg-slate-700"
            form="workshop-settings-form"
            type="submit"
          >
            <Save aria-hidden="true" />
            Salvar alterações
          </Button>
        </div>
      </div>

      <form
        className="grid items-stretch gap-5 lg:grid-cols-2"
        id="workshop-settings-form"
        onSubmit={handleSubmit}
      >
        <section
          aria-labelledby="workshop-data-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-start-1 lg:row-start-1"
        >
          <h2
            className="mb-5 text-base font-semibold tracking-wide text-slate-900"
            id="workshop-data-heading"
          >
            Dados da oficina
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="workshop-name"
              label="Nome da oficina"
              onChange={(value) => updateField('workshopName', value)}
              value={settings.workshopName}
            />
            <TextField
              id="tax-id"
              label="CNPJ / Razão social"
              onChange={(value) => updateField('taxId', value)}
              value={settings.taxId}
            />
            <TextField
              className="sm:col-span-2"
              id="email"
              label="E-mail"
              onChange={(value) => updateField('email', value)}
              type="email"
              value={settings.email}
            />
            <TextField
              id="phone"
              label="Telefone 1"
              onChange={(value) => updateField('phone', value)}
              type="tel"
              value={settings.phone}
            />
            <TextField
              id="whatsapp"
              label="Telefone 2 (WhatsApp)"
              onChange={(value) => updateField('whatsapp', value)}
              type="tel"
              value={settings.whatsapp}
            />
            <h3 className="mt-2 border-t border-slate-100 pt-4 text-sm font-semibold text-slate-800 sm:col-span-2">
              Dados de pagamento
            </h3>
            <TextField
              id="pix-key"
              label="Chave PIX"
              onChange={(value) => updateField('pixKey', value)}
              value={settings.pixKey}
            />
            <TextField
              id="beneficiary"
              label="Banco / Beneficiário"
              onChange={(value) => updateField('beneficiary', value)}
              value={settings.beneficiary}
            />
          </div>
        </section>

        <section
          aria-labelledby="address-heading"
          className="h-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-start-2 lg:row-start-1"
        >
          <h2
            className="mb-5 text-base font-semibold tracking-wide text-slate-900"
            id="address-heading"
          >
            Endereço
          </h2>
          <div className="grid gap-4">
            <TextField
              id="street"
              label="Rua / Logradouro"
              onChange={(value) => updateField('street', value)}
              value={settings.street}
            />
            <TextField
              id="street-number"
              label="Número"
              onChange={(value) => updateField('streetNumber', value)}
              value={settings.streetNumber}
            />
            <TextField
              id="neighborhood"
              label="Bairro"
              onChange={(value) => updateField('neighborhood', value)}
              value={settings.neighborhood}
            />
            <TextField
              id="city"
              label="Cidade"
              onChange={(value) => updateField('city', value)}
              value={settings.city}
            />
            <TextField
              id="state"
              label="Estado"
              onChange={(value) => updateField('state', value)}
              value={settings.state}
            />
          </div>
        </section>

      </form>

      <p aria-live="polite" className="min-h-5 text-sm text-emerald-700">
        {feedback}
      </p>
    </main>
  )
}
