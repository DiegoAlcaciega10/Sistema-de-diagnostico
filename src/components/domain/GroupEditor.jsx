import { useState } from 'react'
import Button from '../ui/Button'
import Modal from '../ui/Modal'

const emptyForm = { nrc: '', subject: '', period: '2026-A' }
const inputClass =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-[#061822] focus:border-[#1f9eb3] focus:outline-none focus:ring-2 focus:ring-[#1f9eb3]/15'

export default function GroupEditor({ dialog, group, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(() =>
    group ? { nrc: group.nrc, subject: group.subject, period: group.period } : emptyForm,
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const updateField = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const handleSave = async () => {
    if (!form.nrc.trim() || !form.subject.trim()) {
      setError('El NRC y la asignatura son obligatorios.')
      return
    }
    setSaving(true)
    const result = await onSave(form)
    setSaving(false)
    if (!result?.ok) setError(result?.message ?? 'No se pudo guardar el grupo.')
  }

  const handleDelete = async () => {
    setSaving(true)
    const result = await onDelete()
    setSaving(false)
    if (!result?.ok) setError(result?.message ?? 'No se pudo eliminar el grupo.')
  }

  return (
    <>
      <Modal
        isOpen={dialog === 'form'}
        onClose={onClose}
        title={group ? 'Editar grupo NRC' : 'Nuevo grupo NRC'}
        description="El grupo se guarda en la base de datos y solo usted puede modificarlo."
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar grupo'}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[#10303f]/70">
            Código NRC
            <input
              autoFocus
              className={`${inputClass} mt-1.5`}
              value={form.nrc}
              onChange={(event) => updateField('nrc', event.target.value)}
              placeholder="4521"
            />
          </label>
          <label className="text-xs font-semibold text-[#10303f]/70">
            Período
            <select
              className={`${inputClass} mt-1.5`}
              value={form.period}
              onChange={(event) => updateField('period', event.target.value)}
            >
              <option value="2026-A">2026-A</option>
              <option value="2026-B">2026-B</option>
            </select>
          </label>
        </div>
        <label className="mt-4 block text-xs font-semibold text-[#10303f]/70">
          Asignatura
          <input
            className={`${inputClass} mt-1.5`}
            value={form.subject}
            onChange={(event) => updateField('subject', event.target.value)}
            placeholder="Programación Orientada a Objetos"
          />
        </label>
        {error ? (
          <p role="alert" className="mt-3 text-xs text-rose-700">
            {error}
          </p>
        ) : null}
      </Modal>

      <Modal
        isOpen={dialog === 'delete'}
        onClose={onClose}
        title="Confirmar eliminación del grupo"
        description="Se eliminarán de forma permanente sus estudiantes, entregas y diagnósticos."
        footer={
          <>
            <Button variant="secondary" autoFocus onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={handleDelete} disabled={saving}>
              {saving ? 'Eliminando…' : 'Eliminar grupo'}
            </Button>
          </>
        }
      >
        {error && dialog === 'delete' ? (
          <p role="alert" className="mb-3 text-xs text-rose-700">
            {error}
          </p>
        ) : null}
        <p className="text-sm text-[#10303f]/70">
          ¿Eliminar el NRC <strong className="text-[#061822]">{group?.nrc}</strong> · {group?.subject}?
        </p>
      </Modal>
    </>
  )
}
