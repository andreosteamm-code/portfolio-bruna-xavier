import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getPortfolioData } from '../services/portfolioService'
import {
  updatePhotosOrder,
  setCoverPhoto,
  togglePhotoHomeShowcase,
  updatePhotoTitle,
  deletePhoto,
  getAllTestimonials,
} from '../services/adminService'
import PhotoUploader from '../components/admin/PhotoUploader'
import PhotoGrid from '../components/admin/PhotoGrid'
import CategoryManager from '../components/admin/CategoryManager'
import SiteSettingsForm from '../components/admin/SiteSettingsForm'
import TestimonialManager from '../components/admin/TestimonialManager'

export default function AdminDashboard() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [photos, setPhotos] = useState([])
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  const [activeView, setActiveView] = useState('category')
  const [selectedCategoryId, setSelectedCategoryId] = useState(null)
  const [busyPhotoId, setBusyPhotoId] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [pendingTestimonialsCount, setPendingTestimonialsCount] = useState(0)

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current))
    }, 3800)
  }, [])

  const loadData = useCallback(async () => {
    try {
      const data = await getPortfolioData()
      setCategories(data.categories)
      setPhotos(data.photos)
      setSettings(data.settings)

      setSelectedCategoryId((prev) => {
        if (prev && data.categories.some((c) => c.id === prev)) return prev
        return data.categories[0]?.id ?? null
      })
    } catch (err) {
      notify(err?.message || 'Erro ao carregar dados do Supabase.', 'error')
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    let mounted = true

    getAllTestimonials()
      .then((list) => {
        if (!mounted) return
        setPendingTestimonialsCount(
          list.filter((item) => !item.is_approved).length
        )
      })
      .catch(() => {
        // Silencioso caso a tabela testimonials ainda não tenha sido criada
      })

    return () => {
      mounted = false
    }
  }, [])

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId]
  )

  const categoryPhotos = useMemo(() => {
    if (!selectedCategoryId) return []
    return photos
      .filter((p) => p.category_id === selectedCategoryId)
      .sort((a, b) => a.display_order - b.display_order)
  }, [photos, selectedCategoryId])

  const photoCountsByCategory = useMemo(() => {
    const map = new Map()
    for (const p of photos) {
      map.set(p.category_id, (map.get(p.category_id) || 0) + 1)
    }
    return map
  }, [photos])

  const handleReorder = async (reorderedList) => {
    const updatedMap = new Map(
      reorderedList.map((photo, idx) => [photo.id, idx + 1])
    )

    setPhotos((prev) =>
      prev.map((p) =>
        updatedMap.has(p.id) ? { ...p, display_order: updatedMap.get(p.id) } : p
      )
    )

    try {
      await updatePhotosOrder(reorderedList)
      notify('Ordem das fotos atualizada.')
    } catch (err) {
      notify(err?.message || 'Erro ao salvar a nova ordem.', 'error')
      await loadData()
    }
  }

  const handleSetCover = async (photo) => {
    setBusyPhotoId(photo.id)
    try {
      const { demotedIds = [] } = await setCoverPhoto(
        photo.id,
        photo.category_id
      )
      const demotedSet = new Set(demotedIds)

      setPhotos((prev) =>
        prev.map((p) => {
          if (p.category_id !== photo.category_id) return p
          if (p.id === photo.id) {
            return { ...p, is_cover: true, show_on_home: true }
          }
          if (demotedSet.has(p.id)) {
            return { ...p, is_cover: false, show_on_home: false }
          }
          return { ...p, is_cover: false }
        })
      )

      notify(
        demotedIds.length > 0
          ? 'Capa definida (1ª na Home). A foto excedente foi removida da vitrine para manter o limite de 4.'
          : 'Foto definida como capa e 1ª da vitrine na Home.'
      )
    } catch (err) {
      notify(err?.message || 'Erro ao definir capa.', 'error')
    } finally {
      setBusyPhotoId(null)
    }
  }

  const handleToggleHomeShowcase = async (photo, nextValue) => {
    if (!nextValue && photo.is_cover) {
      notify(
        'A foto de capa é exibida automaticamente em 1º lugar na vitrine da Home.',
        'error'
      )
      return
    }

    setBusyPhotoId(photo.id)
    try {
      const updated = await togglePhotoHomeShowcase(
        photo.id,
        photo.category_id,
        nextValue
      )
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photo.id
            ? { ...p, show_on_home: Boolean(updated.show_on_home) }
            : p
        )
      )
      notify(
        updated.show_on_home
          ? 'Foto adicionada à vitrine da Home.'
          : 'Foto removida da vitrine da Home.'
      )
    } catch (err) {
      notify(err?.message || 'Erro ao atualizar vitrine da Home.', 'error')
    } finally {
      setBusyPhotoId(null)
    }
  }

  const handleUpdateTitle = async (photoId, title) => {
    setBusyPhotoId(photoId)
    try {
      await updatePhotoTitle(photoId, title)
      setPhotos((prev) =>
        prev.map((p) => (p.id === photoId ? { ...p, title: title.trim() } : p))
      )
      notify('Legenda atualizada.')
    } catch (err) {
      notify(err?.message || 'Erro ao atualizar legenda.', 'error')
    } finally {
      setBusyPhotoId(null)
    }
  }

  const handleDeletePhoto = async (photo) => {
    const confirmed = window.confirm(
      `Excluir "${photo.title || 'esta foto'}" permanentemente do Storage e do portfólio?`
    )
    if (!confirmed) return

    setBusyPhotoId(photo.id)
    try {
      await deletePhoto(photo)
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
      notify('Foto excluída do Storage e do banco.')
    } catch (err) {
      notify(err?.message || 'Erro ao excluir foto.', 'error')
    } finally {
      setBusyPhotoId(null)
    }
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  const selectCategory = (id) => {
    setSelectedCategoryId(id)
    setActiveView('category')
    setMobileMenuOpen(false)
  }

  return (
    <div className="fixed inset-0 flex overflow-hidden bg-[#FAF9F7] text-[#181715]">
      {/* Overlay Mobile da Sidebar */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-[#181715]/25 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Sidebar Esquerda */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[280px] max-w-[84vw] shrink-0 flex-col justify-between border-r border-[#E8E6E1] bg-[#FFFFFF] transition-transform duration-300 ease-out md:static ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex-1 space-y-8 overflow-y-auto px-6 pb-8 pt-[calc(env(safe-area-inset-top)+24px)] md:pt-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-serif text-2xl font-light tracking-[0.05em] text-[#181715]">
                {settings?.photographer_name || 'Bruna Xavier'}
              </h1>
              <p className="mt-1 font-sans text-[9px] uppercase tracking-[0.3em] text-[#5C5954]">
                Painel Editorial
              </p>
              <Link
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block font-sans text-[10px] uppercase tracking-[0.22em] text-[#4A4742] transition-colors hover:text-[#181715]"
              >
                Ver portfólio ao vivo ↗
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Fechar menu lateral"
              className="flex h-9 w-9 cursor-pointer items-center justify-center text-xl text-[#4A4742] hover:text-[#181715] md:hidden"
            >
              ×
            </button>
          </div>

          <div>
            <p className="mb-3 font-sans text-[9px] uppercase tracking-[0.28em] text-[#5C5954]">
              Categorias
            </p>
            <ul className="space-y-1">
              {categories.map((cat) => {
                const isActive =
                  activeView === 'category' && selectedCategoryId === cat.id
                const count = photoCountsByCategory.get(cat.id) || 0

                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => selectCategory(cat.id)}
                      className={`flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? 'border-l-2 border-[#181715] bg-[#FAF9F7] text-[#181715]'
                          : 'text-[#4A4742] hover:bg-[#FAF9F7]/70 hover:text-[#181715]'
                      }`}
                    >
                      <span
                        className={`font-serif text-lg ${
                          isActive ? 'font-normal italic' : 'font-light'
                        }`}
                      >
                        {cat.name}
                      </span>
                      <span className="font-sans text-[10px] tracking-[0.15em] text-[#5C5954]">
                        {String(count).padStart(2, '0')}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="space-y-1 border-t border-[#E8E6E1] pt-4">
            <p className="mb-3 font-sans text-[9px] uppercase tracking-[0.28em] text-[#5C5954]">
              Gerenciamento
            </p>

            <button
              type="button"
              onClick={() => {
                setActiveView('testimonials')
                setMobileMenuOpen(false)
              }}
              className={`flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left font-sans text-xs uppercase tracking-[0.12em] transition-colors ${
                activeView === 'testimonials'
                  ? 'border-l-2 border-[#181715] bg-[#FAF9F7] text-[#181715]'
                  : 'text-[#4A4742] hover:bg-[#FAF9F7]/70 hover:text-[#181715]'
              }`}
            >
              <span>Depoimentos</span>
              {pendingTestimonialsCount > 0 && (
                <span className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#181715] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-[#FAF9F7]">
                  {pendingTestimonialsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('categories-manager')
                setMobileMenuOpen(false)
              }}
              className={`w-full cursor-pointer px-3 py-2.5 text-left font-sans text-xs uppercase tracking-[0.12em] transition-colors ${
                activeView === 'categories-manager'
                  ? 'border-l-2 border-[#181715] bg-[#FAF9F7] text-[#181715]'
                  : 'text-[#4A4742] hover:bg-[#FAF9F7]/70 hover:text-[#181715]'
              }`}
            >
              Categorias
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('settings')
                setMobileMenuOpen(false)
              }}
              className={`w-full cursor-pointer px-3 py-2.5 text-left font-sans text-xs uppercase tracking-[0.12em] transition-colors ${
                activeView === 'settings'
                  ? 'border-l-2 border-[#181715] bg-[#FAF9F7] text-[#181715]'
                  : 'text-[#4A4742] hover:bg-[#FAF9F7]/70 hover:text-[#181715]'
              }`}
            >
              Configurações
            </button>
          </div>
        </div>

        <div className="border-t border-[#E8E6E1] bg-[#FAF9F7]/60 px-6 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-5 md:py-5">
          <p className="truncate text-[11px] text-[#5C5954]" title={user?.email}>
            {user?.email}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 w-full cursor-pointer border border-[#181715]/35 py-2.5 font-sans text-[10px] uppercase tracking-[0.24em] text-[#181715] transition-colors hover:bg-[#181715] hover:text-[#FAF9F7]"
          >
            Sair
          </button>
        </div>
      </aside>

      {/* Área Principal */}
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {/* Barra Superior Mobile */}
        <header className="flex items-center justify-between border-b border-[#E8E6E1] bg-[#FFFFFF] px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menu do painel"
            className="flex cursor-pointer items-center gap-2.5 py-1.5 pr-3 font-sans text-[10px] uppercase tracking-[0.24em] text-[#181715]"
          >
            <span className="flex w-4 flex-col gap-1">
              <span className="block h-[1.25px] w-full bg-[#181715]" />
              <span className="block h-[1.25px] w-full bg-[#181715]" />
              <span className="block h-[1.25px] w-3 bg-[#181715]" />
            </span>
            <span>Menu</span>
          </button>

          <span className="truncate font-serif text-lg italic text-[#181715]">
            {activeView === 'category'
              ? selectedCategory?.name || 'Portfólio'
              : activeView === 'testimonials'
                ? 'Depoimentos'
                : activeView === 'categories-manager'
                  ? 'Categorias'
                  : 'Configurações'}
          </span>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+32px)] sm:px-10 sm:py-10">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-[#5C5954]">
                Carregando portfólio...
              </p>
            </div>
          ) : activeView === 'testimonials' ? (
            <div className="max-w-5xl">
              <TestimonialManager
                onPendingCountChange={setPendingTestimonialsCount}
              />
            </div>
          ) : activeView === 'categories-manager' ? (
            <CategoryManager
              categories={categories}
              onRefresh={loadData}
              onNotify={notify}
            />
          ) : activeView === 'settings' ? (
            <SiteSettingsForm
              settings={settings}
              onSaved={(updated) => setSettings(updated)}
              onNotify={notify}
            />
          ) : selectedCategory ? (
            <div className="max-w-5xl space-y-8">
              <div className="flex flex-col justify-between gap-2 border-b border-[#E8E6E1] pb-4 sm:flex-row sm:items-end">
                <div>
                  <p className="font-sans text-[10px] uppercase tracking-[0.28em] text-[#5C5954]">
                    Categoria selecionada
                  </p>
                  <h2 className="mt-1 font-serif text-3xl font-light text-[#181715] sm:text-4xl">
                    {selectedCategory.name}
                  </h2>
                </div>
                <span className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#5C5954]">
                  slug: {selectedCategory.slug}
                </span>
              </div>

              <PhotoUploader
                category={selectedCategory}
                existingCount={categoryPhotos.length}
                onUploadComplete={loadData}
              />

              <PhotoGrid
                photos={categoryPhotos}
                onReorder={handleReorder}
                onSetCover={handleSetCover}
                onToggleHomeShowcase={handleToggleHomeShowcase}
                onUpdateTitle={handleUpdateTitle}
                onDelete={handleDeletePhoto}
                busyPhotoId={busyPhotoId}
              />
            </div>
          ) : (
            <div className="max-w-xl py-16">
              <p className="font-serif text-2xl italic text-[#181715]">
                Nenhuma categoria encontrada.
              </p>
              <button
                type="button"
                onClick={() => setActiveView('categories-manager')}
                className="mt-4 cursor-pointer border border-[#181715] px-5 py-2.5 text-[10px] uppercase tracking-[0.24em] text-[#181715]"
              >
                Criar primeira categoria
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Notificação Flutuante (Toast) */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-[calc(env(safe-area-inset-bottom)+20px)] right-5 z-50 border px-5 py-3 text-xs tracking-wide shadow-lg sm:bottom-6 sm:right-6 ${
            toast.type === 'error'
              ? 'border-[#9E3B2B]/25 bg-[#F7E5E1] text-[#9E3B2B]'
              : 'border-[#181715] bg-[#181715] text-[#FAF9F7]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  )
}