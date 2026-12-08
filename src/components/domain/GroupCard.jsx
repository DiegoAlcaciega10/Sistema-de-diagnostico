import Button from '../ui/Button'
import Icon from '../ui/Icon'

export default function GroupCard({ group, studentCount, teacherName, editable = false, selected = false, onSelect, onEdit, onDelete }) {
 return (
  <div
   className={`p-5 transition-colors duration-150 ${selected ? 'bg-[#122338] text-white' : 'bg-[#F0F9FF] text-[#122338] hover:bg-[#efe8da]'}`}
   aria-current={selected ? 'true' : undefined}
  >
   <div className="flex flex-wrap items-start justify-between gap-3">
    <div className="min-w-0">
     <div className="flex items-center gap-2">
      <Icon name="folder" className={`h-4 w-4 ${selected ? 'text-[#A9C1D6]' : 'text-[#3B6682]'}`} />
      <span className={`font-mono text-[11px] font-semibold tracking-[0.04em] ${selected ? 'text-[#A9C1D6]' : 'text-[#4A5562]'}`}>NRC {group.nrc}</span>
     </div>
     <h3 className={`mt-3 truncate font-[Archivo] text-lg font-bold tracking-[-0.01em] ${selected ? 'text-white' : 'text-[#122338]'}`} title={group.subject}>
      {group.subject}
     </h3>
    </div>
    <span className={`px-2 py-1 font-mono text-[10px] tabular-nums ${selected ? 'bg-white/10 text-[#A9C1D6]' : 'bg-white text-[#4A5562]'}`}>
     {group.period}
    </span>
   </div>

   <dl className={`mt-5 grid grid-cols-2 gap-4 border-t pt-4 text-[13px] ${selected ? 'border-white/10' : 'border-[rgba(18,35,56,0.08)]'}`}>
    <div>
     <dt className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${selected ? 'text-[#A9C1D6]' : 'text-[#4A5562]'}`}>Estudiantes</dt>
     <dd className={`mt-1 font-mono font-semibold tabular-nums ${selected ? 'text-white' : 'text-[#122338]'}`}>{studentCount}</dd>
    </div>
    <div className="min-w-0">
     <dt className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${selected ? 'text-[#A9C1D6]' : 'text-[#4A5562]'}`}>Docente</dt>
     <dd className={`mt-1 truncate font-medium ${selected ? 'text-white' : 'text-[#122338]'}`} title={teacherName}>{teacherName}</dd>
    </div>
   </dl>

   <div className="mt-5 flex flex-wrap items-center gap-2">
    <Button variant={selected ? 'secondary' : 'primary'} size="sm" className={selected ? 'bg-white text-[#122338] hover:bg-[#F0F9FF]' : ''} onClick={() => onSelect?.(group.id)}>
     {selected ? 'Grupo activo' : 'Abrir grupo'}
    </Button>
    {editable ? (
     <>
      <Button variant="ghost" size="sm" icon="edit" className={selected ? 'text-[#A9C1D6] hover:bg-white/10 hover:text-white' : ''} onClick={() => onEdit?.(group)}>Editar</Button>
      <Button variant="ghost" size="sm" icon="trash" className={selected ? 'text-[#A9C1D6] hover:bg-white/10 hover:text-white' : ''} onClick={() => onDelete?.(group)}>Eliminar</Button>
     </>
    ) : (
     <span className={`inline-flex items-center gap-1.5 text-[11px] ${selected ? 'text-[#A9C1D6]' : 'text-[#4A5562]'}`}>
      <Icon name="eye" className="h-3.5 w-3.5" />
      Solo lectura
     </span>
    )}
   </div>
  </div>
 )
}
