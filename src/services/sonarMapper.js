/**
 * Contrato y normalización de la integración con SonarQube Cloud.
 *
 * @typedef {Object} SonarMetrics
 * @property {number} [bugs]
 * @property {number} [vulnerabilities]
 * @property {number} [code_smells]
 * @property {number} [security_hotspots]
 * @property {number} [duplicated_lines_density]
 * @property {number} [cognitive_complexity]
 * @property {number} [ncloc]
 * @property {number} [sqale_index]
 *
 * @typedef {Object} SonarIssue
 * @property {string} key
 * @property {string} rule
 * @property {'BLOCKER'|'CRITICAL'|'MAJOR'|'MINOR'|'INFO'|string} severity
 * @property {string} component
 * @property {number} [line]
 * @property {string} message
 * @property {string} [type]
 *
 * @typedef {Object} SonarReport
 * @property {'ok'|'unavailable'|'error'|string} status
 * @property {string} [project_key]
 * @property {SonarMetrics} [metrics]
 * @property {SonarIssue[]} [issues]
 * @property {string} [message]
 *
 * @typedef {Object} ProjectReport
 * @property {SonarReport|null} [sonar]
 */

export const SONAR_SEVERITIES = ['BLOCKER', 'CRITICAL', 'MAJOR', 'MINOR', 'INFO']

/** Tipos de hallazgo que SonarCloud asigna a cada incidencia de la lista. */
export const SONAR_TYPES = ['BUG', 'VULNERABILITY', 'CODE_SMELL']

export const TYPE_LABEL = {
 BUG: 'Error lógico',
 VULNERABILITY: 'Vulnerabilidad',
 CODE_SMELL: 'Práctica mejorable',
 OTHER: 'Sin clasificar',
}

/** Devuelve el tipo conocido de una incidencia o ``OTHER`` si SonarCloud no lo informó. */
export function sonarTypeOf(issue = {}) {
 return SONAR_TYPES.includes(issue.type) ? issue.type : 'OTHER'
}

export const SEVERITY_LABEL = {
 BLOCKER: 'Bloqueante',
 CRITICAL: 'Crítica',
 MAJOR: 'Mayor',
 MINOR: 'Menor',
 INFO: 'Informativa',
}

export const SONAR_METRIC_CARDS = [
 { key: 'bugs', label: 'Defectos', icon: 'alertOctagon', tone: 'rose', hint: 'Errores detectados' },
 { key: 'vulnerabilities', label: 'Vulnerabilidades', icon: 'shield', tone: 'rose', hint: 'Riesgos de seguridad' },
 { key: 'code_smells', label: 'Olores de código', icon: 'scan', tone: 'amber', hint: 'Deuda de mantenibilidad' },
 { key: 'cognitive_complexity', label: 'Complejidad cognitiva', icon: 'brain', tone: 'brand', hint: 'Costo de comprensión' },
 {
  key: 'duplicated_lines_density',
  label: '% Duplicación',
  icon: 'layers',
  tone: 'accent',
  hint: 'Líneas duplicadas',
  unit: '%',
  decimals: 1,
 },
]

export const SEVERITY_TONE = {
 BLOCKER: 'border-[#8E1430]/40 bg-[#FDECEF] text-[#8E1430]',
 CRITICAL: 'border-[#BB1B38]/30 bg-[#FDECEF] text-[#BB1B38]',
 MAJOR: 'border-[#B45309]/30 bg-[#FEF3E2] text-[#9A5A1A]',
 MINOR: 'border-[#2952FF]/25 bg-[#EEF2FF] text-[#2952FF]',
 INFO: 'border-[#64748B]/25 bg-[#F1F5F9] text-[#4A5562]',
}

/** Extrae la ruta relativa después de ``projectKey:`` y elimina el prefijo ``./``. */
export function relativeSonarPath(component = '') {
 if (!component) return ''
 const raw = component.includes(':') ? component.split(':').slice(1).join(':') : component
 return raw.replace(/^\.\//, '')
}

/** Devuelve solo el nombre del archivo para mostrarlo en la tabla. */
export function shortSonarFile(component = '') {
 const relative = relativeSonarPath(component)
 const segments = relative.split('/').filter(Boolean)
 return segments[segments.length - 1] || relative
}

const COMMON_RULE_MESSAGES_ES = {
 'java:S106': 'Reemplace el uso directo de System.out o System.err por un logger.',
 'java:S1118': 'Agregue un constructor privado para ocultar el constructor público implícito en la clase utilitaria.',
 'java:S1128': 'Elimine esta importación sin usar.',
 'java:S1186': 'Agregue un comentario anidado explicando por qué este método está vacío o complételo.',
 'java:S1220': 'Mueva este archivo a un paquete nombrado en lugar del paquete por defecto.',
 'java:S125': 'Elimine este bloque de código comentado.',
 'java:S1481': 'Elimine esta variable local que no se utiliza.',
 'java:S1068': 'Elimine este atributo privado que no se utiliza.',
 'java:S1144': 'Elimine este método privado sin usar.',
 'java:S1854': 'Elimine esta asignación innecesaria a la variable.',
 'java:S1192': 'Defina una constante para evitar repetir esta cadena literal.',
 'java:S3776': 'Refactorice este método para reducir su complejidad cognitiva al umbral permitido.',
 'java:S1104': 'Encapsule este campo convirtiéndolo en privado y proveyendo métodos de acceso si es necesario.',
 'java:S2095': 'Asegure cerrar este recurso (por ejemplo, usando try-with-resources).',
 'java:S1604': 'Convierta esta clase interna anónima en una expresión lambda.',
 'java:S1066': 'Combine este condicional if anidado con el condicional padre.',
}

export function translateSonarMessage(rule = '', message = '') {
 if (rule && COMMON_RULE_MESSAGES_ES[rule]) {
  return COMMON_RULE_MESSAGES_ES[rule]
 }
 return message
}

export function normalizeSonarIssue(issue = {}, index = 0) {
 const relative = relativeSonarPath(issue.component ?? issue.file ?? '')
 const line = Number(issue.line)
 const rule = issue.rule ?? ''
 return {
  key: issue.key ?? `${rule || 'issue'}-${relative || 'archivo'}-${line || index}`,
  rule,
  severity: String(issue.severity ?? 'INFO').toUpperCase(),
  component: relative,
  file: relative,
  line: Number.isFinite(line) && line > 0 ? line : null,
  message: translateSonarMessage(rule, issue.message ?? ''),
  type: String(issue.type ?? '').toUpperCase(),
 }
}

/** Normaliza el bloque ``sonar`` del backend y tolera reportes antiguos sin SonarCloud. */
export function normalizeSonarReport(sonar) {
 if (!sonar) return null
 return {
  status: typeof sonar.status === 'string' ? sonar.status : 'unavailable',
  projectKey: sonar.project_key ?? sonar.projectKey ?? '',
  branch: sonar.branch ?? null,
  metrics: sonar.metrics ?? {},
  issues: Array.isArray(sonar.issues) ? sonar.issues.map(normalizeSonarIssue) : [],
  message: sonar.message ?? sonar.error ?? '',
 }
}
