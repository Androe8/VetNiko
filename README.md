# 🐾 VetNiko

*Aplicación web para la organización del cuidado y bienestar de mascotas.*

## Descripción del proyecto

VetNiko es una aplicación web orientada a apoyar a las personas responsables de mascotas en la organización de perfiles y tareas de cuidado. La aplicación permite iniciar sesión con Google, gestionar perfiles individuales y mantener una agenda de cuidados asociada a cada cuenta.

La propuesta aborda tres necesidades relacionadas con la tenencia responsable de mascotas:

1. **Organización de la información sanitaria:** conservar en un solo lugar los datos y las fechas importantes de cuidado.
2. **Identificación y seguridad:** facilitar la identificación de una mascota y el contacto con su familia en caso de extravío.
3. **Orientación preventiva:** ofrecer información que apoye las decisiones cotidianas de cuidado.

## Funcionalidades

### Funcionalidades disponibles

- Inicio de sesión con Google. La cuenta de usuario se crea al iniciar sesión por primera vez.
- Creación y edición de perfiles de mascotas asociados a la cuenta autenticada.
- Agenda de cuidados para agregar recordatorios, marcarlos como completados o pendientes y eliminarlos.
- Separación de los perfiles y recordatorios según la cuenta de cada usuario.

### Funcionalidades planificadas

- Historial médico digital para organizar documentos y antecedentes veterinarios.
- Notificaciones preventivas para vacunas, controles y otros cuidados.
- Identificación mediante código QR y herramientas de apoyo para reportar mascotas extraviadas.
- Centro educativo con guías de cuidado, señales de alerta y seguimiento del crecimiento.

## Tecnologías

### Frontend

- **Biblioteca de interfaz:** React (Meta, s. f.).
- **Herramienta de construcción:** Vite (Vite, s. f.).
- **Gestor de paquetes:** Yarn (Yarn, s. f.).
- **Lenguajes y estilos:** JavaScript, HTML y CSS.

### Backend

- **Entorno de ejecución:** Node.js 20 o superior (Node.js, s. f.).
- **Framework para la API REST:** Fastify 5 (Fastify, s. f.).
- **Base de datos:** MongoDB Atlas y el controlador oficial para Node.js (MongoDB, s. f.).
- **Autenticación:** Google Identity Services y `google-auth-library` para verificar las credenciales de Google (Google, s. f.).
- **Sesiones y seguridad:** sesiones almacenadas en MongoDB y cookies HttpOnly gestionadas con `@fastify/cookie`.
- **Comunicación entre frontend y API:** `@fastify/cors`.
- **Variables de entorno:** `dotenv`, que carga la configuración desde `backend/.env` (Motdotla, s. f.).
- **Pruebas:** ejecutor de pruebas integrado de Node.js (`node --test`).

## Instalación y configuración local

### Requisitos

- Node.js 20 o superior.
- Yarn.
- Una base de datos MongoDB Atlas.
- Un cliente OAuth de Google configurado para la aplicación.

### Clonar e instalar dependencias

```bash
git clone https://github.com/Androe8/VetNiko.git
cd VetNiko
yarn install
```

El backend tiene dependencias propias. Instálalas desde su carpeta:

```bash
cd backend
yarn install
```

### Configurar el backend

Crea el archivo `backend/.env` y sustituye los valores de ejemplo por la configuración local. No publiques este archivo ni incluyas credenciales reales en el repositorio.

```dotenv
HOST=127.0.0.1
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb+srv://<usuario>:<contraseña>@<cluster>/<base>?retryWrites=true&w=majority
MONGODB_DATABASE=vetniko_dev
GOOGLE_CLIENT_ID=<cliente-oauth>.apps.googleusercontent.com
INITIAL_OWNER_EMAIL=tu-correo-google@example.com
```

`GOOGLE_CLIENT_ID` debe coincidir con `VITE_GOOGLE_CLIENT_ID` en la configuración del frontend. `INITIAL_OWNER_EMAIL` se utiliza únicamente para vincular a una cuenta las mascotas antiguas que todavía no tienen propietario.

### Configurar el frontend

Crea el archivo `.env.local` en la raíz del proyecto:

```dotenv
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_GOOGLE_CLIENT_ID=<mismo-cliente-oauth>.apps.googleusercontent.com
```

El origen indicado en `FRONTEND_ORIGIN` y el origen autorizado en la configuración OAuth de Google deben corresponder a la dirección local donde se ejecuta el frontend.

### Iniciar los servicios

Inicia el backend desde la carpeta `backend`:

```bash
yarn dev
```

En una segunda terminal, inicia el frontend desde la raíz del repositorio:

```bash
yarn dev
```

La API local está disponible en `http://localhost:3000/api/v1`. Para comprobar su estado, consulta `http://localhost:3000/api/v1/health`.

### Comandos del backend

Ejecuta estos comandos desde la carpeta `backend`:

```bash
yarn test   # Ejecuta las pruebas
yarn check  # Comprueba la sintaxis de los archivos principales
yarn start  # Inicia la API sin el modo de desarrollo
```

## Referencias

Fastify. (s. f.). *Fastify documentation*. https://fastify.dev/docs/latest/

Google. (s. f.). *Google Identity Services*. https://developers.google.com/identity/gsi/web

Meta. (s. f.). *React documentation*. https://react.dev/

MongoDB. (s. f.). *MongoDB Node.js driver documentation*. https://www.mongodb.com/docs/drivers/node/current/

Motdotla. (s. f.). *dotenv*. GitHub. https://github.com/motdotla/dotenv

Node.js. (s. f.). *Node.js documentation*. https://nodejs.org/docs/latest/api/

Vite. (s. f.). *Vite documentation*. https://vite.dev/guide/

Yarn. (s. f.). *Yarn documentation*. https://yarnpkg.com/
