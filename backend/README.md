# Backend · Sistema de diagnóstico POO

API REST en Python con FastAPI, PostgreSQL (psycopg) y sesiones con JWT (PyJWT).
Alcance actual: conexión a PostgreSQL y autenticación de usuarios con roles **administrador** y
**docente**. El análisis de código, los diagnósticos y las integraciones se incorporarán después.

## Estructura

```text
backend/
  app/
    main.py            aplicación FastAPI (CORS, rutas, manejo de errores)
    config.py          configuración desde variables de entorno o backend/.env
    db.py              conexión a PostgreSQL
    migraciones.py     aplica los archivos de app/sql/ en orden
    sql/               esquema de la base (001 usuarios, 002 sesiones, 003 grupos y análisis QMOOD, 004 SonarCloud, 005 IA y prompts)
    seguridad.py       hash de contraseñas (scrypt) y tokens JWT
    repositorios/      consultas SQL
    servicios/         autenticación, cuentas, grupos y análisis de entregas
    api/               rutas, esquemas de entrada/salida y dependencias (sesión y roles)
    cli.py             comandos: migrar y crear-usuario
  qmood_java_analyzer/ parser Java (tree-sitter) y motor QMOOD
  tests/               pruebas con PostgreSQL real
```

## Puesta en marcha (Windows, PowerShell)

Requisitos: Python 3.10 o superior y PostgreSQL 18 en `localhost:5432`, con la base
`Sistema-de-diagnostico` creada.

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
copy .env.example .env      # luego edite .env: DATABASE_URL y JWT_SECRETO
python -m app.cli migrar
python -m app.cli crear-usuario --nombre "Administrador" --correo admin@espe.edu.ec --rol administrador
fastapi dev app/main.py     # http://localhost:8000 · documentación en http://localhost:8000/docs
```

Comprobación: `http://localhost:8000/api/salud` debe responder `{"estado":"ok","base_datos":true}`.

## Rutas

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/api/salud` | público | Verifica la conexión con PostgreSQL |
| POST | `/api/auth/login` | público | `{correo, contrasena}` → `{token, tipo, expira_en, usuario}` |
| POST | `/api/auth/logout` | autenticado | Cierra la sesión del token (204); el token deja de aceptarse |
| POST | `/api/auth/renovar` | autenticado | Reemplaza la sesión por una nueva con otro vencimiento |
| GET | `/api/auth/sesion` | autenticado | Usuario de la sesión (restaura la sesión en el frontend) |
| GET | `/api/usuarios` | administrador | Lista de cuentas |
| POST | `/api/usuarios` | administrador | Crea una cuenta `{nombre, correo, contrasena, rol, activo}` (`activo` opcional, por defecto `true`) |
| PATCH | `/api/usuarios/{id}` | administrador | Cambia `nombre`, `correo`, `rol`, `activo` o `contrasena` |
| DELETE | `/api/usuarios/{id}` | administrador | Elimina una cuenta sin información asociada (204) |
| GET | `/api/grupos` | autenticado | Grupos del docente; el administrador ve todos |
| POST | `/api/grupos` | docente | Crea un grupo `{nrc, periodo, asignatura}` (período `2026-A`) |
| PATCH | `/api/grupos/{id}` | docente del grupo | Cambia `nrc`, `periodo` o `asignatura` |
| DELETE | `/api/grupos/{id}` | docente del grupo | Elimina el grupo con sus estudiantes, entregas y análisis (204) |
| GET | `/api/grupos/{id}/estudiantes` | docente del grupo o administrador | Estudiantes con el reporte QMOOD de su entrega más reciente |
| DELETE | `/api/estudiantes/{id}` | docente del grupo | Elimina al estudiante con sus entregas (204) |
| POST | `/api/grupos/{id}/entregas?include_sonar=true` | docente del grupo | Multipart `archivo` (`.java` ≤ 1 MB o `.zip` ≤ 10 MB) y `estudiante` (nombre): analiza con QMOOD (y SonarCloud si se pide) y guarda (201) |
| GET | `/api/entregas/{id}/archivos` | docente del grupo o administrador | Código fuente guardado de la entrega |
| POST | `/api/analizar?include_sonar=true` | autenticado | Reporte QMOOD (y SonarCloud si se pide) sin guardar (vista previa) |

Las rutas protegidas requieren `Authorization: Bearer <token>`. Los errores responden
`{"detail": "mensaje"}` con 401 (sin sesión o credenciales incorrectas), 403 (cuenta inactiva o rol
sin permiso), 404, 409 (correo repetido o cambio no permitido) o 422 (datos no válidos).

Reglas de acceso:
- Las contraseñas se guardan con hash `scrypt`; mínimo 10 caracteres.
- Un correo inexistente y una contraseña incorrecta reciben la misma respuesta.
- Cada token pertenece a una sesión registrada en la tabla `sesion`. Al cerrar sesión o renovarla,
  el token anterior deja de aceptarse aunque no haya vencido. Cerrar una sesión no afecta a las demás.
- Una cuenta desactivada no puede ingresar y pierde la sesión que tuviera abierta.
- El administrador no puede desactivarse, eliminarse ni quitarse su propio rol.
- Una cuenta con información asociada (grupos, diagnósticos) no se elimina: se desactiva.
- Un docente no ve ni modifica los grupos de otro (responde 404). El administrador consulta todos los
  grupos, pero no los modifica.
- El código entregado no se compila ni se ejecuta: solo se recorre su árbol sintáctico. Los ZIP se
  leen en memoria con límites (300 archivos `.java`, 1 MB por archivo, 20 MB descomprimido) para que
  un ZIP malicioso no agote la memoria.

## Pruebas

Cree una base **solo para pruebas** (su esquema `public` se borra en cada ejecución), indíquela en
`TEST_DATABASE_URL` dentro de `.env` y ejecute:

```powershell
createdb -U postgres sistema_diagnostico_pruebas
pytest
```

## SonarQube Cloud (opcional)

Complementa el análisis QMOOD con defectos, vulnerabilidades, olores de código, duplicación y
complejidad cognitiva. Si no está configurado o falla, la entrega se guarda igual y el reporte
indica `sonar.status = "unavailable"` con el motivo.

1. Cree una organización y el proyecto `evaluador-poo-java` en https://sonarcloud.io y genere un token.
2. Instale SonarScanner CLI (requiere Java) y anote la carpeta `bin`.
3. Complete en `backend/.env`: `SONAR_TOKEN`, `SONAR_ORG`, `SONAR_PROJECT_KEY` y `SONAR_SCANNER_BIN`
   (por ejemplo `C:\sonar-scanner\bin`).
4. Aplique la migración 004: `python -m app.cli migrar`.

Funcionamiento: solo los `.java` ya validados (con los límites de la carga) se escriben en una
carpeta temporal que se borra al terminar; `sonar-scanner` recibe el token por variable de entorno
(no por la línea de comandos); cada entrega usa una rama `eval-<id>` del proyecto en SonarCloud.
El resultado se guarda en `sonar_resultado` y `sonar_issue`. Enviar el código de los estudiantes a
SonarCloud (servicio externo) debe estar aprobado por el tutor.

## Sugerencias con IA (Gemini) guardadas en PostgreSQL

La migración `005_ia_prompts.sql` (aplíquela con `python -m app.cli migrar`) agrega:

- `prompt_ia`: instrucciones de los 2 prompts (pilares de la POO y pensamiento computacional). El
  administrador las edita en **Administración → Prompts de IA**; cada guardado crea una versión y solo una
  queda activa. El formato JSON de la respuesta lo agrega siempre el backend.
- `retroalimentacion_ia`: una fila por análisis que consultó a Gemini, con el **texto exacto enviado** en cada
  prompt, la respuesta, el modelo, el error (si falló) y la duración.
- `sugerencia_ia`: las sugerencias por pilar devueltas por la IA.
- `dimension_pc.origen`: el pensamiento computacional se guarda dos veces, `motor` (con puntaje) e `ia`.

Al aplicarla se copian las sugerencias de IA de los análisis anteriores (estaban solo dentro de
`analisis.reporte`) y se recupera el resultado del motor donde la IA lo había reemplazado. En esos análisis
anteriores el texto del prompt queda en `NULL`, porque no se había guardado.
