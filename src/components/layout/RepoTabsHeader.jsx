import { useRef } from 'react'
import Icon from '../ui/Icon'

export default function RepoTabsHeader({ tabs, activeId, onChange, label = 'Secciones' }) {
  const tabRefs = useRef({})

  const handleKeyDown = (event, index) => {
    let nextIndex = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = tabs.length - 1
    if (nextIndex === null) return

    let checked = 0
    while (tabs[nextIndex]?.disabled && checked < tabs.length) {
      if (event.key === 'ArrowRight') nextIndex = (nextIndex + 1) % tabs.length
      else if (event.key === 'ArrowLeft') nextIndex = (nextIndex - 1 + tabs.length) % tabs.length
      else nextIndex = null
      checked += 1
    }
    if (nextIndex === null || tabs[nextIndex]?.disabled) return

    event.preventDefault()
    const nextTab = tabs[nextIndex]
    onChange(nextTab.id)
    tabRefs.current[nextTab.id]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-[#F4F5F7] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab, index) => {
        const selected = activeId === tab.id
        return (
          <button
            key={tab.id}
            ref={(node) => {
              tabRefs.current[tab.id] = node
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            disabled={tab.disabled}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`btn-tactile flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${
              selected
                ? 'bg-black text-white shadow-sm'
                : 'text-[#52525B] hover:text-[#0A0A0A]'
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {tab.icon ? <Icon name={tab.icon} className={`h-3.5 w-3.5 ${selected ? 'text-[#6082FF]' : ''}`} /> : null}
            {tab.label}
            {typeof tab.count === 'number' ? (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  selected ? 'bg-[#2952FF] text-white' : 'bg-white text-[#52525B]'
                }`}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
