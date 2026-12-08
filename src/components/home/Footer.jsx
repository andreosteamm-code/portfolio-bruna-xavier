import { Link } from 'react-router-dom'
import { buildWhatsAppUrl, normalizeSocialUrl } from '../../utils/formatters'

export default function Footer({ settings }) {
  const photographerName = settings?.photographer_name || 'Bruna Xavier'
  const instagramHref =
    normalizeSocialUrl(settings?.instagram_url, 'https://instagram.com/') ||
    'https://instagram.com/brunaxavierfotografa'
  const tiktokHref =
    normalizeSocialUrl(settings?.tiktok_url, 'https://www.tiktok.com/@brunaxavierfotografa?_r=1&_t=ZS-9C43X0ih4ic') ||
    'https://www.tiktok.com/@brunaxavierfotografa?_r=1&_t=ZS-9C43X0ih4ic'
  const whatsappHref = buildWhatsAppUrl(
    settings?.whatsapp_number,
    `Oi ${photographerName.split(' ')[0]}! Vim pelo seu portfólio e gostaria de conversar sobre um ensaio.`
  )

  const socialLinks = [
    {
      name: 'Instagram',
      href: instagramHref,
      icon: (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="0.7" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
    {
      name: 'TikTok',
      href: tiktokHref,
      icon: (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      ),
    },
    {
      name: 'WhatsApp',
      href: whatsappHref,
      icon: (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
          <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
        </svg>
      ),
    },
  ]

  return (
    <footer className="bg-[#FAF9F7] text-[#181715] border-t border-[#E8E6E1] pb-[calc(env(safe-area-inset-bottom)+5rem)] md:pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 md:px-12 py-9 flex flex-col sm:flex-row items-center justify-between gap-6">
        <nav
          aria-label="Redes sociais"
          className="flex items-center gap-7 sm:gap-8"
        >
          {socialLinks.map((social) => (
            <a
              key={social.name}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={social.name}
              className="inline-flex items-center gap-2 text-[#5C5954] hover:text-[#181715] transition-colors duration-200"
            >
              {social.icon}
              <span className="font-sans font-normal text-[10px] tracking-[0.2em] uppercase">
                {social.name}
              </span>
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <p className="font-sans font-normal text-[10px] tracking-[0.18em] uppercase text-[#5C5954]">
            © {photographerName} Fotografia
          </p>

          <Link
            to="/admin"
            aria-label="Acesso administrativo"
            title="Acesso administrativo"
            className="inline-flex items-center justify-center p-1 text-[#181715] opacity-25 hover:opacity-80 transition-opacity duration-200"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </Link>
        </div>
      </div>
    </footer>
  )
}