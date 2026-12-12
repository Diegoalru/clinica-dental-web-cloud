import PageContainer from '@/components/common/PageContainer'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import LoadingState from '@/components/ui/LoadingState'
import PageHeader from '@/components/ui/PageHeader'
import StatusBadge from '@/components/ui/StatusBadge'
import BlocksTable from '../components/BlocksTable'
import WeeklyScheduleTable from '../components/WeeklyScheduleTable'
import { useMySchedule } from '../hooks/useMySchedule'

/** Mi horario (odontólogo): horario semanal, bloqueos y servicios habilitados, en solo lectura. */
function MySchedulePage() {
  const { dentist, error, retry } = useMySchedule()

  if (!dentist) {
    return (
      <PageContainer>
        {error ? (
          <Alert tone="error" title="No se pudo cargar su horario">
            {error}{' '}
            <Button variant="link" onClick={retry}>
              Reintentar
            </Button>
          </Alert>
        ) : (
          <LoadingState label="Cargando su horario…" />
        )}
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Odontólogo"
        title="Mi horario"
        description={`${dentist.specialty} · Licencia ${dentist.licenseNumber}`}
      />

      <Alert tone="info">Para cambiar su horario, bloqueos o servicios habilitados, comuníquese con la administración.</Alert>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card title="Horario semanal" padding={false}>
          <WeeklyScheduleTable schedules={dentist.schedules} />
        </Card>

        <div className="space-y-6">
          <Card title="Servicios habilitados" description="Solo estos servicios se pueden agendar con usted.">
            {dentist.services.length === 0 ? (
              <p className="text-sm text-slate-500">Todavía no tiene servicios habilitados.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {dentist.services.map((service) => (
                  <li key={service.id}>
                    <StatusBadge tone="sky" dot={false}>
                      {service.name}
                    </StatusBadge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Bloqueos próximos" padding={false}>
            <BlocksTable blocks={dentist.blocks} />
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}

export default MySchedulePage
