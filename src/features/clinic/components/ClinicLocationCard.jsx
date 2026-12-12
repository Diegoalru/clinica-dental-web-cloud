import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import { CLINIC } from '@/constants/clinic'
import { formatDistance } from '@/utils/distance'
import { useClinicDistance } from '../hooks/useClinicDistance'

const { latitude, longitude } = CLINIC.location

// Área visible del mapa: oeste, sur, este y norte alrededor de la clínica
const BOUNDS = [longitude - 0.006, latitude - 0.004, longitude + 0.006, latitude + 0.004]
  .map((value) => value.toFixed(4))
  .join(',')

const MAP_EMBED_URL = `https://www.openstreetmap.org/export/embed.html?bbox=${BOUNDS}&layer=mapnik&marker=${latitude},${longitude}`
const MAP_LINK_URL = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=19/${latitude}/${longitude}`

function ContactItem({ icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <Icon name={icon} size={18} className="mt-0.5 text-brand-600" />
      <div className="min-w-0">
        <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
        <dd className="mt-0.5 text-sm text-slate-900">{children}</dd>
      </div>
    </div>
  )
}

/** Ubicación de la clínica: contacto, mapa de OpenStreetMap y distancia desde donde está el usuario. */
function ClinicLocationCard() {
  const { distanceKm, error, isLocating, calculate } = useClinicDistance()

  return (
    <Card
      title="Ubicación de la clínica"
      actions={
        <Button as="a" href={MAP_LINK_URL} target="_blank" rel="noopener noreferrer" variant="secondary" size="sm" icon="map-pin">
          Abrir en OpenStreetMap
        </Button>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-5">
          <dl className="space-y-4">
            <ContactItem icon="map-pin" label="Dirección">{CLINIC.address}</ContactItem>
            <ContactItem icon="phone" label="Teléfono">
              <a href={`tel:+506${CLINIC.phone.replace('-', '')}`} className="text-brand-700 underline-offset-4 hover:underline">
                {CLINIC.phone}
              </a>
            </ContactItem>
            <ContactItem icon="clock" label="Horario de atención">{CLINIC.hours}</ContactItem>
          </dl>

          <div className="space-y-3">
            <Button className="w-full sm:w-auto" loading={isLocating} onClick={calculate}>
              {isLocating ? 'Buscando su ubicación…' : 'Calcular distancia desde mi ubicación'}
            </Button>
            {distanceKm !== null && (
              <Alert tone="success">
                Está a <strong>{formatDistance(distanceKm)}</strong> de la clínica, en línea recta.
              </Alert>
            )}
            {error && <Alert tone="warning">{error}</Alert>}
            <p className="text-xs text-slate-500">Su ubicación solo se usa para este cálculo; no se guarda ni se envía a la clínica.</p>
          </div>
        </div>

        <iframe
          title="Mapa con la ubicación de la clínica"
          src={MAP_EMBED_URL}
          loading="lazy"
          className="h-64 w-full rounded-lg border border-slate-200 lg:h-full lg:min-h-72"
        />
      </div>
    </Card>
  )
}

export default ClinicLocationCard
