import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import LoadingState from '@/components/ui/LoadingState'
import { describeServiceOption } from '../utils/dentistMapper'

/**
 * Servicios del catálogo con los habilitados para el odontólogo marcados. Los que ya tuvieron citas con él salen
 * bloqueados, con el motivo. `catalog` es el resultado de useReloadableList(servicesService.listAll).
 */
function ServicesChecklist({ catalog, dentist, selectedIds, onToggle }) {
  if (catalog.error) {
    return (
      <Alert tone="error" title="No se pudieron cargar los servicios">
        {catalog.error}{' '}
        <Button variant="link" onClick={catalog.retry}>
          Reintentar
        </Button>
      </Alert>
    )
  }
  if (catalog.isLoading && catalog.items.length === 0) return <LoadingState label="Cargando servicios…" className="py-8" />
  if (catalog.items.length === 0) {
    return <p className="text-sm text-slate-500">Todavía no hay servicios. Créelos en Servicios.</p>
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {catalog.items.map((service) => {
        const selected = selectedIds.includes(service.id)
        const { locked, description } = describeServiceOption(service, dentist, selected)
        return (
          <Checkbox
            key={service.id}
            label={service.name}
            description={description}
            checked={selected}
            disabled={locked}
            onChange={() => onToggle(service.id)}
          />
        )
      })}
    </div>
  )
}

export default ServicesChecklist
