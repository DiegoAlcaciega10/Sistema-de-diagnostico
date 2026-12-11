/**
 * Catálogo de métricas QMOOD (Bansiya & Davis, 2002) y utilidades de cálculo.
 *
 * La capa visual consume estos metadatos para mostrar las 11 métricas L3,
 * los 6 atributos L1, el OQI y el TDPI con la misma semántica que el futuro
 * analizador Java. Los datos de esta fase son simulados, pero las ecuaciones
 * son las definidas en el modelo QMOOD y en SQMetrics (Sofronas et al., 2023).
 */

export const QMOOD_L3 = [
 {
  id: 'dsc',
  label: 'DSC',
  name: 'Diseño de clases',
  description: 'Total de clases e interfaces del proyecto.',
  reference: 24,
  positive: true,
 },
 {
  id: 'dam',
  label: 'DAM',
  name: 'Acceso a datos',
  description: 'Proporción de atributos privados o protegidos.',
  reference: 1,
  positive: true,
  format: 'ratio',
 },
 {
  id: 'dcc',
  label: 'DCC',
  name: 'Acoplamiento directo',
  description: 'Clases del proyecto referenciadas por la clase.',
  reference: 8,
  positive: false,
 },
 {
  id: 'cam',
  label: 'CAM',
  name: 'Cohesión entre métodos',
  description: 'Coincidencia de tipos de parámetros entre métodos.',
  reference: 1,
  positive: true,
  format: 'ratio',
 },
 {
  id: 'moa',
  label: 'MOA',
  name: 'Agregación',
  description: 'Atributos de instancia que agregan clases del proyecto.',
  reference: 5,
  positive: true,
 },
 {
  id: 'mfa',
  label: 'MFA',
  name: 'Abstracción funcional',
  description: 'Proporción de métodos heredados accesibles.',
  reference: 1,
  positive: true,
  format: 'ratio',
 },
 {
  id: 'nop',
  label: 'NOP',
  name: 'Métodos polimórficos',
  description: 'Métodos abstractos, de interfaz o sobrescritos.',
  reference: 8,
  positive: true,
 },
 {
  id: 'cis',
  label: 'CIS',
  name: 'Tamaño de interfaz',
  description: 'Métodos públicos propios de la clase.',
  reference: 18,
  positive: true,
 },
 {
  id: 'nom',
  label: 'NOM',
  name: 'Número de métodos',
  description: 'Total de métodos propios de la clase.',
  reference: 26,
  positive: false,
 },
 {
  id: 'noh',
  label: 'NOH',
  name: 'Raíces jerárquicas',
  description: 'Clases raíz con al menos un descendiente directo.',
  reference: 6,
  positive: true,
 },
 {
  id: 'ana',
  label: 'ANA',
  name: 'Profundidad promedio',
  description: 'Ancestros promedio por ruta hacia la raíz.',
  reference: 4,
  positive: true,
 },
]

// Métricas que son conteos en el motor (número de clases, métodos o jerarquías): se muestran sin decimales.
// Las demás son proporciones o promedios por clase y se muestran con 2 decimales.
const COUNT_METRICS = new Set(['dsc', 'nop', 'cis', 'nom', 'noh'])

export const formatL3Value = (metricId, value) => {
 const number = Number(value ?? 0)
 if (!Number.isFinite(number)) return '—'
 return COUNT_METRICS.has(metricId) ? String(Math.round(number)) : number.toFixed(2)
}

export const QMOOD_L1 = [
 {
  id: 'reutilizacion',
  label: 'Reutilización',
  color: '#3B6682',
  equation: '−0.25·DCC + 0.25·CAM + 0.50·CIS + 0.50·DSC',
 },
 {
  id: 'flexibilidad',
  label: 'Flexibilidad',
  color: '#0E0E0E',
  equation: '0.25·DAM − 0.25·DCC + 0.50·MOA + 0.50·NOP',
 },
 {
  id: 'comprensibilidad',
  label: 'Comprensibilidad',
  color: '#2F7A1F',
  equation: '−0.33·ANA + 0.33·DAM − 0.33·DCC + 0.33·CAM − 0.33·NOP − 0.33·NOM − 0.33·DSC',
 },
 {
  id: 'funcionalidad',
  label: 'Funcionalidad',
  color: '#A9C1D6',
  equation: '0.12·CAM + 0.22·NOP + 0.22·CIS + 0.22·DSC + 0.22·NOH',
 },
 {
  id: 'extensibilidad',
  label: 'Extensibilidad',
  color: '#193b3e',
  equation: '0.50·ANA − 0.50·DCC + 0.50·MFA + 0.50·NOP',
 },
 {
  id: 'efectividad',
  label: 'Efectividad',
  color: '#0e7490',
  equation: '0.20·ANA + 0.20·DAM + 0.20·MOA + 0.20·MFA + 0.20·NOP',
 },
]

export const PILLAR_METRICS = {
 abstraction: ['ana', 'cam'],
 encapsulation: ['dam'],
 inheritance: ['mfa', 'noh'],
 polymorphism: ['nop'],
}

export const PILLAR_L1 = {
 abstraction: ['comprensibilidad', 'funcionalidad'],
 encapsulation: ['flexibilidad', 'comprensibilidad'],
 inheritance: ['reutilizacion', 'extensibilidad'],
 polymorphism: ['extensibilidad', 'efectividad'],
}

export const OQI_REFERENCE = 24

const round = (value, digits = 2) => Number(value.toFixed(digits))
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

/** Calcula los seis atributos L1 con la matriz oficial y ambos índices globales. */
export function calculateQmood(l3) {
 const value = (id) => l3?.[id] ?? 0

 const l1 = {
  reutilizacion: round(-0.25 * value('dcc') + 0.25 * value('cam') + 0.5 * value('cis') + 0.5 * value('dsc')),
  flexibilidad: round(0.25 * value('dam') - 0.25 * value('dcc') + 0.5 * value('moa') + 0.5 * value('nop')),
  comprensibilidad: round(
   -0.33 * value('ana') +
    0.33 * value('dam') -
    0.33 * value('dcc') +
    0.33 * value('cam') -
    0.33 * value('nop') -
    0.33 * value('nom') -
    0.33 * value('dsc'),
  ),
  funcionalidad: round(
   0.12 * value('cam') + 0.22 * value('nop') + 0.22 * value('cis') + 0.22 * value('dsc') + 0.22 * value('noh'),
  ),
  extensibilidad: round(0.5 * value('ana') - 0.5 * value('dcc') + 0.5 * value('mfa') + 0.5 * value('nop')),
  efectividad: round(0.2 * value('ana') + 0.2 * value('dam') + 0.2 * value('moa') + 0.2 * value('mfa') + 0.2 * value('nop')),
 }

 const oqi = round(Object.values(l1).reduce((sum, item) => sum + item, 0))
 const normalized = Object.fromEntries(
  QMOOD_L3.map((metric) => {
   const ratio = clamp(value(metric.id) / metric.reference, 0, 1)
   return [metric.id, round(metric.positive ? ratio : 1 - ratio)]
  }),
 )
 const tdpi = round(Object.values(normalized).reduce((sum, item) => sum + item, 0))

 return { l1, l2: normalized, oqi, tdpi }
}

/** Escala un atributo L1 (que puede ser negativo) a un porcentaje legible en radar. */
export function attributePercent(value) {
 return Math.round(clamp((value + 4) / 12, 0.04, 1) * 100)
}

/** Formatea una métrica L3 según su naturaleza. */
export function formatMetric(metricId, value) {
 const metric = QMOOD_L3.find((item) => item.id === metricId)
 if (!metric) return String(value)
 return metric.format === 'ratio' ? value.toFixed(2) : String(Math.round(value))
}
