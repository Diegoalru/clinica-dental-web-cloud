import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useForm } from 'react-hook-form'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import FormField from '@/components/ui/FormField'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { applyApiErrors } from '@/utils/formErrors'
import { registerRules } from '../validation/authRules'

const FIELDS = ['email', 'password', 'confirmPassword', 'acceptsDataConsent']

function ActivatePatientPage() {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token'))
  const [formError, setFormError] = useState(null)
  const { activatePatient } = useAuth()
  const form = useForm({ defaultValues: {
    email: '', password: '', confirmPassword: '', acceptsDataConsent: false,
  } })

  // El fragmento no viaja al servidor; se quita también del historial al abrir el formulario.
  useEffect(() => {
    if (token) window.history.replaceState(window.history.state, '',
      window.location.pathname + window.location.search)
  }, [token])

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      await activatePatient({ ...values, token })
    } catch (error) {
      setFormError(applyApiErrors(error, form.setError, FIELDS))
    }
  })

  if (!token) {
    return <section className="space-y-4">
      <h1 className="text-2xl font-semibold text-slate-900">Enlace de invitación incompleto</h1>
      <Alert tone="error">Solicite a recepción un enlace nuevo para activar su cuenta.</Alert>
      <Link to={ROUTES.LOGIN} className="text-sm font-medium text-brand-700 underline">Ir a iniciar sesión</Link>
    </section>
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Activar cuenta de paciente</h1>
      <p className="mt-1 text-sm text-slate-500">Defina el correo y la contraseña con los que ingresará al portal.</p>
      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField label="Correo electrónico" type="email" autoComplete="email"
          error={form.formState.errors.email?.message} {...form.register('email', registerRules.email)} />
        <FormField label="Contraseña" type="password" autoComplete="new-password"
          hint="Entre 8 y 72 caracteres, con al menos una letra y un número."
          error={form.formState.errors.password?.message} {...form.register('password', registerRules.password)} />
        <FormField label="Confirmar contraseña" type="password" autoComplete="new-password"
          error={form.formState.errors.confirmPassword?.message}
          {...form.register('confirmPassword', registerRules.confirmPassword)} />
        <Checkbox label="Acepto el tratamiento de mis datos personales."
          error={form.formState.errors.acceptsDataConsent?.message}
          {...form.register('acceptsDataConsent', registerRules.acceptsDataConsent)} />
        <Button type="submit" size="lg" loading={form.formState.isSubmitting} className="w-full">
          Activar cuenta
        </Button>
      </form>
      <p className="mt-6 text-sm text-slate-600">¿Ya tiene cuenta?{' '}
        <Link to={ROUTES.LOGIN} className="font-medium text-brand-700 underline-offset-4 hover:underline">
          Inicie sesión
        </Link>
      </p>
    </section>
  )
}

export default ActivatePatientPage
