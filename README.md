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
```

---

## Requisitos e instalación

- **Node.js** (compatible con Vite 8) y **npm**.
- **Python 3.10+** y **PostgreSQL** para el backend.

### Frontend

```powershell
npm install
copy .env.example .env.local   # ajuste VITE_API_URL (por defecto http://localhost:8000)
npm run dev                    # http://localhost:5173
npm run build                  # build de producción en dist/
npm run preview
npm run lint
```

### Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
copy .env.example .env         # complete DATABASE_URL y JWT_SECRETO
python -m app.cli migrar
python -m app.cli crear-usuario --nombre "Administrador" --correo admin@espe.edu.ec --rol administrador
fastapi dev app/main.py        # http://localhost:8000 · docs en /docs
```

Consulte `backend/README.md` para el detalle de rutas, reglas de acceso y ejecución de pruebas (`pytest`).
