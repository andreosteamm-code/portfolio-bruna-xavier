import { useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatEditorialCaption, buildWhatsAppUrl } from '../utils/formatters'

const PROTECTION_STYLE = {
  touchAction: 'none',
  WebkitTouchCallout: 'none',
  WebkitUserSelect: 'none',
}

export default function PhotoLightbox({
  photos = [],
  currentIndex,
  settings,
  onClose,
  onChangeIndex,
}) {
  const pointerStartXRef = useRef(0)
  const pointerDownRef = useRef(false)

  const isOpen =
    typeof currentIndex === 'number' &&
    currentIndex >= 0 &&
    currentIndex < photos.length

  const currentPhoto = isOpen ? photos[currentIndex] : null
  const imageSrc = currentPhoto?.url || currentPhoto?.thumb_url || ''

  const goRelative = useCallback(
    (step) => {
      if (!isOpen || photos.length <= 1) return
      const nextIndex = (currentIndex + step + photos.length) % photos.length
      onChangeIndex?.(nextIndex)
    },
    [isOpen, currentIndex, photos.length, onChangeIndex]
  )

  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
      if (e.key === 'ArrowRight') goRelative(1)
      if (e.key === 'ArrowLeft') goRelative(-1)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, goRelative])

  const handlePointerDown = (e) => {
    pointerDownRef.current = true
    pointerStartXRef.current = e.clientX
  }

  const handlePointerUp = (e) => {
    if (!pointerDownRef.current) return
    pointerDownRef.current = false

    const deltaX = e.clientX - pointerStartXRef.current
    if (Math.abs(deltaX) > 40) {
      goRelative(deltaX < 0 ? 1 : -1)
    }
  }

  const totalLabel = String(photos.length).padStart(2, '0')
  const currentLabel = String((currentIndex ?? 0) + 1).padStart(2, '0')
  const categoryName =
    currentPhoto?.category?.name || currentPhoto?.categoryLabel || 'Ensaios'
  const cleanCaption = formatEditorialCaption(currentPhoto?.title)

  const contextualWhatsAppUrl = buildWhatsAppUrl(
    settings?.whatsapp_number,
    `Oi Bruna! Vi uma foto de ${categoryName} no seu portfólio e gostaria de saber mais sobre um ensaio.`
  )

  return (
    <AnimatePresence>
      {isOpen && currentPhoto && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={cleanCaption || `${categoryName} ${currentLabel}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          draggable={false}
          style={PROTECTION_STYLE}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            pointerDownRef.current = false
          }}
          className="fixed inset-0 z-50 bg-[#181715]/96 text-[#FAF9F7] select-none flex flex-col justify-between pt-[calc(env(safe-area-inset-top)+14px)] pb-[calc(env(safe-area-inset-bottom)+18px)] px-4 sm:px-8 md:px-12"
        >
          {/* Topo: Contador + Categoria + Botão Fechar */}
          <div className="relative z-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 font-sans text-[10px] tracking-[0.22em] uppercase text-[#FAF9F7]/75 tabular-nums">
              <span>
                {currentLabel} / {totalLabel}
              </span>
              <span className="h-[1px] w-4 bg-[#FAF9F7]/30" />
              <span>{categoryName}</span>
            </div>

            <button
              type="button"
              aria-label="Fechar foto"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onClose}
              className="cursor-pointer inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 border border-[#FAF9F7]/25 text-[10px] tracking-[0.22em] uppercase text-[#FAF9F7] hover:bg-[#FAF9F7] hover:text-[#181715] transition-colors"
            >
              <span>Fechar</span>
              <span className="text-base leading-none">×</span>
            </button>
          </div>

          {/* Palco Central com layoutId compartilhado com a grade + Imagem HD 1600px */}
          <div
            onClick={onClose}
            className="relative flex-1 my-3 sm:my-5 flex items-center justify-center min-h-0"
          >
            <motion.div
              key={currentPhoto.id}
              layoutId={`photo-frame-${currentPhoto.id}`}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-full max-w-full flex items-center justify-center overflow-hidden bg-[#242220] shadow-[0_24px_70px_rgba(0,0,0,0.5)]"
            >
              {imageSrc && (
                <img
                  src={imageSrc}
                  alt={cleanCaption || `${categoryName} — Bruna Xavier`}
                  draggable={false}
                  decoding="async"
                  style={PROTECTION_STYLE}
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="max-h-[68vh] sm:max-h-[72vh] max-w-[92vw] md:max-w-[78vw] w-auto h-auto object-contain pointer-events-none select-none"
                />
              )}

              {/* Camada transparente protetora contra "Salvar imagem como..." e toque longo */}
              <div
                aria-hidden="true"
                draggable={false}
                style={PROTECTION_STYLE}
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                className="absolute inset-0 z-10"
              />
            </motion.div>

            {/* Setas laterais */}
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Foto anterior"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    goRelative(-1)
                  }}
                  className="cursor-pointer absolute left-0 sm:left-2 z-20 w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center border border-[#FAF9F7]/20 bg-[#181715]/70 text-[#FAF9F7] hover:bg-[#FAF9F7] hover:text-[#181715] transition-colors"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.25"
                  >
                    <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                <button
                  type="button"
                  aria-label="Próxima foto"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    goRelative(1)
                  }}
                  className="cursor-pointer absolute right-0 sm:right-2 z-20 w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center border border-[#FAF9F7]/20 bg-[#181715]/70 text-[#FAF9F7] hover:bg-[#FAF9F7] hover:text-[#181715] transition-colors"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.25"
                  >
                    <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </>
            )}
          </div>

          {/* Base do Lightbox: Legenda autoral + CTA contextual */}
          <div className="relative z-20 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-3 pt-2 border-t border-[#FAF9F7]/12">
            <div className="text-center sm:text-left min-w-0">
              {cleanCaption ? (
                <p className="font-serif italic font-light text-lg sm:text-xl text-[#FAF9F7] truncate">
                  {cleanCaption}
                </p>
              ) : (
                <p className="font-sans font-light text-[10px] tracking-[0.2em] uppercase text-[#FAF9F7]/65">
                  {categoryName} · Bruna Xavier
                </p>
              )}
            </div>

            <a
              href={contextualWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onPointerDown={(e) => e.stopPropagation()}
              className="shrink-0 inline-flex items-center justify-center gap-2 border border-[#FAF9F7]/70 bg-[#FAF9F7] text-[#181715] px-5 py-2.5 font-sans font-medium text-[10px] tracking-[0.18em] uppercase hover:bg-transparent hover:text-[#FAF9F7] transition-colors duration-250"
            >
              <span>Quero um ensaio assim</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}