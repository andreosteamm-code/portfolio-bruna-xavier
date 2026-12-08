import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  getPublicCategories,
  submitTestimonial,
} from '../services/portfolioService';

const FALLBACK_CONTEXTS = [
  'Ensaio Feminino',
  'Editorial',
  'Ensaio de Casal',
  'Eventos',
  'Produtos',
];

const MAX_NAME_LENGTH = 60;
const MAX_QUOTE_LENGTH = 400;

export default function SubmitTestimonial() {
  const prefersReducedMotion = useReducedMotion();

  const [contextOptions, setContextOptions] = useState([...FALLBACK_CONTEXTS, 'Outro']);
  const [authorName, setAuthorName] = useState('');
  const [context, setContext] = useState(FALLBACK_CONTEXTS[0]);
  const [quote, setQuote] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let mounted = true;

    getPublicCategories()
      .then((categories) => {
        if (!mounted || !Array.isArray(categories) || categories.length === 0) return;

        const names = categories
          .map((cat) => String(cat?.name || '').trim())
          .filter(Boolean);

        if (names.length === 0) return;

        const unique = Array.from(new Set(names));
        if (!unique.some((item) => item.toLowerCase() === 'outro')) {
          unique.push('Outro');
        }

        setContextOptions(unique);
        setContext(unique[0]);
      })
      .catch(() => {
        // Mantém fallback silenciosamente
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setErrorMessage('');

    // Proteção honeypot: bot preencheu campo oculto -> finge sucesso sem tocar no banco
    if (honeypot.trim().length > 0) {
      setSubmitting(true);
      setTimeout(() => {
        setSubmitting(false);
        setSubmitted(true);
      }, 400);
      return;
    }

    const cleanName = authorName.trim();
    const cleanContext = context.trim();
    const cleanQuote = quote.trim();

    if (!cleanName) {
      setErrorMessage('Por favor, informe seu nome.');
      return;
    }

    if (!cleanQuote) {
      setErrorMessage('Por favor, conte como foi a sua experiência.');
      return;
    }

    setSubmitting(true);

    try {
      await submitTestimonial({
        author_name: cleanName.slice(0, MAX_NAME_LENGTH),
        context: cleanContext || 'Outro',
        quote: cleanQuote.slice(0, MAX_QUOTE_LENGTH),
      });
      setSubmitted(true);
    } catch (err) {
      setErrorMessage(
        err?.message ||
          'Não foi possível enviar seu depoimento agora. Tente novamente em instantes.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="flex min-h-screen w-full flex-col bg-[#FAF9F7] text-[#181715]"
      style={{ fontFamily: "'Montserrat', sans-serif" }}
    >
      {/* Topo editorial mínimo */}
      <header className="w-full px-4 py-6 sm:px-8">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Link
            to="/"
            className="flex flex-col leading-none focus:outline-none"
          >
            <span
              className="text-[22px] font-normal tracking-[0.02em] text-[#181715] sm:text-[26px]"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              Bruna Xavier
            </span>
            <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.24em] text-[#4A4742]">
              FOTÓGRAFA
            </span>
          </Link>

          <Link
            to="/"
            className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#4A4742] transition-colors hover:text-[#181715]"
          >
            Portfólio
          </Link>
        </div>
      </header>

      {/* Conteúdo central */}
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 pb-16 pt-4 sm:px-6">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="border border-[#E8E6E1] bg-[#FFFFFF] p-6 sm:p-10"
        >
          {submitted ? (
            <div className="py-6 text-center">
              <div className="mx-auto mb-5 flex h-11 w-11 items-center justify-center rounded-full border border-[#E8E6E1] bg-[#FAF9F7] text-[#181715]">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.5 12.75l6 6 9-13.5"
                  />
                </svg>
              </div>

              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#5C5954]">
                Obrigada pelo carinho
              </p>

              <h1
                className="mt-2 text-[30px] font-normal leading-tight text-[#181715] sm:text-[34px]"
                style={{ fontFamily: "'Cormorant Garamond', serif" }}
              >
                Depoimento recebido
              </h1>

              <p className="mx-auto mt-4 max-w-md text-[13px] leading-relaxed text-[#4A4742]">
                Suas palavras foram enviadas para a Bruna. Assim que revisado, seu
                relato poderá aparecer no portfólio para ajudar outras pessoas a
                conhecerem a experiência do ensaio.
              </p>

              <div className="mt-8">
                <Link
                  to="/"
                  className="inline-block border border-[#181715]/40 px-6 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#181715] transition-colors duration-200 hover:border-[#181715] hover:bg-[#181715] hover:text-[#FAF9F7]"
                >
                  Voltar ao portfólio
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#5C5954]">
                  Sua experiência
                </p>
                <h1
                  className="mt-2 text-[30px] font-normal leading-tight text-[#181715] sm:text-[36px]"
                  style={{ fontFamily: "'Cormorant Garamond', serif" }}
                >
                  Conte como foi o seu ensaio
                </h1>
                <p className="mt-3 text-[13px] leading-relaxed text-[#4A4742]">
                  Seu relato sincero ajuda quem ainda está pensando em viver essa
                  experiência pela primeira vez.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                {/* Campo honeypot invisível anti-spam */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
                >
                  <label htmlFor="website_url">Website</label>
                  <input
                    id="website_url"
                    name="website_url"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Campo 1: Nome */}
                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <label
                      htmlFor="author_name"
                      className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#181715]"
                    >
                      Seu nome *
                    </label>
                    <span className="text-[10px] tabular-nums text-[#5C5954]">
                      {authorName.length}/{MAX_NAME_LENGTH}
                    </span>
                  </div>
                  <input
                    id="author_name"
                    type="text"
                    required
                    maxLength={MAX_NAME_LENGTH}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder='Ex: "Mariana C." ou "Camila & Rafael"'
                    className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-3.5 py-3 text-[13px] text-[#181715] placeholder:text-[#5C5954]/60 transition-colors focus:border-[#181715] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                {/* Campo 2: Tipo de ensaio */}
                <div>
                  <label
                    htmlFor="context"
                    className="mb-2 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#181715]"
                  >
                    Tipo de ensaio
                  </label>
                  <select
                    id="context"
                    value={context}
                    onChange={(e) => setContext(e.target.value)}
                    className="w-full cursor-pointer border border-[#E8E6E1] bg-[#FAF9F7] px-3.5 py-3 text-[13px] text-[#181715] transition-colors focus:border-[#181715] focus:bg-[#FFFFFF] focus:outline-none"
                  >
                    {contextOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Campo 3: Depoimento */}
                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <label
                      htmlFor="quote"
                      className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#181715]"
                    >
                      Como foi a sua experiência? *
                    </label>
                    <span
                      className={`text-[10px] tabular-nums ${
                        quote.length >= MAX_QUOTE_LENGTH - 30
                          ? 'text-[#181715]'
                          : 'text-[#5C5954]'
                      }`}
                    >
                      {quote.length}/{MAX_QUOTE_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="quote"
                    required
                    rows={5}
                    maxLength={MAX_QUOTE_LENGTH}
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="Como você se sentiu durante o ensaio e ao ver o resultado final?"
                    className="w-full resize-none border border-[#E8E6E1] bg-[#FAF9F7] px-3.5 py-3 text-[13px] leading-relaxed text-[#181715] placeholder:text-[#5C5954]/60 transition-colors focus:border-[#181715] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                {errorMessage && (
                  <p
                    role="alert"
                    className="border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-[12px] text-red-800"
                  >
                    {errorMessage}
                  </p>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full cursor-pointer border border-[#181715] bg-[#181715] px-6 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#FAF9F7] transition-colors duration-200 hover:bg-[#4A4742] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {submitting ? 'Enviando...' : 'Enviar depoimento'}
                  </button>
                </div>
              </form>
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
}