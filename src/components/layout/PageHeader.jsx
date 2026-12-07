function ContextLine({ text }) {
  const splitAt = text.indexOf('. ')
  if (splitAt === -1) {
    return <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#061822]">{text}</p>
  }

  const lead = text.slice(0, splitAt + 1)
  const rest = text.slice(splitAt + 2)
  const leadIsShort = lead.length <= 64

  return (
    <p className="mt-3 max-w-3xl text-sm leading-relaxed">
      <span
        className={
          leadIsShort
            ? 'font-semibold uppercase tracking-[0.12em] text-[#1f9eb3]'
            : 'font-semibold text-[#1f9eb3]'
        }
      >
        {lead}
      </span>
      <span className="mx-2 text-[#061822]/25" aria-hidden="true">
        |
      </span>
      <span className="text-[#061822]">{rest}</span>
    </p>
  )
}

export default function PageHeader({ eyebrow, title, emphasis, suffix, description, actions }) {
  return (
    <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[11px] font-light uppercase tracking-[0.18em] text-[#10303f]">{eyebrow}</p>
        ) : null}
        <h1 className="mt-1.5 text-2xl font-light uppercase tracking-[0.05em] text-[#061822] sm:text-3xl">
          {title} {emphasis ? <span className="font-semibold text-[#1f9eb3]">{emphasis}</span> : null}{' '}
          {suffix}
        </h1>
        {description ? <ContextLine text={description} /> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}
