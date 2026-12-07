import Icon from './Icon'

const variants = {
  primary:
    'bg-[#1f9eb3] text-white border border-[#1f9eb3] hover:bg-[#178294] hover:border-[#178294] disabled:bg-[#1f9eb3]/40 disabled:border-[#1f9eb3]/40',
  secondary: 'bg-white text-[#10303f] border border-slate-200 hover:border-[#1f9eb3]/60 hover:text-[#1f9eb3]',
  ghost: 'bg-transparent text-[#10303f] border border-transparent hover:bg-cyan-50 hover:text-[#1f9eb3]',
  danger: 'bg-rose-600 text-white border border-rose-600 hover:bg-rose-700 hover:border-rose-700',
  outline: 'bg-white text-[#1f9eb3] border border-[#1f9eb3]/40 hover:bg-cyan-50 hover:border-[#1f9eb3]',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  className = '',
  children,
  type = 'button',
  ...props
}) {
  const sizes = size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
  const iconNode = icon ? <Icon name={icon} className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} /> : null

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes} ${className}`}
      {...props}
    >
      {iconPosition === 'left' && iconNode}
      {children}
      {iconPosition === 'right' && iconNode}
    </button>
  )
}
