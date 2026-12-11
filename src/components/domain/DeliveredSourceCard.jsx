import { useEffect, useState } from 'react'
import { analysisApi } from '../../services/apiClient'
import CodeLineViewer from '../ui/CodeLineViewer'
import GhBox from '../ui/GhBox'
import Icon from '../ui/Icon'
import CodeTrafficLight from './CodeTrafficLight'

const BLOCK_TARGET_LINES = 24

const ALERT_SHORT_LABEL = {
  'anemic-classes': 'Clase anémica: solo getters/setters',
  'instanceof-dispatch': 'Usa instanceof en lugar de polimorfismo',
  'high-coupling': 'Acoplamiento alto (DCC)',
}

const CLASS_STATUS = {
  critical: { label: 'Alerta crítica', color: '#BB1B38', soft: '#FDECEF' },
  warning: { label: 'Por revisar', color: '#B45309', soft: '#FEF3E2' },
  ok: { label: 'Sin alertas de diseño', color: '#2F7A1F', soft: '#EDF7EA' },
}

/** Alertas del motor QMOOD que mencionan a la clase y estado de semáforo resultante. */
function classDiagnosis(typeName, alerts, classes) {
  if (!typeName || !classes.some((cls) => cls.name === typeName)) return null
  const own = alerts.filter((alert) => (alert.affected_classes ?? []).includes(typeName))
  const status = own.some((alert) => alert.severity === 'critical')
    ? 'critical'
    : own.length > 0
      ? 'warning'
      : 'ok'
  const instanceofLines = classes.find((cls) => cls.name === typeName)?.instanceofLines ?? []
  const items = own.map((alert) => {
    const base = ALERT_SHORT_LABEL[alert.id] ?? alert.title
    return alert.id === 'instanceof-dispatch' && instanceofLines.length > 0
      ? `${base} · línea(s) ${instanceofLines.join(', ')}`
      : base
  })
  return { status, items, ...CLASS_STATUS[status] }
}
const TYPE_DECL_RE =
  /^\s*(?:public\s+|protected\s+|private\s+)?(abstract\s+)?(?:final\s+|static\s+)*(class|interface|enum|record)\s+([A-Za-z_]\w*)(?:\s+extends\s+([A-Za-z_][\w.<>,\s]*?))?(?:\s+implements\s+([A-Za-z_][\w.<>,\s]*?))?\s*\{?/
const METHOD_DECL_RE =
  /^\s*(?:public|protected|private)\s+(?:static\s+|final\s+|abstract\s+|synchronized\s+)*(?:[\w<>[\], ?]+\s+)?([A-Za-z_]\w*)\s*\([^;]*\)\s*(?:throws\s+[\w,\s]+)?\{?$/
const FIELD_DECL_RE =
  /^\s*(?:public|protected|private)\s+(?:static\s+|final\s+)*[\w<>[\], ?]+\s+([A-Za-z_]\w*)\s*(?:=|;)/

/** Analiza exactamente qué elementos Java aparecen dentro de un bloque de código. */
function describeBlockContents(code = '', startLine = 1, endLine = 1) {
  const lines = code.split('\n')
  let typeInfo = null
  const methods = []
  const fields = []
  let hasOverride = false
  let hasInstanceof = false
  let hasImports = false

  lines.forEach((line) => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('*')) return
    if (trimmed.startsWith('import ') || trimmed.startsWith('package ')) {
      hasImports = true
      return
    }
    if (trimmed.includes('@Override')) hasOverride = true
    if (/\binstanceof\b/.test(trimmed)) hasInstanceof = true

    const typeMatch = line.match(TYPE_DECL_RE)
    if (typeMatch && !typeInfo) {
      const kindMap = {
        class: typeMatch[1] ? 'Clase abstracta' : 'Clase',
        interface: 'Interfaz',
        enum: 'Enumeración',
        record: 'Registro',
      }
      typeInfo = {
        kind: kindMap[typeMatch[2]] ?? 'Clase',
        name: typeMatch[3],
        extendsName: typeMatch[4]?.trim() || null,
        implementsName: typeMatch[5]?.trim() || null,
      }
      return
    }

    const methodMatch = line.match(METHOD_DECL_RE)
    if (methodMatch && !['if', 'for', 'while', 'switch', 'catch'].includes(methodMatch[1])) {
      if (!methods.includes(methodMatch[1])) methods.push(methodMatch[1])
      return
    }

    const fieldMatch = line.match(FIELD_DECL_RE)
    if (fieldMatch && !fields.includes(fieldMatch[1])) {
      fields.push(fieldMatch[1])
    }
  })

  // Construir título exacto y resumen legible de lo que hay en este bloque
  let heading = `Segmento · líneas ${startLine}–${endLine}`
  if (typeInfo) {
    heading = `${typeInfo.kind} ${typeInfo.name}`
  } else if (methods.length > 0) {
    const preview = methods.slice(0, 2).map((m) => `${m}()`).join(', ')
    heading = methods.length > 2 ? `Métodos ${preview} y ${methods.length - 2} más` : `Métodos: ${preview}`
  } else if (fields.length > 0) {
    heading = `Atributos: ${fields.slice(0, 3).join(', ')}`
  } else if (hasImports) {
    heading = 'Declaración de paquete e importaciones'
  }

  const tags = []
  if (typeInfo?.extendsName) tags.push(`Hereda de ${typeInfo.extendsName}`)
  if (typeInfo?.implementsName) tags.push(`Implementa ${typeInfo.implementsName}`)
  if (fields.length > 0) tags.push(`${fields.length} atributo(s): ${fields.slice(0, 3).join(', ')}`)
  if (methods.length > 0) tags.push(`${methods.length} método(s): ${methods.slice(0, 3).map((m) => `${m}()`).join(', ')}`)
  if (hasOverride) tags.push('Sobrescritura (@Override)')
  if (hasInstanceof) tags.push('Usa instanceof')
  if (tags.length === 0) tags.push(`Líneas ${startLine} a ${endLine}`)

  return { heading, tags, hasInstanceof, typeName: typeInfo?.name ?? null }
}

/**
 * Divide un archivo Java en bloques ordenados por componente (clases/interfaces)
 * o en segmentos equilibrados cerca de saltos de método para mostrarlos en 2 columnas.
 */
function splitJavaIntoBlocks(code = '') {
  const lines = code.replace(/\n$/, '').split('\n')
  if (lines.length <= 14) {
    return [{ code, startLine: 1, endLine: lines.length }]
  }

  const declStarts = []
  lines.forEach((line, idx) => {
    const match = line.match(TYPE_DECL_RE)
    if (match) declStarts.push({ idx, name: match[3] })
  })

  if (declStarts.length > 1) {
    return declStarts.map((decl, i) => {
      const startIdx = i === 0 ? 0 : decl.idx
      const endIdx = i + 1 < declStarts.length ? declStarts[i + 1].idx : lines.length
      return {
        code: lines.slice(startIdx, endIdx).join('\n'),
        startLine: startIdx + 1,
        endLine: endIdx,
      }
    })
  }

  const blockCount = Math.max(2, Math.ceil(lines.length / BLOCK_TARGET_LINES))
  const step = Math.ceil(lines.length / blockCount)
  const blocks = []
  let cursor = 0

  for (let b = 0; b < blockCount && cursor < lines.length; b += 1) {
    const isLast = b === blockCount - 1
    let endIdx = isLast ? lines.length : Math.min(lines.length, cursor + step)

    if (!isLast) {
      for (let offset = 0; offset <= 4; offset += 1) {
        const forward = endIdx + offset
        if (forward < lines.length - 2 && (lines[forward - 1].trim() === '' || lines[forward - 1].trim() === '}')) {
          endIdx = forward
          break
        }
        const backward = endIdx - offset
        if (backward > cursor + 4 && (lines[backward - 1].trim() === '' || lines[backward - 1].trim() === '}')) {
          endIdx = backward
          break
        }
      }
    }

    blocks.push({
      code: lines.slice(cursor, endIdx).join('\n'),
      startLine: cursor + 1,
      endLine: endIdx,
    })
    cursor = endIdx
  }

  return blocks
}

/**
 * Código fuente real de la entrega dividido en bloques en 2 columnas,
 * detallando exactamente qué clase, atributos y métodos contiene cada bloque.
 */
export default function DeliveredSourceCard({ deliveryId, classes = [], alerts = [], overallScore, overallLevel }) {
  const [state, setState] = useState({ deliveryId: null, files: [], error: '' })
  const [chosenPath, setChosenPath] = useState('ALL')

  useEffect(() => {
    if (!deliveryId) return undefined
    let cancelled = false
    analysisApi
      .deliveryFiles(deliveryId)
      .then((files) => {
        if (!cancelled) setState({ deliveryId, files, error: '' })
      })
      .catch((caught) => {
        if (!cancelled) setState({ deliveryId, files: [], error: caught.message })
      })
    return () => {
      cancelled = true
    }
  }, [deliveryId])

  if (!deliveryId) return null
  const loaded = state.deliveryId === deliveryId
  const visibleFiles =
    chosenPath === 'ALL'
      ? state.files
      : state.files.filter((item) => item.ruta === chosenPath)

  const blocks = visibleFiles.flatMap((file) => {
    const highlightLines = classes
      .filter((cls) => cls.filePath === file.ruta)
      .flatMap((cls) => cls.instanceofLines ?? [])
    const rawParts =
      state.files.length > 1 && chosenPath === 'ALL' && file.contenido.split('\n').length <= 36
        ? [{ code: file.contenido, startLine: 1, endLine: file.contenido.replace(/\n$/, '').split('\n').length }]
        : splitJavaIntoBlocks(file.contenido)

    return rawParts.map((part) => {
      const info = describeBlockContents(part.code, part.startLine, part.endLine)
      return {
        key: `${file.ruta}-${part.startLine}`,
        fileName: file.ruta,
        shortFile: file.ruta.split('/').pop() || file.ruta,
        highlightLines,
        ...part,
        ...info,
        diagnosis: classDiagnosis(info.typeName, alerts, classes),
      }
    })
  })

  return (
    <GhBox
      title="Código entregado por componentes"
      subtitle={
        loaded
          ? `${state.files.length} archivo(s) · ${blocks.length} bloque(s) con detalle de clases, atributos y métodos`
          : 'Cargando código…'
      }
      actions={
        state.files.length > 1 ? (
          <select
            value={chosenPath}
            onChange={(event) => setChosenPath(event.target.value)}
            aria-label="Filtrar archivo a mostrar"
            className="max-w-64 rounded-full border border-[#2952FF]/20 bg-[#EEF2FF] px-3 py-1 font-mono text-[11px] font-medium text-[#122338] focus:border-[#2952FF] focus:outline-none"
          >
            <option value="ALL">Todos los archivos ({state.files.length})</option>
            {state.files.map((item) => (
              <option key={item.ruta} value={item.ruta}>
                {item.ruta}
              </option>
            ))}
          </select>
        ) : null
      }
      bodyClassName="p-4"
    >
      <div className="mb-4">
        <CodeTrafficLight score={overallScore} level={overallLevel} />
      </div>

      {state.error && loaded ? (
        <p role="alert" className="text-xs text-[#BB1B38]">
          {state.error}
        </p>
      ) : null}

      {blocks.length > 0 ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {blocks.map((block) => (
            <article
              key={block.key}
              className="overflow-hidden rounded-2xl border border-[#2952FF]/15 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
              style={block.diagnosis ? { borderLeft: `4px solid ${block.diagnosis.color}` } : undefined}
            >
              <header className="border-b border-[#2952FF]/15 bg-[#EEF2FF] px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-xs font-bold text-[#122338]">
                    <Icon name="code" className="h-3.5 w-3.5 text-[#2952FF]" />
                    {block.heading}
                  </h4>
                  <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#2952FF]">
                    {block.shortFile} · L{block.startLine}–{block.endLine}
                  </span>
                </div>
                {block.diagnosis ? (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                      style={{ backgroundColor: block.diagnosis.soft, color: block.diagnosis.color }}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: block.diagnosis.color }} aria-hidden="true" />
                      {block.diagnosis.label}
                    </span>
                    {block.diagnosis.items.map((item) => (
                      <span
                        key={item}
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{ backgroundColor: block.diagnosis.soft, color: block.diagnosis.color }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {block.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        tag.includes('instanceof')
                          ? 'bg-[#FDECEF] text-[#BB1B38]'
                          : 'bg-white/90 text-[#4A5562] ring-1 ring-[#2952FF]/20'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </header>

              <div className="p-2.5">
                <CodeLineViewer
                  title={`Líneas ${block.startLine}–${block.endLine}`}
                  fileName={block.fileName}
                  code={block.code}
                  startLine={block.startLine}
                  highlightLines={block.highlightLines}
                  showAstFooter={false}
                />
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </GhBox>
  )
}
