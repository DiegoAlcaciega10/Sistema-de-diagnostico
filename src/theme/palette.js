// Paleta única del sistema (aprobada el 11/12/2026). Los mismos valores están como variables en index.css.
//
// - Azul de marca (#2952FF, ~229°): confianza e institucionalidad. Acciones principales y enlaces.
// - Su triada en el círculo cromático (±120°) coincide con el significado de los niveles:
//   rojo (~349°) para Deficiente y errores, verde (~109°) para Satisfactorio y operaciones correctas.
// - Ámbar: tono intermedio del «semáforo», solo para En desarrollo y advertencias.
// - Pizarra: neutro para «Sin evidencia» (ausencia de la técnica, no un error).
// - Tinta azul marino y un solo gris para el texto. Todos los pares de texto cumplen WCAG AA (≥ 4.5:1).
export const PALETTE = {
 brand: '#2952FF',
 brandSoft: '#EEF2FF',
 ink: '#122338',
 muted: '#4A5562',
 danger: '#BB1B38',
 dangerSoft: '#FDECEF',
 success: '#2F7A1F',
 successSoft: '#EDF7EA',
 warning: '#B45309',
 warningSoft: '#FEF3E2',
 neutral: '#64748B',
 neutralSoft: '#F1F5F9',
}

export const LEVEL_COLORS = {
 Deficiente: PALETTE.danger,
 'En desarrollo': PALETTE.warning,
 Satisfactorio: PALETTE.success,
 'Sin evidencia': PALETTE.neutral,
}
