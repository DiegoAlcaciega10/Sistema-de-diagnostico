import { useEffect, useId, useRef } from 'react'
import Icon from './Icon'

const sizes = {
 sm: 'max-w-sm',
 md: 'max-w-lg',
 lg: 'max-w-2xl',
 xl: 'max-w-4xl',
}

const isOutside = (event, dialog) => {
 if (!dialog) return false
 const rect = dialog.getBoundingClientRect()
 return (
  event.clientX < rect.left ||
  event.clientX > rect.right ||
  event.clientY < rect.top ||
  event.clientY > rect.bottom
 )
}

export default function Modal({ isOpen, onClose, title, description, children, footer, size = 'md' }) {
 const dialogRef = useRef(null)
 const pressedOutside = useRef(false)
 const titleId = useId()
 const descriptionId = useId()

 useEffect(() => {
  const dialog = dialogRef.current
  if (!dialog) return
  if (isOpen && !dialog.open) dialog.showModal()
  if (!isOpen && dialog.open) dialog.close()
 }, [isOpen])

 return (
  <dialog
   ref={dialogRef}
   closedby="any"
   aria-labelledby={titleId}
   aria-describedby={description ? descriptionId : undefined}
   onClose={onClose}
   onPointerDown={(event) => {
    pressedOutside.current = isOutside(event, dialogRef.current)
   }}
   onPointerUp={(event) => {
    if (pressedOutside.current && isOutside(event, dialogRef.current)) onClose()
    pressedOutside.current = false
   }}
   className={`modal-window m-auto w-[calc(100%-2rem)] rounded-none border-0 bg-white p-0 text-[#122338] shadow-none ${sizes[size]}`}
  >
   <div className="flex items-start justify-between gap-4 border-b border-[rgba(18,35,56,0.08)] bg-[#F0F9FF] px-6 py-5">
    <div>
     <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4A5562]">Detalle</p>
     <h2 id={titleId} className="mt-2 font-[Archivo] text-xl font-bold tracking-[-0.02em] text-[#122338]">
      {title}
     </h2>
     {description ? (
      <p id={descriptionId} className="mt-2 text-[13px] leading-6 text-[#4A5562]">
       {description}
      </p>
     ) : null}
    </div>
    <button
     type="button"
     onClick={onClose}
     aria-label="Cerrar ventana"
     className="p-2 text-[#4A5562] transition-colors hover:bg-white hover:text-[#122338]"
    >
     <Icon name="close" />
    </button>
   </div>

   <div className="max-h-[60dvh] overflow-y-auto overscroll-contain px-6 py-5">{children}</div>

   {footer ? (
    <div className="flex flex-wrap justify-end gap-2 border-t border-[rgba(18,35,56,0.08)] bg-white px-6 py-4">
     {footer}
    </div>
   ) : null}
  </dialog>
 )
}
