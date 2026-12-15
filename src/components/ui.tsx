import type { ReactNode } from 'react'
import { AqiIcon } from './AqiIcon'
import { Icon, type IconName } from './Icon'
import { useT } from '../hooks/useT'
import { categoryFor, displayAqi, type AqiCategoryId, categoryById } from '../lib/aqi'

/* small shared building blocks used across the screens */

export function Card({
  children,
  className = '',
  as: Tag = 'section',
  labelledBy,
}: {
  children: ReactNode
  className?: string
  as?: 'section' | 'div' | 'article'
  labelledBy?: string
}) {
  return (
    <Tag className={`card fade-in p-4 sm:p-5 ${className}`} aria-labelledby={labelledBy}>
      {children}
    </Tag>
  )
}

export function CardTitle({
  id,
  icon,
  children,
  action,
}: {
  id?: string
  icon?: IconName
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2
        id={id}
        className="flex items-center gap-2 text-[0.95rem] font-semibold tracking-tight text-ink"
      >
        {icon ? <Icon name={icon} size={18} className="text-muted" /> : null}
        {children}
      </h2>
      {action}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

/* the aqi level as a coloured pill with an icon and words, never colour alone */
export function AqiBadge({
  aqi,
  categoryId,
  size = 'md',
  showValue = false,
}: {
  aqi?: number | null
  categoryId?: AqiCategoryId
  size?: 'sm' | 'md' | 'lg'
  showValue?: boolean
}) {
  const t = useT()
  const category = categoryId ? categoryById(categoryId) : aqi != null ? categoryFor(aqi) : null
  if (!category) {
    return (
      <span className="inline-flex items-center rounded-full border border-line px-2.5 py-1 text-xs font-medium text-muted">
        {t.common.noData}
      </span>
    )
  }
  const sizes = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-sm px-3 py-1 gap-1.5',
    lg: 'text-base px-3.5 py-1.5 gap-2',
  }
  const iconSize = size === 'lg' ? 20 : size === 'md' ? 17 : 14
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full text-start leading-tight font-semibold ${sizes[size]}`}
      style={{ backgroundColor: category.color, color: category.onColor }}
    >
      <AqiIcon category={category.id} size={iconSize} />
      <span className="min-w-0">
        {showValue && aqi != null ? (
          <>
            <span dir="ltr">{displayAqi(aqi)}</span> ·{' '}
          </>
        ) : null}
        {t.aqi.categories[category.id].label}
      </span>
    </span>
  )
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  icon,
  className = '',
  type = 'button',
  disabled,
  ariaLabel,
}: {
  children?: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'outline'
  icon?: IconName
  className?: string
  type?: 'button' | 'submit'
  disabled?: boolean
  ariaLabel?: string
}) {
  const variants = {
    primary: 'bg-accent text-accent-ink hover:opacity-90',
    ghost: 'text-ink hover:bg-accent-soft',
    outline: 'border border-line text-ink hover:bg-accent-soft',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-200 disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {icon ? <Icon name={icon} size={18} /> : null}
      {children}
    </button>
  )
}

export function IconButton({
  icon,
  label,
  onClick,
  pressed,
  className = '',
  spin,
}: {
  icon: IconName
  label: string
  onClick: () => void
  pressed?: boolean
  className?: string
  spin?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-accent-soft ${className}`}
    >
      <Icon
        name={icon}
        size={20}
        className={spin ? 'animate-spin [animation-duration:1.2s]' : undefined}
      />
    </button>
  )
}

/* a row of buttons where exactly one is chosen, read as a radio group */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string; lang?: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-wrap gap-1 rounded-full border border-line p-1"
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            lang={option.lang}
            onClick={() => onChange(option.value)}
            className={`min-h-11 flex-1 rounded-full px-3 text-sm font-medium transition-colors duration-200 ${
              active ? 'bg-accent text-accent-ink' : 'text-ink hover:bg-accent-soft'
            }`}
          >
            {/* bdi: a label such as °C keeps its own direction inside the urdu layout */}
            <bdi>{option.label}</bdi>
          </button>
        )
      })}
    </div>
  )
}

export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  description?: string
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-xs text-muted">{description}</span>
        ) : null}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="h-7 w-12 rounded-full border border-line bg-[var(--line)] transition-colors duration-200 peer-checked:bg-accent peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-accent" />
        <span className="pointer-events-none absolute start-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5" />
      </span>
    </label>
  )
}

export function InlineNote({ icon = 'info', children }: { icon?: IconName; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
      <Icon name={icon} size={15} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

export function SourceTag({ kind }: { kind: 'model' | 'sensor' }) {
  const t = useT()
  return (
    <span className="inline-flex items-start gap-1 rounded-lg bg-accent-soft px-2 py-0.5 text-[0.72rem] leading-snug font-medium text-ink">
      <Icon name={kind === 'model' ? 'layers' : 'sensor'} size={13} className="mt-px shrink-0" />
      {t.sources[kind]}
    </span>
  )
}
