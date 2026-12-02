import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { notify } from '../../lib/notify'
import { cx } from './cx'

/** Copies `value` to the clipboard; shows a check for a moment on success. */
export default function CopyButton({ value, label = 'Copy', showLabel = false, className }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      notify.error('Copy is blocked by the browser. Select the text and copy it manually.')
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className={cx(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md text-subtle transition-colors hover:bg-surface-2 hover:text-fg',
        showLabel ? 'h-8 px-2.5 text-[13px] font-semibold' : 'h-7 w-7',
        className,
      )}
      aria-label={copied ? 'Copied' : label}
      title={copied ? 'Copied' : label}
    >
      {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
      {showLabel && (copied ? 'Copied' : label)}
    </button>
  )
}
