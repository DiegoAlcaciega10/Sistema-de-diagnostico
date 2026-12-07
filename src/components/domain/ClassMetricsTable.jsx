import GhBox from '../ui/GhBox'

/** Tabla de extracción AST por clase Java con banderas de puntos ciegos. */
export default function ClassMetricsTable({ classes = [], embedded = false }) {
  if (classes.length === 0) return null

  const table = (
      <div className="diagnosis-table-wrapper" role="region" aria-label="Métricas QMOOD por clase" tabIndex={0}>
        <table className="diagnosis-table">
          <caption className="sr-only">Métricas L3 y alertas por clase Java</caption>
          <thead>
            <tr>
              <th scope="col">Clase / Interfaz</th>
              <th scope="col">Herencia</th>
              <th scope="col">DAM</th>
              <th scope="col">DCC</th>
              <th scope="col">CAM</th>
              <th scope="col">MOA</th>
              <th scope="col">MFA</th>
              <th scope="col">NOP</th>
              <th scope="col">CIS</th>
              <th scope="col">NOM</th>
              <th scope="col">Puntos ciegos</th>
            </tr>
          </thead>
          <tbody>
            {classes.map((cls) => {
              const parents = [cls.superclass, ...(cls.superInterfaces ?? [])].filter(Boolean)
              return (
                <tr key={cls.name}>
                  <th scope="row">
                    <span className="font-mono text-xs font-semibold text-[#061822]">{cls.name}</span>
                    <span className="ml-1.5 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-normal text-[#10303f]/60">
                      {cls.kind ?? 'class'}
                    </span>
                  </th>
                  <td data-label="Herencia" className="font-mono text-[11px] text-[#10303f]/70">
                    {parents.length > 0 ? parents.join(', ') : '—'}
                  </td>
                  <td data-label="DAM" className="tabular-nums font-mono text-xs">{Number(cls.dam ?? 0).toFixed(2)}</td>
                  <td data-label="DCC" className="tabular-nums font-mono text-xs">{cls.dcc ?? 0}</td>
                  <td data-label="CAM" className="tabular-nums font-mono text-xs">{Number(cls.cam ?? 0).toFixed(2)}</td>
                  <td data-label="MOA" className="tabular-nums font-mono text-xs">{cls.moa ?? 0}</td>
                  <td data-label="MFA" className="tabular-nums font-mono text-xs">{Number(cls.mfa ?? 0).toFixed(2)}</td>
                  <td data-label="NOP" className="tabular-nums font-mono text-xs">{cls.nop ?? 0}</td>
                  <td data-label="CIS" className="tabular-nums font-mono text-xs">{cls.cis ?? 0}</td>
                  <td data-label="NOM" className="tabular-nums font-mono text-xs">{cls.nom ?? 0}</td>
                  <td data-label="Puntos ciegos">
                    <div className="flex flex-wrap gap-1">
                      {cls.isAnemic ? (
                        <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-800">
                          Clase anémica
                        </span>
                      ) : null}
                      {cls.usesInstanceof ? (
                        <span className="rounded border border-rose-300 bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-rose-800">
                          Usa instanceof
                        </span>
                      ) : null}
                      {!cls.isAnemic && !cls.usesInstanceof ? (
                        <span className="font-mono text-[11px] text-[#10303f]/40">Sin alertas</span>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
  )

  // Dentro de una sección desplegable se muestra solo la tabla, sin repetir el encabezado.
  if (embedded) return table

  return (
    <GhBox
      title="Extracción AST por clase / interfaz"
      subtitle="Métricas L3 individuales y banderas de control (clase anémica e instanceof)"
      actions={
        <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1f9eb3]">
          {classes.length} entidad(es)
        </span>
      }
      bodyClassName="p-0"
    >
      {table}
    </GhBox>
  )
}
