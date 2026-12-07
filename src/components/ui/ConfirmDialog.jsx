import Button from './Button'
import Modal from './Modal'

/** Confirmación antes de una acción que descarta trabajo del usuario (prevención de errores). */
export default function ConfirmDialog({
  isOpen,
  title,
  children,
  confirmLabel = 'Continuar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onCancel} autoFocus>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} size="sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-[#10303f]">{children}</div>
    </Modal>
  )
}
