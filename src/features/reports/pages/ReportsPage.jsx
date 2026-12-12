import PageContainer from '@/components/common/PageContainer'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import FormField from '@/components/ui/FormField'
import LoadingState from '@/components/ui/LoadingState'
import PageHeader from '@/components/ui/PageHeader'
import Select from '@/components/ui/Select'
import Stat from '@/components/ui/Stat'
import Table, { Td, Th } from '@/components/ui/Table'
import StatusSeriesChart from '../components/StatusSeriesChart'
import { useAppointmentReport } from '../hooks/useAppointmentReport'
import {
  REPORT_GRANULARITY,
  REPORT_STATUS_OPTIONS,
  describePreviousPeriod,
  formatDayMonthYear,
  percent,
} from '../utils/reportMapper'

/** Reportes de consultas (administrador): filtros, indicadores, gráfico por semana o mes y desgloses. */
function ReportsPage() {
  const { field, options, optionsError, report, isLoading, error, apply, retry } = useAppointmentReport()

  return (
    <PageContainer>
      <PageHeader eyebrow="Administración" title="Reportes de consultas" description="Citas por período, odontólogo, servicio y estado." />

      <Card>
        <form
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            apply()
          }}
        >
          <FormField label="Desde" type="date" {...field('from')} />
          <FormField label="Hasta" type="date" {...field('to')} />
          <Select label="Odontólogo" {...field('dentistId')}>
            <option value="">Todos</option>
            {options.dentists.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select label="Servicio" {...field('serviceId')}>
            <option value="">Todos</option>
            {options.services.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select label="Estado" {...field('status')}>
            <option value="">Todos</option>
            {REPORT_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <div className="flex items-end">
            <Button type="submit" icon="filter" className="w-full" loading={isLoading}>
              Aplicar filtros
            </Button>
          </div>
        </form>
        {report && (
          <p className="mt-3 text-xs text-slate-500">
            Período aplicado: {formatDayMonthYear(report.period.from)} a {formatDayMonthYear(report.period.to)}.
          </p>
        )}
      </Card>

      {optionsError && (
        <Alert tone="warning" title="No se pudieron cargar los odontólogos y servicios">
          {optionsError}{' '}
          <Button variant="link" onClick={retry}>Reintentar</Button>
        </Alert>
      )}
      {error && (
        <Alert tone="error" title="No se pudo cargar el reporte">
          {error}{' '}
          <Button variant="link" onClick={retry}>Reintentar</Button>
        </Alert>
      )}

      {isLoading ? (
        <LoadingState label="Cargando reporte…" />
      ) : (
        report && (report.total === 0 ? (
          <Card>
            <EmptyState icon="chart" title="No hay citas en este período" description="Pruebe con otro período u otros filtros." />
          </Card>
        ) : (
          <ReportContent report={report} />
        ))
      )}
    </PageContainer>
  )
}

function ReportContent({ report }) {
  const chartTitle = report.granularity === REPORT_GRANULARITY.MONTH ? 'Citas por mes y estado' : 'Citas por semana y estado'

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Total de citas" value={report.total} note={describePreviousPeriod(report)} className="col-span-2 lg:col-span-1" />
        <Stat label="Atendidas" value={report.completed} tone="emerald" note={`${percent(report.completed, report.total)} del total`} />
        <Stat label="Canceladas" value={report.cancelled} tone="slate" note={`${percent(report.cancelled, report.total)} del total`} />
        <Stat label="No asistidas" value={report.noShow} tone="rose" note={`${percent(report.noShow, report.total)} del total`} />
        <Stat label="Por atender" value={report.open} tone="amber" note="Pendientes, confirmadas o en atención" />
      </div>

      <Card title={chartTitle}>
        <StatusSeriesChart data={report.series} title={chartTitle} />
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Por odontólogo" padding={false}>
          <Table>
            <thead>
              <tr>
                <Th>Odontólogo</Th>
                <Th align="right">Atendidas</Th>
                <Th align="right">Canceladas</Th>
                <Th align="right">No asist.</Th>
                <Th align="right">Por atender</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {report.byDentist.map((row) => (
                <tr key={row.dentistId}>
                  <Td className="font-medium text-slate-900">{row.name}</Td>
                  <Td align="right" className="tabular-nums">{row.completed}</Td>
                  <Td align="right" className="tabular-nums">{row.cancelled}</Td>
                  <Td align="right" className="tabular-nums">{row.noShow}</Td>
                  <Td align="right" className="tabular-nums">{row.open}</Td>
                  <Td align="right" className="font-medium tabular-nums text-slate-900">{row.total}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>

        <Card title="Por servicio" padding={false}>
          <Table>
            <thead>
              <tr>
                <Th>Servicio</Th>
                <Th align="right">Citas</Th>
                <Th align="right">% del total</Th>
              </tr>
            </thead>
            <tbody>
              {report.byService.map((row) => (
                <tr key={row.serviceId}>
                  <Td className="font-medium text-slate-900">{row.name}</Td>
                  <Td align="right" className="tabular-nums">{row.count}</Td>
                  <Td align="right" className="tabular-nums">{percent(row.count, report.total)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  )
}

export default ReportsPage
