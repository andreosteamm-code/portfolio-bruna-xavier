import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

function buildWhatsAppUrl(whatsappNumber) {
  const digits = String(whatsappNumber || '').replace(/\D/g, '');
  if (!digits) return '#sobre';
  const normalized = digits.startsWith('55') ? digits : `55${digits}`;
  const message = encodeURIComponent(
    'Oi Bruna! Vi seu portfólio e gostaria de saber mais sobre um ensaio.'
  );
  return `https://wa.me/${normalized}?text=${message}`;
}

export default function Header({ settings, siteSettings }) {
  const prefersReducedMotion = useReducedMotion();
  const activeSettings = settings || siteSettings;
  const whatsappHref = buildWhatsAppUrl(activeSettings?.whatsapp_number);
  const hasWhatsApp = Boolean(activeSettings?.whatsapp_number);

  const handleScrollTo = (e, targetId) => {
    e.preventDefault();
    const element = document.getElementById(targetId);
    if (!element) return;
    element.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <motion.header
      initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="sticky top-0 z-40 h-16 w-full bg-[#FAF9F7]/85 backdrop-blur-sm"
    >
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-2 px-4 sm:px-8">
        <a
          href="#portfolio"
          onClick={(e) => handleScrollTo(e, 'portfolio')}
          className="group flex shrink-0 flex-col leading-none focus:outline-none"
        >
          <span
            className="whitespace-nowrap text-[18px] font-normal tracking-[0.02em] text-[#181715] sm:text-[26px] md:text-[30px]"
            style={{ fontFamily: "'Cormorant Garamond', serif" }}
          >
            Bruna Xavier
          </span>
          <span
            className="mt-1 whitespace-nowrap text-[8px] font-medium uppercase tracking-[0.22em] text-[#4A4742] sm:text-[10.5px] sm:tracking-[0.28em]"
            style={{ fontFamily: "'Montserrat', sans-serif" }}
          >
            FOTÓGRAFA
          </span>
        </a>

        <nav
          aria-label="Navegação principal"
          className="flex shrink-0 items-center gap-2.5 sm:gap-7 md:gap-9"
          style={{ fontFamily: "'Montserrat', sans-serif" }}
        >
          <a
            href="#portfolio"
            onClick={(e) => handleScrollTo(e, 'portfolio')}
            className="whitespace-nowrap text-[9.5px] font-medium uppercase tracking-[0.1em] text-[#4A4742] transition-colors duration-200 hover:text-[#181715] sm:text-[12px] sm:tracking-[0.18em]"
          >
            Portfólio
          </a>

          <a
            href="#sobre"
            onClick={(e) => handleScrollTo(e, 'sobre')}
            className="whitespace-nowrap text-[9.5px] font-medium uppercase tracking-[0.1em] text-[#4A4742] transition-colors duration-200 hover:text-[#181715] sm:text-[12px] sm:tracking-[0.18em]"
          >
            Sobre
          </a>

          <a
            href={whatsappHref}
            target={hasWhatsApp ? '_blank' : undefined}
            rel={hasWhatsApp ? 'noopener noreferrer' : undefined}
            onClick={!hasWhatsApp ? (e) => handleScrollTo(e, 'sobre') : undefined}
            className="whitespace-nowrap border border-[#181715]/40 bg-transparent px-2.5 py-1.5 text-[9.5px] font-medium uppercase tracking-[0.1em] text-[#181715] transition-colors duration-200 hover:border-[#181715] hover:bg-[#181715] hover:text-[#FAF9F7] sm:px-4 sm:py-2 sm:text-[12px] sm:tracking-[0.14em]"
          >
            <span className="hidden sm:inline">Agendar ensaio</span>
            <span className="sm:hidden">Agendar</span>
          </a>
        </nav>
      </div>
    </motion.header>
  );
}