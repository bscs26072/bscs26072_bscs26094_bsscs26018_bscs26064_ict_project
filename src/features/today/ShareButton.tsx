import { useState } from 'react'
import { Button } from '../../components/ui'
import { useToast } from '../../hooks/toast'
import { useT } from '../../hooks/useT'
import { shareText } from '../../lib/share'

/* shares a short text summary, or copies it when the device has no share sheet */
export function ShareButton({ buildText }: { buildText: () => string }) {
  const t = useT()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const onShare = async () => {
    setBusy(true)
    const result = await shareText(t.share.title, buildText())
    setBusy(false)
    if (result === 'copied') toast(t.today.copied)
    if (result === 'failed') toast(t.today.shareFailed)
  }

  return (
    <Button variant="outline" icon="share" onClick={onShare} disabled={busy} className="w-full">
      {t.today.share}
    </Button>
  )
}
