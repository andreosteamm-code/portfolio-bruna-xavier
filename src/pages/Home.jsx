import { useState, useEffect, useMemo, useCallback } from 'react'
import { LayoutGroup } from 'framer-motion'
import Header from '../components/home/Header'
import PortfolioGrid from '../components/home/PortfolioGrid'
import HowItWorks from '../components/home/HowItWorks'
import AboutAndTestimonials from '../components/home/AboutAndTestimonials'
import Footer from '../components/home/Footer'
import FloatingWhatsApp from '../components/home/FloatingWhatsApp'
import PhotoLightbox from '../components/PhotoLightbox'
import { isSupabaseConfigured } from '../lib/supabase'
import { getPortfolioData } from '../services/portfolioService'

const FALLBACK_CATEGORIES = [
  { id: 'ensaios', name: 'Ensaios', slug: 'ensaios', display_order: 1 },
  { id: 'editorial', name: 'Editorial', slug: 'editorial', display_order: 2 },
  { id: 'casais', name: 'Casais', slug: 'casais', display_order: 3 },
  { id: 'eventos', name: 'Eventos', slug: 'eventos', display_order: 4 },
  { id: 'produtos', name: 'Produtos', slug: 'produtos', display_order: 5 },
]

export default function Home() {
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [categories, setCategories] = useState([])
  const [photos, setPhotos] = useState([])
  const [testimonials, setTestimonials] = useState([])
  const [siteSettings, setSiteSettings] = useState(null)

  const [lightboxState, setLightboxState] = useState({
    photos: [],
    index: null,
  })

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    let mounted = true

    getPortfolioData()
      .then((data) => {
        if (!mounted) return
        setCategories(data.categories || [])
        setPhotos(data.photos || [])
        setTestimonials(data.testimonials || [])
        setSiteSettings(data.settings || null)
      })
      .catch((err) => {
        console.warn('[Home] Falha ao carregar dados do Supabase:', err?.message)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  const displayCategories = useMemo(
    () => (categories.length > 0 ? categories : FALLBACK_CATEGORIES),
    [categories]
  )

  const openLightbox = useCallback((photoList, startIndex = 0) => {
    if (!photoList || photoList.length === 0) return
    setLightboxState({ photos: photoList, index: startIndex })
  }, [])

  const closeLightbox = useCallback(() => {
    setLightboxState({ photos: [], index: null })
  }, [])

  const isLightboxOpen = typeof lightboxState.index === 'number'

  return (
    <LayoutGroup>
      <div className="min-h-screen w-full overflow-x-clip bg-[#FAF9F7] text-[#181715]">
        <Header settings={siteSettings} />

        <main>
          <PortfolioGrid
            categories={displayCategories}
            photos={photos}
            loading={loading}
            onOpenLightbox={openLightbox}
          />

          <HowItWorks />

          <AboutAndTestimonials
            settings={siteSettings}
            testimonials={testimonials}
          />
        </main>

        <Footer settings={siteSettings} />

        <FloatingWhatsApp settings={siteSettings} hidden={isLightboxOpen} />

        <PhotoLightbox
          photos={lightboxState.photos}
          currentIndex={lightboxState.index}
          settings={siteSettings}
          onClose={closeLightbox}
          onChangeIndex={(nextIdx) =>
            setLightboxState((prev) => ({ ...prev, index: nextIdx }))
          }
        />
      </div>
    </LayoutGroup>
  )
}