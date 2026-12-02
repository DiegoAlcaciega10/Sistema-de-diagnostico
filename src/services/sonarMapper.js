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

export const SONAR_SEVERITIES = ['BLOCKER', 'CRITICAL', 'MAJOR', 'MINOR']

export const SONAR_METRIC_CARDS = [
  { key: 'bugs', label: 'Bugs', icon: 'alertOctagon', tone: 'rose', hint: 'Defectos confirmados' },
  { key: 'vulnerabilities', label: 'Vulnerabilidades', icon: 'shield', tone: 'rose', hint: 'Riesgos de seguridad' },
  { key: 'code_smells', label: 'Code Smells', icon: 'scan', tone: 'amber', hint: 'Deuda de mantenibilidad' },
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
  BLOCKER: 'border-rose-300 bg-rose-100 text-rose-800',
  CRITICAL: 'border-orange-300 bg-orange-100 text-orange-800',
  MAJOR: 'border-amber-300 bg-amber-100 text-amber-800',
  MINOR: 'border-sky-300 bg-sky-100 text-sky-800',
  INFO: 'border-slate-300 bg-slate-100 text-slate-600',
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

export function normalizeSonarIssue(issue = {}, index = 0) {
  const relative = relativeSonarPath(issue.component ?? issue.file ?? '')
  const line = Number(issue.line)
  return {
    key: issue.key ?? `${issue.rule ?? 'issue'}-${relative || 'archivo'}-${line || index}`,
    rule: issue.rule ?? '',
    severity: String(issue.severity ?? 'INFO').toUpperCase(),
    component: relative,
    file: relative,
    line: Number.isFinite(line) && line > 0 ? line : null,
    message: issue.message ?? '',
    type: issue.type ?? '',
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
