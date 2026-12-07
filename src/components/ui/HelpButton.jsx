import { useState } from 'react'
import Button from './Button'
import Modal from './Modal'

/** Botón de ayuda contextual que abre la explicación en un diálogo modal (ayuda y documentación). */
export default function HelpButton({ label = '¿Cómo leer esto?', title, description, size = 'lg', children }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="ghost" size="sm" icon="info" onClick={() => setOpen(true)} aria-haspopup="dialog">
        {label}
      </Button>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={title ?? label}
        description={description}
        size={size}
        footer={
          <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
            Entendido
          </Button>
        }
      >
        {open ? children : null}
      </Modal>
    </>
  )
}
