import { buildWhatsAppUrl } from '../../utils/formatters'

export default function FloatingWhatsApp({ settings, hidden = false }) {
  if (hidden) return null

  const photographerName = settings?.photographer_name || 'Bruna Xavier'
  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsapp_number,
    `Oi ${photographerName.split(' ')[0]}! Vi o seu portfólio e gostaria de solicitar um orçamento para ensaio.`
  )

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Solicitar orçamento pelo WhatsApp"
      className="md:hidden fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+16px)] z-40 inline-flex items-center gap-2 rounded-full bg-[#181715] text-[#FAF9F7] px-4 py-3 shadow-[0_10px_28px_rgba(24,23,21,0.28)] active:scale-95 transition-transform"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
        <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
      </svg>
      <span className="font-sans font-medium text-[10px] tracking-[0.18em] uppercase">
        Orçamento
      </span>
    </a>
  )
}