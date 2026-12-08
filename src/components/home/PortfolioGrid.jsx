import React, { useEffect, useMemo, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';

const MAX_TILT_DEG = 3.5;
const TILT_SPRING = { stiffness: 260, damping: 24, mass: 0.5 };

function formatEditorialCaption(title) {
  if (!title || typeof title !== 'string') return '';
  const cleaned = title.trim();
  if (!cleaned) return '';

  const rawCameraPattern =
    /^(img|dsc|pxl|dji|photo|whatsapp|screenshot|mvimg|vid|cr2|cr3|nef|arw|raw|untitled|sem[\s_-]?t[ií]tulo)[\s_-]*[\d\w-]*(\.[a-z0-9]{2,5})?$/i;
  const extensionOnlyPattern = /\.(jpe?g|png|webp|heic|avif|gif)$/i;
  const numericOnlyPattern = /^[\d\s_-]+$/;

  if (
    rawCameraPattern.test(cleaned) ||
    extensionOnlyPattern.test(cleaned) ||
    numericOnlyPattern.test(cleaned)
  ) {
    return '';
  }

  return cleaned;
}

function useFinePointer() {
  const [isFinePointer, setIsFinePointer] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(pointer: fine)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mediaQuery = window.matchMedia('(pointer: fine)');
    const updatePointer = (event) => setIsFinePointer(event.matches);

    setIsFinePointer(mediaQuery.matches);

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', updatePointer);
      return () => mediaQuery.removeEventListener('change', updatePointer);
    }

    mediaQuery.addListener(updatePointer);
    return () => mediaQuery.removeListener(updatePointer);
  }, []);

  return isFinePointer;
}

function PortfolioCard({
  photo,
  index,
  categoryName,
  editorialTitle,
  isDimmed,
  isFinePointer,
  prefersReducedMotion,
  onHoverStart,
  onOpen,
  preventImageAction,
}) {
  const canTilt = isFinePointer && !prefersReducedMotion;
  const [isCardHovered, setIsCardHovered] = useState(false);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, TILT_SPRING);
  const rotateY = useSpring(rawRotateY, TILT_SPRING);

  const rawGlareX = useMotionValue(50);
  const rawGlareY = useMotionValue(50);
  const glareX = useSpring(rawGlareX, TILT_SPRING);
  const glareY = useSpring(rawGlareY, TILT_SPRING);

  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.10) 0%, rgba(255, 255, 255, 0) 65%)`;

  useEffect(() => {
    if (!canTilt) {
      rawRotateX.set(0);
      rawRotateY.set(0);
      rawGlareX.set(50);
      rawGlareY.set(50);
      setIsCardHovered(false);
    }
  }, [canTilt, rawRotateX, rawRotateY, rawGlareX, rawGlareY]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const normX = Math.max(
      -0.5,
      Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5)
    );
    const normY = Math.max(
      -0.5,
      Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5)
    );

    rawRotateY.set(normX * 2 * MAX_TILT_DEG);
    rawRotateX.set(-normY * 2 * MAX_TILT_DEG);
    rawGlareX.set((normX + 0.5) * 100);
    rawGlareY.set((normY + 0.5) * 100);
  };

  const handleMouseEnter = () => {
    setIsCardHovered(true);
    onHoverStart(photo.id);
  };

  const handleMouseLeave = () => {
    setIsCardHovered(false);
    if (canTilt) {
      rawRotateX.set(0);
      rawRotateY.set(0);
      rawGlareX.set(50);
      rawGlareY.set(50);
    }
  };

  const handleClick = () => {
    if (canTilt) {
      rawRotateX.set(0);
      rawRotateY.set(0);
    }
    onOpen(index);
  };

  return (
    <div
      onMouseEnter={isFinePointer ? handleMouseEnter : undefined}
      onMouseMove={canTilt ? handleMouseMove : undefined}
      onMouseLeave={isFinePointer ? handleMouseLeave : undefined}
      onClick={handleClick}
      onContextMenu={preventImageAction}
      onDragStart={preventImageAction}
      role="button"
      tabIndex={0}
      aria-label={
        editorialTitle
          ? `Abrir fotografia ${editorialTitle}`
          : `Abrir fotografia${categoryName ? ` de ${categoryName}` : ''}`
      }
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      style={canTilt ? { perspective: '900px' } : undefined}
      className={`group relative mb-0 block w-full cursor-pointer break-inside-avoid select-none [-webkit-touch-callout:none] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#181715] focus-visible:ring-inset transition-opacity duration-300 ${
        isFinePointer ? 'hover:z-20' : ''
      } ${isDimmed ? 'md:opacity-60' : 'opacity-100'}`}
    >
      <motion.div
        style={
          canTilt
            ? {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
            : undefined
        }
        className={`relative w-full overflow-hidden bg-[#EFECE7] transition-shadow duration-300 ${
          canTilt && isCardHovered ? 'will-change-transform' : ''
        } ${
          canTilt
            ? 'group-hover:shadow-[0_18px_40px_-16px_rgba(24,23,21,0.28)]'
            : ''
        }`}
      >
        <motion.div
          layoutId={prefersReducedMotion ? undefined : `photo-${photo.id}`}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full overflow-hidden"
        >
          <img
            src={photo.url || photo.thumb_url}
            alt={
              editorialTitle ||
              (categoryName
                ? `${categoryName} — Bruna Xavier Fotografia`
                : 'Bruna Xavier Fotografia')
            }
            loading="lazy"
            decoding="async"
            draggable={false}
            onContextMenu={preventImageAction}
            onDragStart={preventImageAction}
            className={`block h-auto w-full align-top transition-transform duration-500 ease-out ${
              prefersReducedMotion ? '' : 'md:group-hover:scale-[1.02]'
            }`}
          />

          {/* Reflexo sutil acompanhando o cursor (apenas desktop com ponteiro fino) */}
          {canTilt && (
            <motion.div
              aria-hidden="true"
              style={{ background: glareBackground }}
              className="pointer-events-none absolute inset-0 z-[15] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          )}

          {/* Camada transparente de proteção */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-10"
            onContextMenu={preventImageAction}
            onDragStart={preventImageAction}
          />

          {/* Legenda sutil apenas no hover (desktop) */}
          {(categoryName || editorialTitle) && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden flex-col justify-end bg-gradient-to-t from-[#181715]/75 via-[#181715]/25 to-transparent px-4 pb-3.5 pt-12 opacity-0 transition-opacity duration-300 md:flex md:group-hover:opacity-100">
              {categoryName && (
                <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#FAF9F7]/85">
                  {categoryName}
                </span>
              )}
              {editorialTitle && (
                <span
                  className="mt-0.5 text-[15px] font-normal leading-snug text-[#FFFFFF]"
                  style={{ fontFamily: "'Cormorant Garamond', serif" }}
                >
                  {editorialTitle}
                </span>
              )}
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function PortfolioGrid({
  photos = [],
  categories = [],
  loading = false,
  activeCategory: controlledCategory,
  onCategoryChange,
  onOpenLightbox,
}) {
  const prefersReducedMotion = useReducedMotion();
  const isFinePointer = useFinePointer();
  const [internalCategory, setInternalCategory] = useState('all');
  const [hoveredPhotoId, setHoveredPhotoId] = useState(null);

  const activeCategory =
    controlledCategory !== undefined ? controlledCategory : internalCategory;

  const handleSelectCategory = (slug) => {
    if (onCategoryChange) {
      onCategoryChange(slug);
    } else {
      setInternalCategory(slug);
    }
  };

  const categoryMap = useMemo(() => {
    const map = new Map();
    categories.forEach((cat) => {
      map.set(cat.id, cat.name);
      if (cat.slug) map.set(cat.slug, cat.name);
    });
    return map;
  }, [categories]);

  const featuredPhotos = useMemo(
    () => photos.filter((photo) => Boolean(photo.is_cover)),
    [photos]
  );

  const tabs = useMemo(() => {
    const baseTabs = [
      { id: 'all', label: 'Todos', count: photos.length },
      { id: 'featured', label: 'Destaques', count: featuredPhotos.length },
    ];

    const dynamicTabs = categories.map((cat) => {
      const count = photos.filter(
        (photo) =>
          photo.category_id === cat.id || photo.category_slug === cat.slug
      ).length;
      return {
        id: cat.id,
        label: cat.name,
        count,
      };
    });

    return [...baseTabs, ...dynamicTabs];
  }, [categories, photos, featuredPhotos]);

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'all') return photos;
    if (activeCategory === 'featured') {
      return featuredPhotos.length > 0 ? featuredPhotos : photos;
    }
    return photos.filter(
      (photo) =>
        photo.category_id === activeCategory ||
        photo.category_slug === activeCategory
    );
  }, [activeCategory, photos, featuredPhotos]);

  const handleOpenPhoto = (index) => {
    if (typeof onOpenLightbox === 'function') {
      onOpenLightbox(filteredPhotos, index);
    }
  };

  const preventImageAction = (e) => {
    e.preventDefault();
  };

  return (
    <section
      id="portfolio"
      className="w-full bg-[#FAF9F7] pb-16"
      style={{ fontFamily: "'Montserrat', sans-serif" }}
    >
      {/* Frase de posicionamento discreta */}
      <div className="mx-auto max-w-[1600px] px-4 pb-2 pt-1 text-center sm:px-8">
        <p className="text-[11px] font-normal tracking-[0.12em] text-[#4A4742] sm:text-[12px]">
          Retratos, ensaios e fotografia editorial em Florianópolis
        </p>
      </div>

      {/* Barra de categorias sticky */}
      <div className="sticky top-16 z-30 w-full border-b border-[#E8E6E1] bg-[#FAF9F7]/90 backdrop-blur-sm">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-8">
          <div
            role="tablist"
            aria-label="Categorias do portfólio"
            className="flex items-center gap-6 overflow-x-auto py-3.5 [scrollbar-width:none] sm:justify-center sm:gap-8 [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectCategory(tab.id)}
                  className={`group relative shrink-0 cursor-pointer pb-1 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors duration-200 focus:outline-none sm:text-[12px] ${
                    isActive
                      ? 'text-[#181715]'
                      : 'text-[#4A4742] hover:text-[#181715]'
                  }`}
                >
                  <span className="inline-flex items-baseline gap-1.5">
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] font-normal tabular-nums transition-opacity duration-200 ${
                        isActive
                          ? 'opacity-100'
                          : 'opacity-0 md:group-hover:opacity-100'
                      }`}
                    >
                      {String(tab.count).padStart(2, '0')}
                    </span>
                  </span>

                  {isActive && (
                    <motion.span
                      layoutId={
                        prefersReducedMotion ? undefined : 'active-category-tab'
                      }
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                      className="absolute inset-x-0 -bottom-[15px] h-[1.5px] bg-[#181715]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grade contínua sem espaçamento (gap-0) */}
      {loading ? (
        <div className="w-full columns-2 gap-0 md:columns-3 lg:columns-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className={`mb-0 w-full animate-pulse bg-[#EFECE7] ${
                i % 2 === 0 ? 'aspect-[3/4]' : 'aspect-[4/5]'
              }`}
            />
          ))}
        </div>
      ) : filteredPhotos.length === 0 ? (
        <div className="mx-auto max-w-md px-4 py-24 text-center">
          <p className="text-[12px] uppercase tracking-[0.16em] text-[#4A4742]">
            Nenhuma fotografia disponível nesta categoria.
          </p>
        </div>
      ) : (
        <div
          className="w-full columns-2 gap-0 md:columns-3 lg:columns-4"
          onMouseLeave={isFinePointer ? () => setHoveredPhotoId(null) : undefined}
        >
          {filteredPhotos.map((photo, index) => {
            const isDimmed =
              isFinePointer &&
              hoveredPhotoId !== null &&
              hoveredPhotoId !== photo.id;
            const categoryName =
              photo.category_name ||
              categoryMap.get(photo.category_id) ||
              categoryMap.get(photo.category_slug) ||
              '';
            const editorialTitle = formatEditorialCaption(photo.title);

            return (
              <PortfolioCard
                key={photo.id}
                photo={photo}
                index={index}
                categoryName={categoryName}
                editorialTitle={editorialTitle}
                isDimmed={isDimmed}
                isFinePointer={isFinePointer}
                prefersReducedMotion={prefersReducedMotion}
                onHoverStart={setHoveredPhotoId}
                onOpen={handleOpenPhoto}
                preventImageAction={preventImageAction}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}