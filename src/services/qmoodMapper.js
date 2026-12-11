import { QMOOD_L1, QMOOD_L3 } from '../data/qmood'
import { normalizeSonarReport } from './sonarMapper'

// Umbral desde el que cada pilar es Satisfactorio (modelo del Hito 3, sección 4.3, escala 0-1).
// El backend (motor 1.2) lo envía en cada pilar; estos valores solo cubren reportes antiguos.
const PILLAR_META = {
 abstraction: {
  description: 'Modelado claro de clases, interfaces y responsabilidades del dominio.',
  threshold: 0.65,
 },
 encapsulation: {
  description: 'Protección de datos internos y control de dependencias entre clases.',
  threshold: 0.7,
 },
 inheritance: {
  description: 'Reutilización y extensión ordenada mediante jerarquías de clases.',
  threshold: 0.6,
 },
 polymorphism: {
  description: 'Uso de interfaces y sobrescritura en lugar de condicionales repetitivos.',
  threshold: 0.58,
 },
}

// Nivel global del Hito 3: promedio de los 4 pilares; Satisfactorio desde 7.5 y En desarrollo desde 5.5.
const overallFromScore = (score) => {
 if (score >= 7.5) return 'Satisfactorio'
 if (score >= 5.5) return 'En desarrollo'
 return 'Deficiente'
}

const buildClassAstSummary = (classes) => {
 if (!classes || classes.length === 0) {
  return {
   code: '// No se encontraron declaraciones de clase o interfaz en el archivo.',
   astNodes: ['compilation_unit: 0 entidades'],
   highlightLines: [],
  }
 }

 const lines = classes.slice(0, 6).map((cls) => {
  const parent = cls.superclass ? ` extends ${cls.superclass}` : ''
  const ifaces = cls.super_interfaces?.length ? ` implements ${cls.super_interfaces.join(', ')}` : ''
  return `${cls.kind === 'interface' ? 'interface' : cls.kind === 'abstract_class' ? 'abstract class' : 'class'} ${cls.name}${parent}${ifaces} { /* NOM=${cls.metrics?.nom ?? 0}, DAM=${cls.metrics?.dam ?? 0}, NOP=${cls.metrics?.nop ?? 0} */ }`
 })

 const astNodes = classes.slice(0, 4).flatMap((cls) => [
  `${cls.kind === 'interface' ? 'interface_declaration' : 'class_declaration'}: ${cls.name}`,
  ...(cls.is_anemic ? [`anemic_class: ${cls.name}`] : []),
  ...(cls.uses_instanceof ? [`instanceof_expression: ${cls.name}`] : []),
 ])

 return {
  code: lines.join('\n'),
  astNodes: astNodes.slice(0, 6),
  highlightLines: [1],
 }
}

/** Convierte el ProjectReport real del backend FastAPI al formato del diagnóstico visual. */
export function mapReportToDiagnosis({ studentId, fileName, report }) {
 const l3 = report.l3 ?? {}
 const l2 = report.l3_normalized ?? {}
 const l1 = report.l1 ?? {}
 const classes = (report.classes ?? []).map((cls) => ({
  name: cls.name,
  kind: cls.kind === 'abstract_class' ? 'abstract class' : cls.kind,
  superclass: cls.superclass,
  superInterfaces: cls.super_interfaces ?? [],
  dam: cls.metrics?.dam ?? 0,
  dcc: cls.metrics?.dcc ?? 0,
  cam: cls.metrics?.cam ?? 0,
  moa: cls.metrics?.moa ?? 0,
  mfa: cls.metrics?.mfa ?? 0,
  nop: cls.metrics?.nop ?? 0,
  cis: cls.metrics?.cis ?? 0,
  nom: cls.metrics?.nom ?? 0,
  isAnemic: Boolean(cls.is_anemic),
  usesInstanceof: Boolean(cls.uses_instanceof),
  filePath: cls.file_path,
  instanceofLines: cls.instanceof_lines ?? [],
  sourceCode: cls.source_code ?? '',
 }))

 const evidence = buildClassAstSummary(report.classes)
 const sourceClass =
  (report.classes ?? []).find((cls) => cls.uses_instanceof) ??
  (report.classes ?? []).find((cls) => cls.is_anemic) ??
  report.classes?.[0]
 if (sourceClass?.source_code) {
  evidence.code = sourceClass.source_code
  evidence.highlightLines = sourceClass.instanceof_lines ?? []
  evidence.astNodes = [
   `${sourceClass.kind === 'interface' ? 'interface_declaration' : 'class_declaration'}: ${sourceClass.name}`,
   ...(sourceClass.is_anemic ? [`anemic_class: ${sourceClass.name}`] : []),
   ...(sourceClass.uses_instanceof ? [`instanceof_expression: ${sourceClass.name}`] : []),
  ]
 }

 const pillars = (report.pillars ?? []).map((pillar) => {
  const meta = PILLAR_META[pillar.id] ?? { description: '', threshold: 0.6 }
  return {
   id: pillar.id,
   name: pillar.name,
   description: meta.description,
   score: Number(((pillar.score ?? 0) / 10).toFixed(2)),
   level: pillar.level,
   threshold: typeof pillar.threshold === 'number' ? pillar.threshold / 10 : meta.threshold,
   metrics: (pillar.metrics_used ?? []).map((metricId) => {
    const def = QMOOD_L3.find((item) => item.id === metricId)
    return {
     id: metricId,
     label: def?.label ?? metricId.toUpperCase(),
     name: def?.name ?? def?.label ?? metricId,
     value: l3[metricId] ?? 0,
    }
   }),
   attributes: (pillar.l1_attributes ?? []).map((attrId) => {
    const def = QMOOD_L1.find((item) => item.id === attrId)
    return {
     id: attrId,
     label: def?.label ?? attrId,
     value: l1[attrId] ?? 0,
    }
   }),
   evidence,
  }
 })

 const alertSuggestions = (report.alerts ?? []).map((alert) => ({
  id: `sug-${alert.id}`,
  pillar: alert.pillar,
  title: alert.title,
  detail: alert.detail,
  evidenceRef:
   alert.affected_classes?.length > 0
    ? `Clases afectadas: ${alert.affected_classes.join(', ')}`
    : `${fileName} · ${l3.dsc ?? 0} clase(s)`,
 }))

 const lowestPillars = [...pillars]
  .sort((a, b) => a.score - b.score)
  .slice(0, Math.max(0, 3 - alertSuggestions.length))
  .map((pillar) => ({
   id: `sug-pillar-${pillar.id}`,
   pillar: pillar.name,
   title: `Reforzar ${pillar.name.toLowerCase()}`,
   detail: `El puntaje en ${pillar.name} es ${(pillar.score * 10).toFixed(1)}/10. Conviene revisar sus indicadores de diseño para mejorar la claridad del código.`,
   evidenceRef: pillar.metrics.map((m) => `${m.name}: ${m.value}`).join(' · '),
  }))

 const aiFeedback = report.ai_feedback ?? null
 const geminiSuggestions =
  aiFeedback?.status === 'ok' && Array.isArray(aiFeedback.suggestions) && aiFeedback.suggestions.length > 0
   ? aiFeedback.suggestions.map((item, idx) => ({
      id: item.id ?? `ia-sug-${idx + 1}`,
      pillar: item.pillar ?? 'General',
      title: item.title ?? '',
      detail: item.detail ?? '',
      evidenceRef: item.evidence_ref ?? item.evidenceRef ?? '',
     }))
   : null

 // Se muestran los dos resultados de pensamiento computacional: el del motor (con puntaje) y el de la IA.
 const toCtDimension = (dim) => ({
  id: dim.id,
  name: dim.name,
  score: typeof dim.score === 'number' ? dim.score : null,
  level: dim.level,
  evidence: dim.evidence ?? '',
  reference: dim.reference ?? '',
 })
 const motorCt = (report.ct_dimensions ?? []).map(toCtDimension)
 const geminiCt =
  aiFeedback?.status === 'ok' && Array.isArray(aiFeedback.ct_dimensions) ? aiFeedback.ct_dimensions.map(toCtDimension) : []

 // Puntaje global 0-10: lo calcula el backend; en reportes antiguos se promedian los pilares.
 const overallScore =
  typeof report.overall_score === 'number'
   ? report.overall_score
   : pillars.length
    ? Number(((pillars.reduce((sum, item) => sum + item.score, 0) / pillars.length) * 10).toFixed(2))
    : 0

 return {
  id: `dia-${studentId}`,
  studentId,
  fileName,
  analyzedAt: (report.analyzed_at ?? new Date().toISOString()).slice(0, 10),
  overallScore,
  overallLevel: report.overall_level ?? overallFromScore(overallScore),
  sonar: normalizeSonarReport(report.sonar ?? null),
  qmood: {
   l3,
   l2,
   references: report.l3_references ?? {},
   l1,
   oqi: report.indices?.oqi ?? 0,
   tdpi: report.indices?.tdpi ?? 0,
   alerts: report.alerts ?? [],
   classes,
  },
  pillars,
  aiSuggestions: {
   promptVersion: aiFeedback?.prompt_version ?? 'AST-QMOOD-v1',
   aiStatus: aiFeedback?.status ?? 'not_run',
   aiError: aiFeedback?.error ?? '',
   items: geminiSuggestions ?? [...alertSuggestions, ...lowestPillars],
  },
  computationalThinking: {
   promptVersion: aiFeedback?.prompt_version ?? 'PC-QMOOD-v1',
   aiStatus: aiFeedback?.status ?? 'not_run',
   aiError: aiFeedback?.error ?? '',
   dimensions: motorCt,
   aiDimensions: geminiCt,
   citation:
    'Wing, J. M. (2006). Computational thinking. Communications of the ACM, 49(3), 33–35. https://doi.org/10.1145/1118178.1118215',
  },
 }
}
