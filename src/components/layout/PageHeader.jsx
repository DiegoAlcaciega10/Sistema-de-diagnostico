function ContextLine({ text }) {
 const splitAt = text.indexOf('. ')
 if (splitAt === -1) {
  return <p className="mt-4 max-w-3xl text-[15px] leading-7 text-[#4A5562]">{text}</p>
 }

 const lead = text.slice(0, splitAt + 1)
 const rest = text.slice(splitAt + 2)
 const leadIsShort = lead.length <= 64

 return (
  <p className="mt-4 max-w-3xl text-[15px] leading-7">
   <span className={leadIsShort ? 'font-semibold text-[#122338]' : 'font-semibold text-[#122338]'}>
    {lead}
   </span>
   <span className="mx-2 text-[rgba(18,35,56,0.25)]" aria-hidden="true">/</span>
   <span className="text-[#4A5562]">{rest}</span>
  </p>
 )
}

export default function PageHeader({ eyebrow, title, emphasis, suffix, description, actions, leading = null }) {
 return (
  <header className="flex flex-col gap-5 border-b border-[rgba(18,35,56,0.08)] pb-6 lg:flex-row lg:items-end lg:justify-between">
   <div className="flex min-w-0 items-start gap-5">
    {leading ? <div className="hidden shrink-0 sm:block">{leading}</div> : null}
    <div className="min-w-0">
     {eyebrow ? (
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4A5562]">
       <span className="mr-2 inline-block h-[6px] w-[6px] bg-[#D87A4A] align-middle" aria-hidden="true" />
       {eyebrow}
      </p>
     ) : null}
     <h1 className="mt-3 font-[Archivo] text-[clamp(1.75rem,3.5vw,2.75rem)] font-extrabold uppercase leading-[0.96] tracking-[-0.03em] text-[#122338]">
      {title} {emphasis ? <span className="text-[#3B6682]">{emphasis}</span> : null}{' '}
      {suffix}
     </h1>
     {description ? <ContextLine text={description} /> : null}
    </div>
   </div>
   {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
  </header>
 )
}
