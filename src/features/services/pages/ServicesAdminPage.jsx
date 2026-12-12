import { useCallback, useState } from 'react'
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
import { ENTITY_STATUS } from '@/constants/appointmentStatus'
import { formatCurrency, formatDuration } from '@/utils/formatCurrency'
import ServiceFormModal from '../components/ServiceFormModal'
import SpecialtyFormModal from '../components/SpecialtyFormModal'
import { useServicesAdmin } from '../hooks/useServicesAdmin'
import { describeSavedService, filterServices } from '../utils/serviceMapper'

/** Servicios y especialidades (administración): catálogo completo con búsqueda, alta y edición. */
function ServicesAdminPage() {
  const { services, specialties } = useServicesAdmin()
  const [query, setQuery] = useState('')
  // null: cerrado; { service: null }: nuevo; { service }: editar
  const [serviceModal, setServiceModal] = useState(null)
  const [specialtyOpen, setSpecialtyOpen] = useState(false)
  const [message, setMessage] = useState(null)

  // Estables: Modal vuelve a tomar el foco si cambia onClose, y una recarga de la lista lo quitaría del campo
  const closeServiceModal = useCallback(() => setServiceModal(null), [])
  const closeSpecialtyModal = useCallback(() => setSpecialtyOpen(false), [])

  const visibleServices = filterServices(services.items, query)

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Administración"
        title="Servicios y especialidades"
        actions={
          <Button icon="plus" onClick={() => setServiceModal({ service: null })}>
            Nuevo servicio
          </Button>
        }
      />

      {message && (
        <Alert tone="success" onClose={() => setMessage(null)}>
          {message}
        </Alert>
      )}
      {services.error && (
        <Alert tone="error" title="No se pudieron cargar los servicios">
          {services.error}{' '}
          <Button variant="link" onClick={services.retry}>
            Reintentar
          </Button>
        </Alert>
      )}
      {specialties.error && (
        <Alert tone="error" title="No se pudieron cargar las especialidades">
          {specialties.error}{' '}
          <Button variant="link" onClick={specialties.retry}>
            Reintentar
          </Button>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <Card
          title="Catálogo de servicios"
          padding={false}
          className="self-start"
          actions={<SearchInput value={query} onChange={setQuery} placeholder="Buscar servicio" className="w-56" />}
        >
          {services.isLoading && services.items.length === 0 ? (
            <LoadingState label="Cargando servicios…" />
          ) : visibleServices.length === 0 ? (
            !services.error && (
              <EmptyState
                icon="tooth"
                title="Sin servicios"
                description={
                  services.items.length === 0
                    ? 'Cree el primero con «Nuevo servicio».'
                    : 'Ningún servicio coincide con la búsqueda.'
                }
              />
            )
          ) : (
            <Table aria-busy={services.isLoading ? 'true' : undefined}>
              <thead>
                <tr>
                  <Th>Servicio</Th>
                  <Th>Duración</Th>
                  <Th align="right">Precio</Th>
                  <Th align="center">Odontólogos</Th>
                  <Th>Estado</Th>
                  <Th align="right">Acciones</Th>
                </tr>
              </thead>
              <tbody>
                {visibleServices.map((service) => (
                  <tr key={service.id} className="hover:bg-slate-50">
                    <Td>
                      <p className="font-medium text-slate-900">{service.name}</p>
                      <p className="text-xs text-slate-500">{service.description}</p>
                    </Td>
                    <Td className="whitespace-nowrap tabular-nums">{formatDuration(service.durationMinutes)}</Td>
                    <Td align="right" className="tabular-nums">{formatCurrency(service.price)}</Td>
                    <Td align="center" className="tabular-nums">
                      {service.dentistCount > 0 ? (
                        service.dentistCount
                      ) : (
                        <StatusBadge tone={service.status === ENTITY_STATUS.ACTIVE ? 'amber' : 'slate'} dot={false}>
                          Sin odontólogos
                        </StatusBadge>
                      )}
                    </Td>
                    <Td>
                      <StatusBadge status={service.status} />
                    </Td>
                    <Td align="right">
                      <Button variant="ghost" size="sm" icon="edit" onClick={() => setServiceModal({ service })}>
                        Editar
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card
          title="Especialidades"
          className="self-start"
          actions={
            <Button variant="secondary" size="sm" icon="plus" onClick={() => setSpecialtyOpen(true)}>
              Agregar
            </Button>
          }
        >
          {specialties.isLoading && specialties.items.length === 0 ? (
            <LoadingState label="Cargando especialidades…" />
          ) : specialties.items.length === 0 ? (
            !specialties.error && <p className="text-sm text-slate-500">Todavía no hay especialidades.</p>
          ) : (
            <ul className="space-y-2">
              {specialties.items.map((specialty) => (
                <li
                  key={specialty.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium break-words text-slate-900">{specialty.name}</p>
                    <p className="text-xs break-words text-slate-500">{specialty.description}</p>
                  </div>
                  <StatusBadge tone="slate" dot={false}>
                    {specialty.dentistCount} odont.
                  </StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {serviceModal && (
        <ServiceFormModal
          service={serviceModal.service}
          onClose={closeServiceModal}
          onSaved={({ saved, created }) => {
            closeServiceModal()
            setMessage(describeSavedService(saved, created))
            services.reload()
          }}
        />
      )}

      {specialtyOpen && (
        <SpecialtyFormModal
          onClose={closeSpecialtyModal}
          onSaved={(specialty) => {
            closeSpecialtyModal()
            setMessage(`Especialidad «${specialty.name}» creada.`)
            specialties.reload()
          }}
        />
      )}
    </PageContainer>
  )
}

export default ServicesAdminPage
