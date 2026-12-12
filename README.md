# Clínica Dental — Frontend

[![CI](https://github.com/Diegoalru/clinica-dental-web-cloud/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Diegoalru/clinica-dental-web-cloud/actions/workflows/ci.yml)
[![Despliegue](https://github.com/Diegoalru/clinica-dental-web-cloud/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/Diegoalru/clinica-dental-web-cloud/actions/workflows/deploy.yml)

Aplicación web del **sistema para consultorios dentales**. Cada persona entra con su cuenta y ve solo lo que necesita según su rol, desde el teléfono o la computadora.

| Rol | Qué puede hacer |
|---|---|
| Paciente | Ver los servicios, agendar citas según la disponibilidad real y consultar su historial y su perfil |
| Recepcionista | Manejar la agenda del día, agendar, confirmar, reprogramar o cancelar citas, registrar pacientes e invitarlos al portal |
| Odontólogo | Ver su agenda, su horario y sus pacientes, atender citas y guardar el expediente clínico |
| Administrador | Consultar reportes y administrar odontólogos, servicios, especialidades y usuarios; también usa las pantallas de recepción |

**Contenido:** [En producción](#en-producción) · [Proyecto](#proyecto) · [Stack](#stack-tecnológico) · [Arquitectura](#arquitectura-y-decisiones-clave) · [Instalación local](#instalación-local) · [Pruebas](#pruebas-y-calidad) · [Despliegue](#despliegue-en-la-nube) · [Credenciales](#credenciales-de-prueba) · [Estructura](#estructura) · [Problemas comunes](#problemas-comunes)

## En producción

| Recurso | Enlace |
|---|---|
| Aplicación web | <https://purple-pebble-0511f9e10.6.azurestaticapps.net> |
| API (no tiene página de inicio: use la documentación) | <https://ca-clinica-dental-api.delightfulplant-17665feb.eastus.azurecontainerapps.io> |
| Documentación del API (Scalar) | <https://ca-clinica-dental-api.delightfulplant-17665feb.eastus.azurecontainerapps.io/api/scalar/v1> |

El API escala a cero cuando nadie lo usa: el primer inicio de sesión después de un rato puede tardar unos segundos.

## Proyecto

Proyecto final del curso **Desarrollo de Aplicaciones para la Computación en la Nube (16-0550)**, ULACIT, III Cuatrimestre 2026, **Grupo 2**. Profesora: Karol Leal.

| Integrante | Rol principal |
|---|---|
| David Ureña Aguilar | Coordinación y producto |
| Daniel Cordero Calderón | Backend y seguridad |
| Axel Esteban Umaña Marín | Frontend y experiencia |
| Andrés Váquez Chavarría | Datos y calidad |
| Diego Rubí Salas | Automatización de despliegues (CI/CD) |

El sistema está dividido en tres repositorios:

| Repositorio | Contenido |
|---|---|
| [clinica-dental-cloud](https://github.com/durena-dev/clinica-dental-cloud) | Base de datos: migraciones, datos de prueba, DER y diagramas de flujo |
| [clinica-dental-api-cloud](https://github.com/Diegoalru/clinica-dental-api-cloud) | API REST en .NET |
| **clinica-dental-web-cloud** (este) | Frontend en React |

## Stack tecnológico

Versiones instaladas según `package-lock.json`:

| Capa | Tecnología y versión |
|---|---|
| Interfaz | React 19.3.1, React Router 8.5.1 |
| Compilación | Vite 8.3.7 |
| Estilos | Tailwind CSS 4.3.5 |
| Formularios | React Hook Form 7.92.0 |
| Comunicación con el API | Axios 1.21.1 |
| Calidad | Oxlint 1.93.0 y el ejecutor de pruebas de Node |
| Entorno | Node 24 |
| Contenedor | `nginxinc/nginx-unprivileged:stable-alpine-slim`, unos 21 MB (el límite del curso es 200 MB) |

**Servicios en la nube:**

| Servicio | Uso |
|---|---|
| Azure Static Web Apps, plan Free (`centralus`) | Publica esta aplicación |
| Azure Container Apps (`eastus`) | Ejecuta el API en .NET 10 |
| Supabase (East US) | PostgreSQL 17 administrado, por el *transaction pooler* |
| GitHub Container Registry (GHCR) | Guarda la imagen Docker del API |
| GitHub Actions | Integración continua y despliegue |

## Arquitectura y decisiones clave

```mermaid
flowchart LR
    U["Usuarios<br/>navegador web o móvil"] -->|HTTPS| W["Frontend React<br/>Azure Static Web Apps"]
    W -->|"JSON + JWT"| A["API .NET 10<br/>Azure Container Apps"]
    A -->|"SQL, transaction pooler"| D[("PostgreSQL 17<br/>Supabase")]
    G["GitHub Actions"] -->|"publica dist"| W
    G -->|"despliegue con OIDC"| A
```

| Decisión | Por qué |
|---|---|
| **Organización por funcionalidad** | Cada módulo (citas, pacientes, odontólogos…) tiene sus páginas, hooks, servicios y validaciones. Las páginas solo muestran; la lógica va en los hooks. |
| **Twelve-Factor** | La URL del API llega por variables de entorno al compilar. El mismo código sirve para local y producción. |
| **Hora de Costa Rica** | Todas las fechas pasan por `src/utils/clinicTime.js` y se muestran en hora de Costa Rica (`-06:00`), aunque el navegador esté en otra zona. |
| **Validación en los dos lados** | Los formularios repiten las reglas del API para avisar antes de enviar. El API siempre tiene la última palabra, y sus errores se muestran junto al campo que corresponde. |
| **Permisos por rol** | Cada área exige su rol. Es una ayuda para la navegación: quien protege los datos es el API. |
| **Sin citas traslapadas** | La pantalla muestra solo espacios libres. Si alguien toma el mismo espacio antes, el API y una restricción de PostgreSQL (`btree_gist`) lo rechazan, y la aplicación pide elegir otro. |
| **Sin acceso directo a la base** | El frontend solo habla con el API. Las tablas tienen RLS activado sin políticas, así que la API pública de Supabase no puede leer nada. |
| **Content-Security-Policy** | El navegador solo carga recursos propios y la fuente Inter, y solo se conecta con el API. No se permiten scripts en línea. |

La arquitectura del API, el despliegue con OIDC y el modelo *database-first* se explican en el [README del API](https://github.com/Diegoalru/clinica-dental-api-cloud#arquitectura-y-decisiones-clave).

## Instalación local

### Requisitos

- [Node.js 24](https://nodejs.org/)
- El API corriendo en `http://localhost:5125`, con `http://localhost:5173` autorizado en CORS (ver su [README](https://github.com/Diegoalru/clinica-dental-api-cloud#instalación-local))

Los comandos son de PowerShell.

### Opción 1: con Node

```powershell
git clone https://github.com/Diegoalru/clinica-dental-web-cloud.git
cd clinica-dental-web-cloud
Copy-Item .env.example .env
npm ci
npm run dev
```

La aplicación queda en <http://localhost:5173>.

### Opción 2: con Docker

La URL del API se fija al construir la imagen, porque Vite la incluye en el JavaScript:

```powershell
docker build --build-arg API_BASE_URL=http://localhost:5125/api/v1 -t clinica-dental-web .
docker run --rm -p 3000:8080 clinica-dental-web
```

La aplicación queda en <http://localhost:3000>. Ese origen también debe estar autorizado en el CORS del API.

### Opción 3: sistema completo con Docker Compose

El equipo usa un `docker-compose.yml` que levanta la base, el API y el frontend. Está en la carpeta que contiene los tres repositorios, no dentro de este:

```powershell
Copy-Item .env.example .env     # y defina JWT_KEY
docker compose up --build -d
```

### Variables de entorno

| Variable | Descripción | Valor en `.env.example` |
|---|---|---|
| `API_BASE_URL` | URL base del API, incluida la versión | `http://localhost:5125/api/v1` |
| `API_TIMEOUT` | Espera máxima por solicitud, en milisegundos | `15000` |

Las dos son obligatorias. Aquí no van secretos: todo lo que se define queda visible en el JavaScript publicado.

## Pruebas y calidad

```powershell
npm run lint      # Oxlint
npm test          # 100 pruebas unitarias
npm run build     # compilación de producción en dist/
```

Las pruebas cubren las fechas en hora de Costa Rica, los permisos de las rutas, las validaciones, la conversión de los datos del API y la política de seguridad.

| Workflow | Cuándo corre | Qué hace |
|---|---|---|
| [`ci.yml`](.github/workflows/ci.yml) | PR y push a `dev` o `main` | Lint, pruebas, compilación, imagen Docker y límite de 200 MB |
| [`deploy.yml`](.github/workflows/deploy.yml) | Push a `main` o a mano | Compila con la URL de producción y publica en Azure |
| [`enforce-dev-to-main.yml`](.github/workflows/enforce-dev-to-main.yml) | PR hacia `main` | Solo acepta cambios que vengan de `dev` |

**Flujo de trabajo:** las ramas (`feature/…`, `fix/…`, `docs/…`, `chore/…`) salen de `dev` y vuelven por pull request. `main` está protegida: exige una aprobación y el CI en verde. Los commits siguen [Conventional Commits](https://www.conventionalcommits.org/es/).

## Despliegue en la nube

Cada push a `main` compila la aplicación y la publica en Azure Static Web Apps. El repositorio necesita dos valores en **Settings → Secrets and variables → Actions**:

| Nombre | Tipo | Valor |
|---|---|---|
| `API_BASE_URL` | Variable | URL pública del API, terminada en `/api/v1` |
| `AZURE_STATIC_WEB_APPS_API_TOKEN` | Secreto | Token de despliegue de la Static Web App |

Para replicar el despliegue desde cero, siga la [guía de Azure](https://github.com/Diegoalru/clinica-dental-api-cloud/blob/main/infra/azure/README.md) del repositorio del API, que cubre los dos. Si la URL del API cambia, actualícela también en `connect-src`, dentro de [`public/staticwebapp.config.json`](public/staticwebapp.config.json): si no, el navegador bloquea las llamadas.

## Credenciales de prueba

Son datos ficticios. Las cuentas existen en producción y en la base local cargada con el seed. **Contraseña de todas:** `Clinica2026!`

| Rol | Nombre | Correo |
|---|---|---|
| Administrador | Carlos Vargas | `admin@clinica.example` |
| Recepcionista | Lucía Prado | `recepcion@clinica.example` |
| Odontóloga | Dra. Ana Mora | `ana.mora@clinica.example` |
| Odontólogo | Dr. Luis Rojas | `luis.rojas@clinica.example` |
| Odontóloga | Dra. Marta Vega | `marta.vega@clinica.example` |
| Paciente | Sofía Castro | `sofia.castro@clinica.example` |
| Paciente | Mateo Jiménez | `mateo.jimenez@clinica.example` |

**Recorrido sugerido:**

1. **Paciente** (Sofía Castro): agende una cita con la Dra. Ana Mora.
2. **Recepcionista:** abra la cita en la agenda y confírmela.
3. **Odontóloga** (Dra. Ana Mora): en **Mi agenda**, elija el día de la cita, pulse **Atender**, inicie la atención y guarde el expediente.
4. **Administrador:** en **Reportes**, compruebe que la cita aparece como completada.

## Estructura

```
clinica-dental-web-cloud/
├── .github/workflows/              # CI, despliegue y regla dev → main
├── public/staticwebapp.config.json # Rutas y cabeceras de seguridad en Azure
├── nginx.conf, Dockerfile          # Imagen Docker
└── src/
    ├── api/                        # Cliente HTTP y errores del API
    ├── components/                 # Componentes compartidos
    ├── constants/                  # Roles, rutas y estados
    ├── features/                   # Un módulo por área: citas, pacientes, reportes…
    ├── router/                     # Rutas y páginas
    └── utils/                      # Fechas, formularios y formatos
```

## Problemas comunes

| Síntoma | Causa y solución |
|---|---|
| "No se pudo conectar con el servidor" | El API no está corriendo o no autoriza este origen. Si la consola del navegador (F12) menciona CORS, agregue el origen en `Cors__AllowedOrigins__0` del API y reinícielo |
| La consola menciona *Content Security Policy* | La URL del API no está en `connect-src` (ver [Despliegue en la nube](#despliegue-en-la-nube)) |
| La aplicación no carga y la consola menciona una variable | Falta `API_BASE_URL` o `API_TIMEOUT` en `.env`. Cópielo de `.env.example` y reinicie `npm run dev` |

## Uso de IA generativa

Durante el desarrollo del proyecto el equipo utilizó herramientas de inteligencia artificial generativa como apoyo técnico:

- **Herramientas utilizadas:** Claude (Anthropic) y Google Gemini / Antigravity.
- **Áreas en las que se utilizaron:**
  - Apoyo en la estructura inicial de controladores, servicios, DTOs y hooks de React siguiendo el modelo de datos diseñado por el equipo.
  - Generación y ampliación de pruebas unitarias (xUnit en el API y pruebas nativas de Node en el frontend) y validaciones de bordes (zonas horarias, concurrencia y reglas de negocio).
  - Revisión de código, optimización de Dockerfiles (`< 200 MB`), configuración de pipelines CI/CD en GitHub Actions y despliegue en Azure.
  - Redacción y revisión de documentación técnica.
- **Declaración de comprensión y responsabilidad:** Todo el código, las configuraciones y la documentación generados con apoyo de IA fueron revisados, adaptados a las reglas de negocio del proyecto, probados y verificados por los integrantes del equipo. Cada integrante comprende la arquitectura y el funcionamiento de los módulos entregados y asume la responsabilidad técnica del sistema para su defensa.
