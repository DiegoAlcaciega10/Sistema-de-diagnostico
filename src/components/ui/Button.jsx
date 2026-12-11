import Icon from './Icon'

const variants = {
  primary:
    'bg-[#2952FF] text-white border border-[#2952FF] shadow-[0_2px_10px_rgba(41,82,255,0.25)] hover:bg-[#1D40D8] disabled:bg-[#2952FF]/40 disabled:border-transparent',
  secondary:
    'bg-[#F4F5F7] text-[#122338] border border-transparent hover:bg-[#E8EAEE]',
  ghost:
    'bg-transparent text-[#122338] border border-transparent hover:bg-[#F4F5F7]',
  danger:
    'bg-[#BB1B38] text-white border border-[#BB1B38] hover:bg-[#9A1530]',
  outline:
    'bg-white text-[#122338] border border-[rgba(10,10,10,0.16)] hover:border-[#2952FF] hover:text-[#2952FF]',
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
  const sizes = size === 'sm' ? 'px-3.5 py-1.5 text-xs' : 'px-5 py-2.5 text-[13px]'
  const iconNode = icon ? <Icon name={icon} className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} /> : null

  return (
    <button
      type={type}
      className={`btn-tactile inline-flex items-center justify-center gap-2 rounded-full font-semibold disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${sizes} ${className}`}
      {...props}
    >
      {iconPosition === 'left' && iconNode}
      {children}
      {iconPosition === 'right' && iconNode}
    </button>
  )
}
