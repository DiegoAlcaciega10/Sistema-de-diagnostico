import { useState } from 'react'
import Button from '../ui/Button'
import Icon from '../ui/Icon'

const formatTime = (timestamp) =>
 new Date(timestamp).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })

// Aviso previo al vencimiento de la sesión, con opción de renovarla sin perder lo que se está editando.
export default function SessionExpiryBanner({ expiresAt, onRenew }) {
 const [renewing, setRenewing] = useState(false)
 const [failed, setFailed] = useState(false)

 const renew = async () => {
  setRenewing(true)
  setFailed(false)
  const renewed = await onRenew()
  setRenewing(false)
  setFailed(!renewed)
 }

 return (
  <div role="alert" className="border-b border-[rgba(18,35,56,0.08)] bg-[#F0F9FF]">
   <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px] text-[#122338] sm:px-6 lg:px-8">
    <p className="flex items-center gap-2">
     <Icon name="clock" className="h-4 w-4 shrink-0 text-[#D87A4A]" />
     <span>Su sesión vence a las <span className="font-semibold tabular-nums">{formatTime(expiresAt)}</span>. Guarde sus cambios o mantenga la sesión activa.</span>
     {failed ? <span className="font-semibold text-[#D87A4A]"> No se pudo renovar; intente de nuevo.</span> : null}
    </p>
    <Button size="sm" variant="secondary" onClick={renew} disabled={renewing} className="bg-white">
     {renewing ? 'Renovando…' : 'Mantener sesión'}
    </Button>
   </div>
  </div>
 )
}
