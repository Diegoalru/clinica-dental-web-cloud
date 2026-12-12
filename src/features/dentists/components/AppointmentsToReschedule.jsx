import { Link } from 'react-router'
import { receptionAppointmentRoute } from '@/constants/routes'
import { formatShortDate, formatTimeRange } from '@/utils/dateLabels'

/**
 * Citas que hay que reprogramar o cancelar. `appointments`: [{ id, patientName, serviceName, startsAt, endsAt }].
 * El enlace abre el detalle en otra pestaña para no perder lo que se está editando.
 */
function AppointmentsToReschedule({ appointments, className = '' }) {
  return (
    <ul className={`max-h-56 space-y-1 overflow-y-auto ${className}`}>
      {appointments.map((appointment) => (
        <li key={appointment.id} className="flex flex-wrap items-baseline gap-x-2">
          <Link
            to={receptionAppointmentRoute(appointment.id)}
            target="_blank"
            rel="noreferrer"
            className="font-medium tabular-nums underline underline-offset-2"
          >
            {formatShortDate(appointment.startsAt)} · {formatTimeRange(appointment.startsAt, appointment.endsAt)}
            <span className="sr-only"> (abre en otra pestaña)</span>
          </Link>
          <span>
            {appointment.patientName} · {appointment.serviceName}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default AppointmentsToReschedule
