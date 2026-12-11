import GhBox from '../ui/GhBox'

/** Tabla de indicadores individuales por clase o interfaz Java. */
export default function ClassMetricsTable({ classes = [], embedded = false }) {
  if (classes.length === 0) return null

  const table = (
    <div className="diagnosis-table-wrapper" role="region" aria-label="Indicadores por clase" tabIndex={0}>
      <table className="diagnosis-table">
        <caption className="sr-only">Indicadores de diseño y alertas por clase Java</caption>
        <thead>
          <tr>
            <th scope="col">Clase / Interfaz</th>
            <th scope="col">Hereda de</th>
            <th scope="col" title="Proporción de atributos privados o protegidos (DAM)">Encapsulación</th>
            <th scope="col" title="Otras clases del proyecto con las que se conecta (DCC)">Acoplamiento</th>
            <th scope="col" title="Relación entre los métodos de la clase (CAM)">Cohesión</th>
            <th scope="col" title="Atributos que referencian otras clases del proyecto (MOA)">Composición</th>
            <th scope="col" title="Proporción de métodos heredados que aprovecha (MFA)">Herencia útil</th>
            <th scope="col" title="Métodos abstractos, de interfaz o sobrescritos (NOP)">Polimorfismo</th>
            <th scope="col" title="Métodos públicos propios de la clase (CIS)">Métodos públicos</th>
            <th scope="col" title="Cantidad total de métodos propios (NOM)">Total métodos</th>
            <th scope="col">Alertas</th>
          </tr>
        </thead>
        <tbody>
          {classes.map((cls) => {
            const parents = [cls.superclass, ...(cls.superInterfaces ?? [])].filter(Boolean)
            return (
              <tr key={cls.name}>
                <th scope="row">
                  <span className="font-mono text-xs font-semibold text-[#122338]">{cls.name}</span>
                  <span className="ml-1.5 rounded-full border border-sky-200 bg-[#F0F9FF] px-2 py-0.5 font-mono text-[10px] font-normal text-[#4A5562]">
                    {cls.kind ?? 'class'}
                  </span>
                </th>
                <td data-label="Hereda de" className="font-mono text-[11px] text-[#4A5562]">
                  {parents.length > 0 ? parents.join(', ') : '—'}
                </td>
                <td data-label="Encapsulación" className="tabular-nums font-mono text-xs">{Number(cls.dam ?? 0).toFixed(2)}</td>
                <td data-label="Acoplamiento" className="tabular-nums font-mono text-xs">{cls.dcc ?? 0}</td>
                <td data-label="Cohesión" className="tabular-nums font-mono text-xs">{Number(cls.cam ?? 0).toFixed(2)}</td>
                <td data-label="Composición" className="tabular-nums font-mono text-xs">{cls.moa ?? 0}</td>
                <td data-label="Herencia útil" className="tabular-nums font-mono text-xs">{Number(cls.mfa ?? 0).toFixed(2)}</td>
                <td data-label="Polimorfismo" className="tabular-nums font-mono text-xs">{cls.nop ?? 0}</td>
                <td data-label="Métodos públicos" className="tabular-nums font-mono text-xs">{cls.cis ?? 0}</td>
                <td data-label="Total métodos" className="tabular-nums font-mono text-xs">{cls.nom ?? 0}</td>
                <td data-label="Alertas">
                  <div className="flex flex-wrap gap-1">
                    {cls.isAnemic ? (
                      <span className="rounded-full border border-[#B45309]/30 bg-[#FEF3E2] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                        Solo getters/setters
                      </span>
                    ) : null}
                    {cls.usesInstanceof ? (
                      <span className="rounded-full border border-[#BB1B38]/25 bg-[#FDECEF] px-2 py-0.5 text-[10px] font-semibold text-[#BB1B38]">
                        Usa instanceof
                      </span>
                    ) : null}
                    {!cls.isAnemic && !cls.usesInstanceof ? (
                      <span className="text-[11px] text-[#4A5562]/55">Sin alertas</span>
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

  if (embedded) return table

  return (
    <GhBox
      title="Detalle por clase o interfaz"
      subtitle="Indicadores individuales y posibles alertas de diseño"
      actions={
        <span className="rounded-full bg-[#F0F9FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2952FF]">
          {classes.length} entidad(es)
        </span>
      }
      bodyClassName="p-0"
    >
      {table}
    </GhBox>
  )
}
