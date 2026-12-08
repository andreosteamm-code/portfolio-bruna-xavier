import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

function buildWhatsAppUrl(whatsappNumber) {
  const digits = String(whatsappNumber || '').replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('55') ? digits : `55${digits}`;
  const message = encodeURIComponent(
    'Oi Bruna! Conheci seu trabalho pelo portfólio e gostaria de conversar sobre um ensaio.'
  );
  return `https://wa.me/${normalized}?text=${message}`;
}

export default function AboutAndTestimonials({ settings, testimonials = [] }) {
  const prefersReducedMotion = useReducedMotion();
  const whatsappUrl = buildWhatsAppUrl(settings?.whatsapp_number);
  const aboutPhoto = settings?.about_photo_url;
  const bioText =
    settings?.bio?.trim() ||
    'Fotógrafa em Florianópolis especializada em retratos com luz natural, ensaios femininos e fotografia editorial. Meu trabalho busca registrar expressões genuínas com direção leve, respeito ao seu tempo e estética atemporal.';

  const approvedTestimonials = Array.isArray(testimonials)
    ? testimonials.filter((item) => item?.quote && item?.author_name)
    : [];

  const gridColsClass =
    approvedTestimonials.length === 1
      ? 'max-w-xl mx-auto grid-cols-1'
      : approvedTestimonials.length === 2
        ? 'max-w-4xl mx-auto grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section
      id="sobre"
      className="w-full border-t border-[#E8E6E1] bg-[#FAF9F7] px-4 py-20 sm:px-8 sm:py-28"
      style={{ fontFamily: "'Montserrat', sans-serif" }}
    >
      <div className="mx-auto max-w-5xl">
        {/* Bloco Sobre */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-14"
        >
          {aboutPhoto && (
            <div className="md:col-span-5">
              <div className="overflow-hidden bg-[#EFECE7]">
                <img
                  src={aboutPhoto}
                  alt="Bruna Xavier — Fotógrafa"
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="aspect-[4/5] w-full object-cover"
                />
              </div>
            </div>
          )}

          <div className={aboutPhoto ? 'md:col-span-7' : 'mx-auto max-w-2xl text-center md:col-span-12'}>
            <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#5C5954]">
              Sobre
            </p>
            <h2
              className="mt-2 text-[34px] font-normal leading-tight text-[#181715] sm:text-[42px]"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              Bruna Xavier
            </h2>

            <div className="mt-6 space-y-4 text-[14px] font-normal leading-[1.8] text-[#4A4742]">
              {bioText.split(/\n+/).map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {whatsappUrl && (
              <div className="mt-8">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block border border-[#181715] bg-[#181715] px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#FAF9F7] transition-colors duration-200 hover:bg-transparent hover:text-[#181715]"
                >
                  Conversar sobre meu ensaio
                </a>
              </div>
            )}
          </div>
        </motion.div>

        {/* Subseção de Depoimentos Reais — exibida apenas quando houver >= 1 aprovado */}
        {approvedTestimonials.length > 0 && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="mt-24 border-t border-[#E8E6E1] pt-16 sm:mt-28 sm:pt-20"
          >
            <div className="mb-12 text-center">
              <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#5C5954]">
                Depoimentos
              </p>
              <h3
                className="mt-2 text-[30px] font-normal leading-tight text-[#181715] sm:text-[36px]"
                style={{ fontFamily: "'Cormorant Garamond', serif" }}
              >
                Quem já viveu a experiência
              </h3>
            </div>

            <div className={`grid gap-6 sm:gap-8 ${gridColsClass}`}>
              {approvedTestimonials.map((item) => (
                <blockquote
                  key={item.id}
                  className="flex flex-col justify-between border border-[#E8E6E1] bg-[#FFFFFF] p-7 sm:p-8"
                >
                  <p
                    className="text-[20px] font-normal italic leading-relaxed text-[#181715]"
                    style={{ fontFamily: "'Cormorant Garamond', serif" }}
                  >
                    “{item.quote}”
                  </p>

                  <footer className="mt-6 border-t border-[#E8E6E1] pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#181715]">
                      {item.author_name}
                    </p>
                    {item.context && (
                      <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#5C5954]">
                        {item.context}
                      </p>
                    )}
                  </footer>
                </blockquote>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}