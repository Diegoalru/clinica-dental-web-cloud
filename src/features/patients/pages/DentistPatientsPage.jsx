import { Link } from 'react-router'
import PageContainer from '@/components/common/PageContainer'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import LoadingState from '@/components/ui/LoadingState'
import PageHeader from '@/components/ui/PageHeader'
import SearchInput from '@/components/ui/SearchInput'
import StatusBadge from '@/components/ui/StatusBadge'
import Table, { Td, Th } from '@/components/ui/Table'
import { APPOINTMENT_STATUS } from '@/constants/appointmentStatus'
import { dentistAttentionRoute } from '@/constants/routes'
import { formatDateTimeShort, formatDayMonthYear } from '@/utils/dateLabels'
import { useDentistPatients } from '../hooks/useDentistPatients'
import { dentistPatientActions } from '../utils/dentistPatientMapper'

function PatientRow({ patient }) {
  const { lastVisit, nextAppointment } = patient
  const actions = dentistPatientActions(patient)
  return (
    <tr className="hover:bg-slate-50">
      <Td>
        <p className="font-medium text-slate-900">{patient.fullName}</p>
        <p className="text-xs whitespace-nowrap text-slate-500 tabular-nums">
          {[patient.identification, patient.phone].filter(Boolean).join(' · ')}
        </p>
      </Td>
      <Td>
        {lastVisit ? (
          <>
            {formatDayMonthYear(lastVisit.startsAt)}
            <span className="block text-xs text-slate-500">{lastVisit.serviceName}</span>
          </>
        ) : (
          <span className="text-slate-400">Sin atenciones</span>
        )}
      </Td>
      <Td>
        {nextAppointment ? (
          <>
            <span className="block whitespace-nowrap">{formatDateTimeShort(nextAppointment.startsAt)}</span>
            <StatusBadge status={nextAppointment.status} size="xs" className="mt-1" />
          </>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </Td>
      <Td align="center" className="tabular-nums">
        {patient.completedCount}
      </Td>
      <Td align="right">
        {actions.length === 0 ? (
          <span className="text-xs text-slate-500">Sin expediente todavía</span>
        ) : (
          <div className="flex flex-wrap justify-end gap-1">
            {actions.map(({ appointmentId, label, status }) => (
              <Button
                key={appointmentId}
                as={Link}
                to={dentistAttentionRoute(appointmentId)}
                variant={status === APPOINTMENT_STATUS.COMPLETED ? 'ghost' : 'secondary'}
                size="sm"
                icon={status === APPOINTMENT_STATUS.COMPLETED ? 'file-text' : 'activity'}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
      </Td>
    </tr>
  )
}

/** Mis pacientes (odontólogo): pacientes con citas con él, su última visita y acceso al expediente. */
function DentistPatientsPage() {
  const { query, setQuery, patients, isFiltered, isLoading, error, retry } = useDentistPatients()

  return (
    <PageContainer>
      <PageHeader eyebrow="Odontólogo" title="Mis pacientes" description="Pacientes que tienen o tuvieron citas con usted." />

      {error && (
        <Alert tone="error" title="No se pudieron cargar sus pacientes">
          {error}{' '}
          <Button variant="link" onClick={retry}>
            Reintentar
          </Button>
        </Alert>
      )}

      <Card padding={false}>
        <div className="border-b border-slate-100 px-4 py-3">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Nombre o identificación"
            label="Buscar paciente por nombre o identificación"
            className="w-full sm:w-80"
          />
        </div>
        {isLoading ? (
          <LoadingState label="Cargando sus pacientes…" />
        ) : error ? null : patients.length === 0 ? (
          <EmptyState
            icon="users"
            title={isFiltered ? 'No se encontraron pacientes' : 'Todavía no tiene pacientes'}
            description={isFiltered ? 'Pruebe con otro nombre o identificación.' : 'Aparecerán aquí cuando tengan una cita con usted.'}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Paciente</Th>
                <Th>Última visita</Th>
                <Th>Próxima cita</Th>
                <Th align="center">Atenciones</Th>
                <Th align="right">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {patients.map((patient) => (
                <PatientRow key={patient.id} patient={patient} />
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </PageContainer>
  )
}

export default DentistPatientsPage
