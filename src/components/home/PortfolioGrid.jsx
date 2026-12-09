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
const HOME_SHOWCASE_LIMIT = 4;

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

function comparePhotosByOrder(a, b) {
  const orderA = typeof a.display_order === 'number' ? a.display_order : 9999;
  const orderB = typeof b.display_order === 'number' ? b.display_order : 9999;
  if (orderA !== orderB) return orderA - orderB;

  const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
  const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
  return timeA - timeB;
}

function selectCategoryShowcase(categoryPhotos) {
  const sorted = [...categoryPhotos].sort(comparePhotosByOrder);
  const selected = [];
  const seen = new Set();

  // 1. Foto de capa sempre em 1º lugar
  const cover = sorted.find((photo) => Boolean(photo.is_cover));
  if (cover) {
    selected.push(cover);
    seen.add(cover.id);
  }

  // 2. Demais fotos marcadas com show_on_home = true
  for (const photo of sorted) {
    if (selected.length >= HOME_SHOWCASE_LIMIT) break;
    if (!seen.has(photo.id) && Boolean(photo.show_on_home)) {
      selected.push(photo);
      seen.add(photo.id);
    }
  }

  // 3. Fallback automático até completar 4 fotos
  for (const photo of sorted) {
    if (selected.length >= HOME_SHOWCASE_LIMIT) break;
    if (!seen.has(photo.id)) {
      selected.push(photo);
      seen.add(photo.id);
    }
  }

  return selected;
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
  uniformAspect = false,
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
          uniformAspect ? 'aspect-[3/4]' : ''
        } ${canTilt && isCardHovered ? 'will-change-transform' : ''} ${
          canTilt
            ? 'group-hover:shadow-[0_18px_40px_-16px_rgba(24,23,21,0.28)]'
            : ''
        }`}
      >
        <motion.div
          layoutId={prefersReducedMotion ? undefined : `photo-${photo.id}`}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={`relative w-full overflow-hidden ${
            uniformAspect ? 'h-full' : ''
          }`}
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
            className={`block w-full align-top transition-transform duration-500 ease-out ${
              uniformAspect ? 'h-full object-cover' : 'h-auto'
            } ${prefersReducedMotion ? '' : 'md:group-hover:scale-[1.02]'}`}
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
  const [internalCategory, setInternalCategory] = useState('home');
  const [hoveredPhotoId, setHoveredPhotoId] = useState(null);

  const activeCategory =
    controlledCategory !== undefined ? controlledCategory : internalCategory;

  const scrollToPortfolioTop = () => {
    if (typeof window === 'undefined') return;
    const section = document.getElementById('portfolio');
    if (!section) return;
    const targetTop = section.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleSelectCategory = (categoryId, shouldScroll = false) => {
    setHoveredPhotoId(null);
    if (onCategoryChange) {
      onCategoryChange(categoryId);
    } else {
      setInternalCategory(categoryId);
    }
    if (shouldScroll) {
      scrollToPortfolioTop();
    }
  };

  const orderedCategories = useMemo(
    () =>
      [...categories].sort(
        (a, b) => (a.display_order ?? 9999) - (b.display_order ?? 9999)
      ),
    [categories]
  );

  const categoryBlocks = useMemo(() => {
    return orderedCategories
      .map((cat) => {
        const allPhotos = photos
          .filter(
            (photo) =>
              photo.category_id === cat.id ||
              photo.category_slug === cat.slug ||
              photo.category?.slug === cat.slug
          )
          .sort(comparePhotosByOrder);

        return {
          category: cat,
          allPhotos,
          showcasePhotos: selectCategoryShowcase(allPhotos),
        };
      })
      .filter((block) => block.allPhotos.length > 0);
  }, [orderedCategories, photos]);

  const tabs = useMemo(() => {
    const dynamicTabs = orderedCategories.map((cat) => {
      const count = photos.filter(
        (photo) =>
          photo.category_id === cat.id ||
          photo.category_slug === cat.slug ||
          photo.category?.slug === cat.slug
      ).length;

      return {
        id: cat.id,
        label: cat.name,
        count,
      };
    });

    return [{ id: 'home', label: 'Início', count: photos.length }, ...dynamicTabs];
  }, [orderedCategories, photos]);

  const activeCategoryObj = useMemo(
    () =>
      orderedCategories.find(
        (cat) => cat.id === activeCategory || cat.slug === activeCategory
      ) ?? null,
    [orderedCategories, activeCategory]
  );

  const filteredCategoryPhotos = useMemo(() => {
    if (activeCategory === 'home') return [];
    return photos
      .filter(
        (photo) =>
          photo.category_id === activeCategory ||
          photo.category_slug === activeCategory ||
          (activeCategoryObj &&
            (photo.category_id === activeCategoryObj.id ||
              photo.category?.slug === activeCategoryObj.slug))
      )
      .sort(comparePhotosByOrder);
  }, [activeCategory, activeCategoryObj, photos]);

  const handleOpenCategoryLightbox = (photoList, startIndex) => {
    if (typeof onOpenLightbox === 'function') {
      onOpenLightbox(photoList, startIndex);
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
      <div className="mx-auto max-w-[1600px] px-4 pb-2.5 pt-1 text-center sm:px-8">
        <p className="text-[11px] font-normal tracking-[0.12em] text-[#4A4742] sm:text-[12px]">
          Retratos, ensaios e fotografia editorial em Florianópolis
        </p>
      </div>

      {/* Barra de categorias sticky com filtro clicável evidente */}
      <div className="sticky top-16 z-30 w-full border-b border-[#E8E6E1] bg-[#FAF9F7]/95 backdrop-blur-sm">
        <div className="relative mx-auto max-w-[1600px] px-4 sm:px-8">
          <div
            role="tablist"
            aria-label="Categorias do portfólio"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto py-3 pr-10 [scrollbar-width:none] sm:justify-center sm:gap-2.5 sm:pr-0 [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectCategory(tab.id, false)}
                  className={`shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#181715] focus-visible:ring-offset-1 ${
                    isActive
                      ? 'border border-[#181715] bg-[#181715] text-[#FAF9F7]'
                      : 'border border-[#181715]/15 bg-transparent text-[#4A4742] hover:border-[#181715]/50 hover:text-[#181715]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Degradê sutil à direita no mobile indicando rolagem horizontal */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#FAF9F7] via-[#FAF9F7]/85 to-transparent sm:hidden"
          />
        </div>
      </div>

      {/* Conteúdo */}
      {loading ? (
        <div className="space-y-12 pt-8 sm:space-y-16 sm:pt-10">
          {[0, 1].map((skeletonBlock) => (
            <div key={skeletonBlock}>
              <div className="mx-auto mb-4 flex max-w-[1440px] items-baseline justify-between px-4 sm:px-8 md:px-12">
                <div className="h-7 w-40 animate-pulse bg-[#EFECE7]" />
                <div className="h-4 w-20 animate-pulse bg-[#EFECE7]" />
              </div>
              <div className="grid w-full grid-cols-2 gap-0 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-[3/4] w-full animate-pulse bg-[#EFECE7]"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : activeCategory === 'home' ? (
        categoryBlocks.length === 0 ? (
          <div className="mx-auto max-w-md px-4 py-24 text-center">
            <p className="text-[12px] uppercase tracking-[0.16em] text-[#4A4742]">
              Nenhuma fotografia publicada ainda.
            </p>
          </div>
        ) : (
          <div className="space-y-12 pt-8 sm:space-y-16 sm:pt-10">
            {categoryBlocks.map((block) => (
              <div key={block.category.id} className="w-full">
                {/* Cabeçalho do bloco da categoria */}
                <div className="mx-auto mb-4 flex max-w-[1440px] items-baseline justify-between gap-4 px-4 sm:px-8 md:px-12">
                  <div className="flex min-w-0 items-baseline gap-3">
                    <h2
                      className="truncate font-serif text-2xl font-light text-[#181715] sm:text-3xl"
                      style={{ fontFamily: "'Cormorant Garamond', serif" }}
                    >
                      {block.category.name}
                    </h2>
                    <span className="shrink-0 text-[11px] font-normal tracking-[0.1em] text-[#5C5954]">
                      {block.allPhotos.length}{' '}
                      {block.allPhotos.length === 1 ? 'foto' : 'fotos'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleSelectCategory(block.category.id, true)
                    }
                    className="shrink-0 cursor-pointer text-[11px] font-medium uppercase tracking-[0.16em] text-[#4A4742] transition-colors duration-200 hover:text-[#181715] focus:outline-none focus-visible:underline"
                  >
                    Ver todos →
                  </button>
                </div>

                {/* Grade uniforme 2x2 (mobile) / 1x4 (desktop) sem espaçamento */}
                <div
                  className="grid w-full grid-cols-2 gap-0 lg:grid-cols-4"
                  onMouseLeave={
                    isFinePointer ? () => setHoveredPhotoId(null) : undefined
                  }
                >
                  {block.showcasePhotos.map((photo) => {
                    const lightboxIndex = block.allPhotos.findIndex(
                      (item) => item.id === photo.id
                    );
                    const isDimmed =
                      isFinePointer &&
                      hoveredPhotoId !== null &&
                      hoveredPhotoId !== photo.id;

                    return (
                      <PortfolioCard
                        key={photo.id}
                        photo={photo}
                        index={lightboxIndex >= 0 ? lightboxIndex : 0}
                        categoryName={block.category.name}
                        editorialTitle={formatEditorialCaption(photo.title)}
                        uniformAspect
                        isDimmed={isDimmed}
                        isFinePointer={isFinePointer}
                        prefersReducedMotion={prefersReducedMotion}
                        onHoverStart={setHoveredPhotoId}
                        onOpen={(idx) =>
                          handleOpenCategoryLightbox(block.allPhotos, idx)
                        }
                        preventImageAction={preventImageAction}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="w-full">
          {/* Cabeçalho discreto da categoria filtrada */}
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-8 sm:py-6 md:px-12">
            <button
              type="button"
              onClick={() => handleSelectCategory('home', true)}
              className="cursor-pointer text-[11px] font-medium uppercase tracking-[0.16em] text-[#4A4742] transition-colors duration-200 hover:text-[#181715] focus:outline-none focus-visible:underline"
            >
              ← Voltar para todas as categorias
            </button>

            {activeCategoryObj && (
              <div className="flex items-baseline gap-3">
                <h2
                  className="font-serif text-2xl font-light text-[#181715] sm:text-3xl"
                  style={{ fontFamily: "'Cormorant Garamond', serif" }}
                >
                  {activeCategoryObj.name}
                </h2>
                <span className="text-[11px] font-normal tracking-[0.1em] text-[#5C5954]">
                  {filteredCategoryPhotos.length}{' '}
                  {filteredCategoryPhotos.length === 1 ? 'foto' : 'fotos'}
                </span>
              </div>
            )}
          </div>

          {filteredCategoryPhotos.length === 0 ? (
            <div className="mx-auto max-w-md px-4 py-20 text-center">
              <p className="text-[12px] uppercase tracking-[0.16em] text-[#4A4742]">
                Nenhuma fotografia disponível nesta categoria.
              </p>
            </div>
          ) : (
            <>
              {/* Grade masonry contínua sem espaçamento preservando proporções naturais */}
              <div
                className="w-full columns-2 gap-0 md:columns-3 lg:columns-4"
                onMouseLeave={
                  isFinePointer ? () => setHoveredPhotoId(null) : undefined
                }
              >
                {filteredCategoryPhotos.map((photo, index) => {
                  const isDimmed =
                    isFinePointer &&
                    hoveredPhotoId !== null &&
                    hoveredPhotoId !== photo.id;
                  const categoryName =
                    activeCategoryObj?.name || photo.category?.name || '';
                  const editorialTitle = formatEditorialCaption(photo.title);

                  return (
                    <PortfolioCard
                      key={photo.id}
                      photo={photo}
                      index={index}
                      categoryName={categoryName}
                      editorialTitle={editorialTitle}
                      uniformAspect={false}
                      isDimmed={isDimmed}
                      isFinePointer={isFinePointer}
                      prefersReducedMotion={prefersReducedMotion}
                      onHoverStart={setHoveredPhotoId}
                      onOpen={(idx) =>
                        handleOpenCategoryLightbox(filteredCategoryPhotos, idx)
                      }
                      preventImageAction={preventImageAction}
                    />
                  );
                })}
              </div>

              {/* Retorno discreto no rodapé da categoria */}
              <div className="mx-auto max-w-[1440px] px-4 pt-10 text-center sm:px-8">
                <button
                  type="button"
                  onClick={() => handleSelectCategory('home', true)}
                  className="cursor-pointer border border-[#181715]/15 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#4A4742] transition-colors duration-200 hover:border-[#181715] hover:text-[#181715]"
                >
                  ← Voltar para todas as categorias
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}