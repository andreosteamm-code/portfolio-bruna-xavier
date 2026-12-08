import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getPortfolioData } from '../services/portfolioService'
import {
  updatePhotosOrder,
  setCoverPhoto,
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
    }, 3600)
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
      notify('Ordem das páginas atualizada.')
    } catch (err) {
      notify(err?.message || 'Erro ao salvar a nova ordem.', 'error')
      await loadData()
    }
  }

  const handleSetCover = async (photo) => {
    setBusyPhotoId(photo.id)
    try {
      await setCoverPhoto(photo.id, photo.category_id)
      setPhotos((prev) =>
        prev.map((p) =>
          p.category_id === photo.category_id
            ? { ...p, is_cover: p.id === photo.id }
            : p
        )
      )
      notify('Foto definida como capa da categoria.')
    } catch (err) {
      notify(err?.message || 'Erro ao definir capa.', 'error')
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
    <div className="fixed inset-0 flex bg-[#FAF5EE] text-[#3D2E27] overflow-hidden">
      {/* Overlay Mobile da Sidebar */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-[#3D2E27]/25 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Sidebar Esquerda (fixa no desktop, menu retrátil hambúrguer no mobile) */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 w-[280px] max-w-[84vw] shrink-0 bg-[#FDFBF7] border-r border-[#3D2E27]/12 flex flex-col justify-between transition-transform duration-300 ease-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex-1 overflow-y-auto px-6 pt-[calc(env(safe-area-inset-top)+24px)] md:pt-8 pb-8 space-y-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-serif font-light text-2xl tracking-[0.05em] text-[#3D2E27]">
                {settings?.photographer_name || 'Bruna Xavier'}
              </h1>
              <p className="mt-1 font-sans text-[9px] tracking-[0.3em] uppercase text-[#5A463B]">
                Painel Editorial
              </p>
              <Link
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 font-sans text-[10px] tracking-[0.22em] uppercase text-[#B87B5E] hover:text-[#3D2E27] transition-colors"
              >
                Ver portfólio ao vivo ↗
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Fechar menu lateral"
              className="md:hidden cursor-pointer w-9 h-9 flex items-center justify-center text-xl text-[#5A463B] hover:text-[#3D2E27]"
            >
              ×
            </button>
          </div>

          <div>
            <p className="font-sans text-[9px] tracking-[0.28em] uppercase text-[#7D675B] mb-3">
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
                      className={`w-full cursor-pointer flex items-center justify-between px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? 'bg-[#FAF5EE] text-[#3D2E27] border-l-2 border-[#3D2E27]'
                          : 'text-[#5A463B] hover:bg-[#FAF5EE]/60 hover:text-[#3D2E27]'
                      }`}
                    >
                      <span
                        className={`font-serif text-lg ${
                          isActive ? 'italic font-normal' : 'font-light'
                        }`}
                      >
                        {cat.name}
                      </span>
                      <span className="font-sans text-[10px] tracking-[0.15em] text-[#7D675B]">
                        {String(count).padStart(2, '0')}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="pt-4 border-t border-[#3D2E27]/10 space-y-1">
            <p className="font-sans text-[9px] tracking-[0.28em] uppercase text-[#7D675B] mb-3">
              Gerenciamento
            </p>

            <button
              type="button"
              onClick={() => {
                setActiveView('testimonials')
                setMobileMenuOpen(false)
              }}
              className={`w-full cursor-pointer flex items-center justify-between text-left px-3 py-2.5 font-sans text-xs tracking-[0.12em] uppercase transition-colors ${
                activeView === 'testimonials'
                  ? 'bg-[#FAF5EE] text-[#3D2E27] border-l-2 border-[#3D2E27]'
                  : 'text-[#5A463B] hover:bg-[#FAF5EE]/60 hover:text-[#3D2E27]'
              }`}
            >
              <span>Depoimentos</span>
              {pendingTestimonialsCount > 0 && (
                <span className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#3D2E27] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-[#FDFBF7]">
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
              className={`w-full cursor-pointer text-left px-3 py-2.5 font-sans text-xs tracking-[0.12em] uppercase transition-colors ${
                activeView === 'categories-manager'
                  ? 'bg-[#FAF5EE] text-[#3D2E27] border-l-2 border-[#3D2E27]'
                  : 'text-[#5A463B] hover:bg-[#FAF5EE]/60 hover:text-[#3D2E27]'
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
              className={`w-full cursor-pointer text-left px-3 py-2.5 font-sans text-xs tracking-[0.12em] uppercase transition-colors ${
                activeView === 'settings'
                  ? 'bg-[#FAF5EE] text-[#3D2E27] border-l-2 border-[#3D2E27]'
                  : 'text-[#5A463B] hover:bg-[#FAF5EE]/60 hover:text-[#3D2E27]'
              }`}
            >
              Configurações
            </button>
          </div>
        </div>

        <div className="px-6 pt-5 pb-[calc(env(safe-area-inset-bottom)+20px)] md:py-5 border-t border-[#3D2E27]/10 bg-[#FAF5EE]/50">
          <p className="text-[11px] text-[#5A463B] truncate" title={user?.email}>
            {user?.email}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 w-full cursor-pointer border border-[#3D2E27]/40 py-2.5 font-sans text-[10px] tracking-[0.24em] uppercase text-[#3D2E27] hover:bg-[#3D2E27] hover:text-[#FDFBF7] transition-colors"
          >
            Sair
          </button>
        </div>
      </aside>

      {/* Área Principal */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Barra Superior Mobile com botão Hambúrguer */}
        <header className="md:hidden flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-3 bg-[#FDFBF7] border-b border-[#3D2E27]/10">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menu do painel"
            className="cursor-pointer flex items-center gap-2.5 py-1.5 pr-3 font-sans text-[10px] tracking-[0.24em] uppercase text-[#3D2E27]"
          >
            <span className="flex flex-col gap-1 w-4">
              <span className="block h-[1.25px] w-full bg-[#3D2E27]" />
              <span className="block h-[1.25px] w-full bg-[#3D2E27]" />
              <span className="block h-[1.25px] w-3 bg-[#3D2E27]" />
            </span>
            <span>Menu</span>
          </button>

          <span className="font-serif italic text-lg text-[#3D2E27] truncate">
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
            <div className="h-full flex items-center justify-center">
              <p className="font-sans text-[10px] tracking-[0.3em] uppercase text-[#5A463B]">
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
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#3D2E27]/12">
                <div>
                  <p className="font-sans text-[10px] tracking-[0.28em] uppercase text-[#7D675B]">
                    Categoria selecionada
                  </p>
                  <h2 className="mt-1 font-serif font-light text-3xl sm:text-4xl text-[#3D2E27]">
                    {selectedCategory.name}
                  </h2>
                </div>
                <span className="font-sans text-[10px] tracking-[0.22em] uppercase text-[#5A463B]">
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
                onUpdateTitle={handleUpdateTitle}
                onDelete={handleDeletePhoto}
                busyPhotoId={busyPhotoId}
              />
            </div>
          ) : (
            <div className="max-w-xl py-16">
              <p className="font-serif italic text-2xl text-[#3D2E27]">
                Nenhuma categoria encontrada.
              </p>
              <button
                type="button"
                onClick={() => setActiveView('categories-manager')}
                className="mt-4 cursor-pointer border border-[#3D2E27] px-5 py-2.5 text-[10px] tracking-[0.24em] uppercase"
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
          className={`fixed bottom-[calc(env(safe-area-inset-bottom)+20px)] right-5 sm:bottom-6 sm:right-6 z-50 px-5 py-3 text-xs tracking-wide shadow-lg border ${
            toast.type === 'error'
              ? 'bg-[#F7E5E1] text-[#9E3B2B] border-[#9E3B2B]/25'
              : 'bg-[#3D2E27] text-[#FDFBF7] border-[#3D2E27]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  )
}