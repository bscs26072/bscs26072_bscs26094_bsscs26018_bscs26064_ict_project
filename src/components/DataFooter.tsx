import { useT } from '../hooks/useT'
import { RichText } from './RichText'

/* source credits under the main screens, with a way into the about screen */
export function DataFooter({ onAbout }: { onAbout: () => void }) {
  const t = useT()
  const link = (href: string, text: string) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="whitespace-nowrap underline underline-offset-2"
    >
      {text}
    </a>
  )
  return (
    <footer className="mt-6 space-y-1 px-1 text-xs leading-relaxed text-muted">
      <p>
        <RichText
          text={t.footer.credits}
          parts={{
            openMeteo: link('https://open-meteo.com/', 'Open-Meteo'),
            openMeteoName: <span className="whitespace-nowrap">Open-Meteo</span>,
            openAq: link('https://openaq.org/', 'OpenAQ'),
          }}
        />
      </p>
      <p>
        {t.footer.times}{' '}
        <button
          type="button"
          onClick={onAbout}
          className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2"
        >
          {t.footer.about}
        </button>
      </p>
    </footer>
  )
}
