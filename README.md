# Diagnóstico POO · Pensamiento Computacional

Sistema web académico que transforma entregas de código **Java** (`.java` o proyectos `.zip`) en **evidencia pedagógica comprensible**: analiza estáticamente el diseño con el modelo **QMOOD** y ofrece una estimación interpretativa por los cuatro pilares de la Programación Orientada a Objetos (Abstracción, Encapsulamiento, Herencia y Polimorfismo) y del Pensamiento Computacional, sin convertir el diagnóstico en una calificación numérica ni en una rúbrica obligatoria.

> **Alcance actual:** la autenticación, las sesiones, la gestión de cuentas y el análisis QMOOD son reales (backend FastAPI + PostgreSQL). Los **grupos NRC, estudiantes, diagnósticos de ejemplo, servicios, criterios y prompts** todavía se gestionan en memoria durante la sesión y se reinician al recargar el navegador. La persistencia de grupos y diagnósticos está pendiente.

---

## Funcionalidades implementadas

### 1. Portada metodológica y acceso por rol (`HU-01`, `HU-02`)
- **Landing Page:** enfoque metodológico, pipeline visual y acceso directo al sistema.
- **Autenticación real y guardas de rol:** login contra la API con validación del estado de cuenta (bloqueo de cuentas inactivas), aislamiento de vistas `Administrador` vs. `Docente`, cierre de sesión, renovación y sincronización entre pestañas.

### 2. Panel Docente (`HU-08` a `HU-14`)
- **Gestión de Grupos NRC (PostgreSQL):** creación, edición y eliminación por NRC, asignatura y período académico. Cada docente ve y modifica solo sus grupos; el administrador los consulta todos.
- **Carga masiva de entregas Java:** selector múltiple y *drag & drop* que acepta `.java` y proyectos `.zip`, rechazando otros formatos, y asocia cada archivo a un estudiante.
- **Análisis real y guardado:** cada archivo se envía a `POST /api/grupos/{id}/entregas`; el backend parsea el AST con `tree-sitter-java`, calcula el reporte QMOOD y guarda la entrega, su código y el resultado en PostgreSQL. Los diagnósticos se ven igual al recargar o en otra pestaña.
- **Límites de carga:** 1 MB por `.java`, 10 MB por `.zip`, hasta 300 archivos `.java` y 20 MB de código descomprimido por ZIP.
- **Resumen del grupo:** gráficos SVG de índices OQI/TDPI promedio, perfil L1, dominio promedio por pilar, distribución de niveles y tabla de resultados con filtros.
- **Diagnóstico individual detallado:**
  - **11 métricas L3** (`DSC`, `DAM`, `DCC`, `CAM`, `MOA`, `MFA`, `NOP`, `CIS`, `NOM`, `NOH`, `ANA`), su versión normalizada y **6 atributos L1** calculados con la matriz L12 de Bansiya & Davis.
  - **Desglose por los 4 pilares de la POO** con nivel estimado, métricas usadas, alertas por antipatrones (clases anémicas, `instanceof`, acoplamiento elevado) y evidencias de clases.
  - **Sugerencias pedagógicas orientativas** (solo lectura) derivadas de las alertas y de los pilares con menor puntaje.
  - **Estimación de Pensamiento Computacional** mediante dimensiones (descomposición, abstracción, generalización) con evidencia y cita de referencia.

### 3. Panel Administrador (`HU-03` a `HU-07`, `HU-19`)
- **Gestión de cuentas y roles (real):** CRUD de usuarios vía API y control de estado `Activo`/`Inactivo`, con protección que impide desactivar, eliminar o quitarse el rol a la propia sesión.
- **SonarCloud opcional por entrega:** casilla «Incluir SonarCloud» en la carga; los defectos, vulnerabilidades, olores de código y problemas por línea se guardan y se ven en la pestaña «SonarCloud» del diagnóstico (ver `backend/README.md`).
- **Monitoreo de servicios (en memoria):** indicadores visuales de API REST, PostgreSQL, SonarQube y Servicio de IA.
- **Criterios, umbrales y prompts (en memoria, solo lectura).**
- **Supervisión global (solo lectura)** de los grupos y diagnósticos de ejemplo.

---

## Stack tecnológico y arquitectura

| Capa | Tecnología / Implementación |
| :--- | :--- |
| **Frontend** | React 19 + Vite 8 |
| **Estilos** | Tailwind CSS 4 (`@tailwindcss/vite`, tokens en `@theme`, sin `tailwind.config.js`) |
| **Visualización** | Componentes SVG propios en `src/components/charts/` (arcos concéntricos, bloques segmentados, barras con grilla, nodos hexagonales, radar L1, medidores OQI/TDPI, chevrons de pipeline) |
| **Iconografía** | `lucide-react` |
| **Backend** | FastAPI + PostgreSQL (`psycopg`) + JWT (`PyJWT`) |
| **Análisis Java** | `tree-sitter` + `tree-sitter-java`, cálculo QMOOD con `pandas`/`numpy` |
| **Calidad** | ESLint 10 (configuración plana con `react-hooks` y `react-refresh`) |
| **Pruebas backend** | `pytest` (incluye pruebas del analizador QMOOD) |

Sin router externo ni gestor de estado global. La pantalla actual se guarda en la URL (`#/docente`, `#/admin/cuentas`) mediante `useHashRoute`, así que una recarga o una pestaña nueva conserva la pantalla; la sesión se guarda en `localStorage`, se comparte entre pestañas y se valida contra `/api/auth/sesion`.

```text
mi-app/
  src/                 frontend React
    components/        ui, layout, charts, domain, admin
    hooks/             useAuth, useHashRoute, useDiagnosisStore, useAccounts, useSourceFileValidator
    services/          apiClient, qmoodMapper, groupMapper, userMapper
    data/              mockData, qmood (catálogo L3/L1)
  backend/             API FastAPI, PostgreSQL y analizador Java
    app/               rutas, servicios, repositorios, SQL
    qmood_java_analyzer/  parser AST + motor QMOOD
    tests/             pruebas
  grafana/             dashboard JSON listo para importar en Grafana OSS
```

---

## Requisitos e instalación en otra computadora (Windows / PowerShell)

### 1. Requisitos previos
- **Git**
- **Node.js 20+** y **npm**
- **Python 3.11+**
- **PostgreSQL** corriendo en `localhost:5432` con la base de datos **`Sistema-de-diagnostico`** creada (en pgAdmin o `psql`).
- **SonarScanner CLI** instalado y agregado al **`PATH`** del sistema *(necesario para usar el análisis complementario con SonarCloud)*:
  1. Descarga **SonarScanner CLI** para Windows desde [docs.sonarsource.com/sonarcloud/advanced-setup/ci-based-analysis/sonarscanner-cli](https://docs.sonarsource.com/sonarcloud/advanced-setup/ci-based-analysis/sonarscanner-cli/) y descomprímelo (por ejemplo en `C:\sonar-scanner`).
  2. Agrega la carpeta **`bin`** (ej. `C:\sonar-scanner\bin`) a la variable de entorno **`PATH`** del sistema en Windows (*Editar las variables de entorno del sistema → Variables de entorno → Path → Nuevo*).
  3. Abre una nueva terminal y verifica que funcione:
     ```powershell
     sonar-scanner --version
     ```
  > Si prefieres no agregarlo al `PATH`, también puedes indicar la ruta completa al ejecutable en `SONAR_SCANNER_BIN` dentro de `backend/.env` (ej. `C:\sonar-scanner\bin\sonar-scanner.bat`).

---

### 2. Clonar el proyecto y configurar `.env`
```powershell
git clone <URL_DEL_REPOSITORIO>
cd mi-app
```
1. Coloca el archivo `.env` compartido por el equipo dentro de **`backend/.env`** (o crea uno a partir de `backend/.env.example`).
2. Ajusta **`DATABASE_URL`** en `backend/.env` con el usuario y la contraseña de tu PostgreSQL local:
   ```env
   DATABASE_URL=postgresql://USUARIO:CONTRASENA@localhost:5432/Sistema-de-diagnostico
   ```
3. Verifica que `SONAR_TOKEN`, `SONAR_ORG`, `SONAR_PROJECT_KEY` y `GEMINI_API_KEY` estén configurados si vas a usar SonarCloud y sugerencias con Gemini.
   > **Importante:** nunca subas `backend/.env` a GitHub (ya está excluido en `backend/.gitignore`).

---

### 3. Configurar e iniciar el Backend (Terminal 1)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m app.cli migrar
python -m app.cli crear-usuario --nombre "Administrador" --correo admin@espe.edu.ec --rol administrador
python -m app.cli crear-usuario --nombre "Docente" --correo docente@espe.edu.ec --rol docente
uvicorn app.main:app --reload
```
- Comprobación: abre `http://localhost:8000/api/salud` — debe responder `{"estado":"ok","base_datos":true}`.
- Documentación interactiva de la API: `http://localhost:8000/docs`.

> **Si PowerShell bloquea `Activate.ps1`**, ejecuta los comandos directamente con el Python del entorno virtual:
> ```powershell
> .\.venv\Scripts\python.exe -m pip install -r requirements.txt
> .\.venv\Scripts\python.exe -m app.cli migrar
> .\.venv\Scripts\uvicorn.exe app.main:app --reload
> ```

---

### 4. Instalar e iniciar el Frontend (Terminal 2)
Desde la carpeta raíz `mi-app/`:
```powershell
npm install
npm run dev
```
- Abre **`http://localhost:5173`** en el navegador e inicia sesión con las cuentas creadas en el paso anterior.
- Otros comandos útiles: `npm run build` (compilación en `dist/`), `npm run preview` y `npm run lint`.

---

### 5. Instalar y usar Grafana para monitorear la salud del sistema *(opcional)*

El proyecto incluye telemetría ligera en el backend (`/api/salud` y `/api/salud/historial`) y un dashboard listo para importar en **`grafana/salud-sistema-dashboard.json`**. No requiere Prometheus ni contenedores Docker.

#### Paso 1: Instalar Grafana OSS en Windows
- Descarga el instalador **Grafana OSS para Windows (.msi)** desde [grafana.com/grafana/download](https://grafana.com/grafana/download?platform=windows) y ejecútalo (se instala como servicio de Windows en el puerto `3000`).
- Alternativamente, con `winget`:
  ```powershell
  winget install GrafanaLabs.Grafana.OSS
  ```
- Abre **`http://localhost:3000`** en el navegador.
  - Usuario y contraseña iniciales: **`admin`** / **`admin`** (puedes cambiarla o pulsar *Skip*).

#### Paso 2: Instalar y conectar el plugin Infinity
1. En el menú lateral de Grafana ve a **Administration → Plugins and data → Plugins**.
2. Busca **`Infinity`** (`yesoreyeram-infinity-datasource`) y haz clic en **Install**.
3. Ve a **Connections → Data sources → Add data source**, selecciona **Infinity** y pulsa **Save & test** *(no necesitas cambiar ninguna opción)*.

#### Paso 3: Importar el dashboard del sistema
1. Asegúrate de que el backend esté corriendo en `http://localhost:8000`.
2. En Grafana ve a **Dashboards → New → Import**.
3. Haz clic en **Upload dashboard JSON file** y selecciona el archivo **`grafana/salud-sistema-dashboard.json`** de este repositorio.
4. En el selector de fuente de datos elige **Infinity** y haz clic en **Import**.

#### Paso 4: Abrir Grafana desde la aplicación
- En la pantalla principal de la app encontrarás el botón **«Salud del sistema»**, que abre `http://localhost:3000` en una nueva pestaña.
- Si tu Grafana corre en otro puerto o quieres enlazar directamente a la URL exacta del dashboard importado, crea un archivo `.env` en la raíz `mi-app/` (basado en `.env.example`) con:
  ```env
  VITE_GRAFANA_URL=http://localhost:3000/d/salud-sistema-qmood/salud-del-sistema-qmood-lab
  ```

#### Qué monitorea el dashboard (actualización cada 5 s)
- **Memoria / CPU** y medidores circulares de uso actual del proceso backend.
- **Latencia API y PostgreSQL** y barras apiladas de **tiempos de respuesta** (BD, promedio API y pico máximo).
- **Solicitudes del servidor por módulo** (`autenticación`, `grupos`, `análisis`, `otros`).
- **Errores (HTTP / IA / Sonar):** sube automáticamente ante errores HTTP ≥ 400 o fallos reales al consultar Gemini o SonarCloud.
- **Estado de servicios:** muestra en verde (`100%`) o rojo (`0%`) el estado real de **API**, **PostgreSQL**, **Gemini** y **SonarCloud**.

---

### 6. Exponer la aplicación en internet con Cloudflare Tunnel *(opcional)*

Si deseas compartir tu aplicación local en vivo (para demos, pruebas desde otros dispositivos o exposiciones) sin subirla a la nube ni abrir puertos del router, el proyecto ya está configurado con un proxy en `vite.config.js` (`/api` → `http://localhost:8000`) y `allowedHosts: ['.trycloudflare.com']` para que **todo funcione por un solo túnel**.

#### Paso 1: Instalar `cloudflared` (solo una vez)
En PowerShell:
```powershell
winget install --id Cloudflare.cloudflared
```
*(Abre una terminal nueva al finalizar para que reconozca el comando `cloudflared`.)*

#### Paso 2: Mantener activos el Backend y el Frontend
- **Terminal 1 (Backend):** `uvicorn app.main:app --reload` en `http://localhost:8000`
- **Terminal 2 (Frontend):** `npm run dev` en `http://localhost:5173`

> Asegúrate de no tener `VITE_API_URL=http://localhost:8000` en `.env` (déjalo vacío o sin definir) para que el navegador use las rutas relativas `/api` a través del túnel.

#### Paso 3: Abrir el túnel público (Terminal 3)
```powershell
cloudflared tunnel --url http://localhost:5173
```
En pocos segundos aparecerá una URL pública con HTTPS (`https://....trycloudflare.com`) que puedes abrir desde cualquier computadora o celular.

#### *(Opcional)* Exponer también Grafana
En una **Terminal 4** ejecuta:
```powershell
cloudflared tunnel --url http://localhost:3000
```
Para cerrar cualquier túnel, presiona **`Ctrl + C`** en su terminal.

---

Consulte `backend/README.md` para el detalle de rutas, reglas de acceso y ejecución de pruebas (`pytest`).
