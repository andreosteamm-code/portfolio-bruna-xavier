import { useState, useEffect, useRef } from 'react'
import { saveSiteSettings } from '../../services/portfolioService'
import { uploadAboutPhoto } from '../../services/adminService'

export default function SiteSettingsForm({ settings, onSaved, onNotify }) {
  const portraitInputRef = useRef(null)

  const [form, setForm] = useState({
    id: null,
    photographer_name: 'Bruna Xavier',
    bio: '',
    about_photo_url: '',
    whatsapp_number: '',
    instagram_url: '',
    tiktok_url: '',
  })
  const [saving, setSaving] = useState(false)
  const [uploadingPortrait, setUploadingPortrait] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    if (!settings) return
    setForm({
      id: settings.id ?? null,
      photographer_name: settings.photographer_name ?? 'Bruna Xavier',
      bio: settings.bio ?? '',
      about_photo_url: settings.about_photo_url ?? '',
      whatsapp_number: settings.whatsapp_number ?? '',
      instagram_url: settings.instagram_url ?? '',
      tiktok_url: settings.tiktok_url ?? '',
    })
  }, [settings])

  const handlePortraitChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setSaveError('')
    setUploadingPortrait(true)
    try {
      const publicUrl = await uploadAboutPhoto(file, form.about_photo_url)
      const nextForm = { ...form, about_photo_url: publicUrl }
      setForm(nextForm)

      const updated = await saveSiteSettings(nextForm)
      onSaved?.(updated)
      onNotify?.('Foto da seção "Sobre" atualizada.')
    } catch (err) {
      const message = err?.message || 'Erro ao enviar a foto de perfil.'
      console.error('[SiteSettingsForm] Erro no upload do retrato:', err)
      setSaveError(message)
      onNotify?.(message, 'error')
    } finally {
      setUploadingPortrait(false)
    }
  }

  const handleRemovePortrait = async () => {
    const nextForm = { ...form, about_photo_url: '' }
    setForm(nextForm)
    setSaveError('')
    setSaving(true)
    try {
      const updated = await saveSiteSettings(nextForm)
      onSaved?.(updated)
      onNotify?.('Foto de perfil removida.')
    } catch (err) {
      const message = err?.message || 'Erro ao remover a foto.'
      console.error('[SiteSettingsForm] Erro ao remover retrato:', err)
      setSaveError(message)
      onNotify?.(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaveError('')
    setSaving(true)
    try {
      const updated = await saveSiteSettings(form)
      setForm((prev) => ({
        ...prev,
        id: updated.id ?? prev.id,
      }))
      onSaved?.(updated)
      onNotify?.('Configurações do site salvas com sucesso.')
    } catch (err) {
      const message = err?.message || 'Erro ao salvar configurações no Supabase.'
      console.error('[SiteSettingsForm] Erro ao salvar site_settings:', err)
      setSaveError(message)
      onNotify?.(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <div>
        <h2 className="font-serif text-3xl font-light text-[#181715]">
          Configurações do Site
        </h2>
        <p className="mt-1 text-xs text-[#5C5954]">
          Gerencie o perfil, a foto da seção Sobre e os links de contato exibidos no portfólio.
        </p>
      </div>

      {saveError && (
        <div
          role="alert"
          className="border border-[#9E3B2B]/35 bg-[#F7E5E1] px-4 py-3.5 text-xs leading-relaxed text-[#9E3B2B]"
        >
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em]">
            Erro ao salvar no Supabase
          </p>
          <p>{saveError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="space-y-6 border border-[#E8E6E1] bg-[#FFFFFF] p-6 sm:p-8">
          <div className="border-b border-[#E8E6E1] pb-6">
            <label className="mb-3 block font-sans text-[10px] uppercase tracking-[0.22em] text-[#5C5954]">
              Foto da Fotógrafa — Seção Sobre
            </label>

            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex aspect-[3/4] w-28 shrink-0 items-center justify-center overflow-hidden border border-[#E8E6E1] bg-[#EFECE7]">
                {form.about_photo_url ? (
                  <img
                    src={form.about_photo_url}
                    alt="Retrato da fotógrafa"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-serif text-xl italic text-[#5C5954]">
                    BX
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-[#5C5954]">
                  Envie um retrato exclusivo da Bruna (sem marca d’água). Essa
                  imagem aparece apenas na seção <strong>Sobre</strong>.
                </p>

                <input
                  ref={portraitInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePortraitChange}
                />

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={uploadingPortrait || saving}
                    onClick={() => portraitInputRef.current?.click()}
                    className="cursor-pointer border border-[#181715] px-4 py-2 font-sans text-[10px] uppercase tracking-[0.22em] text-[#181715] transition-colors hover:bg-[#181715] hover:text-[#FAF9F7] disabled:opacity-50"
                  >
                    {uploadingPortrait
                      ? 'Enviando...'
                      : form.about_photo_url
                        ? 'Trocar Foto'
                        : 'Enviar Foto'}
                  </button>

                  {form.about_photo_url && (
                    <button
                      type="button"
                      disabled={uploadingPortrait || saving}
                      onClick={handleRemovePortrait}
                      className="cursor-pointer font-sans text-[10px] uppercase tracking-[0.2em] text-[#9E3B2B]/80 transition-colors hover:text-[#9E3B2B] disabled:opacity-50"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block font-sans text-[10px] uppercase tracking-[0.22em] text-[#5C5954]">
              Nome da Fotógrafa
            </label>
            <input
              type="text"
              required
              value={form.photographer_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, photographer_name: e.target.value }))
              }
              className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-4 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block font-sans text-[10px] uppercase tracking-[0.22em] text-[#5C5954]">
              Bio — Sobre a Bruna
            </label>
            <textarea
              rows={5}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Conte sua história, seu olhar fotográfico e como funciona a experiência dos ensaios..."
              className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-4 py-3 text-sm leading-relaxed text-[#181715] focus:border-[#181715] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block font-sans text-[10px] uppercase tracking-[0.22em] text-[#5C5954]">
              Número do WhatsApp (com DDD)
            </label>
            <input
              type="text"
              value={form.whatsapp_number}
              onChange={(e) =>
                setForm((f) => ({ ...f, whatsapp_number: e.target.value }))
              }
              placeholder="5548999999999"
              className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-4 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block font-sans text-[10px] uppercase tracking-[0.22em] text-[#5C5954]">
                Instagram (URL ou @usuario)
              </label>
              <input
                type="text"
                value={form.instagram_url}
                onChange={(e) =>
                  setForm((f) => ({ ...f, instagram_url: e.target.value }))
                }
                placeholder="https://instagram.com/brunaxavierfotografa"
                className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-4 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block font-sans text-[10px] uppercase tracking-[0.22em] text-[#5C5954]">
                TikTok (URL ou @usuario)
              </label>
              <input
                type="text"
                value={form.tiktok_url}
                onChange={(e) =>
                  setForm((f) => ({ ...f, tiktok_url: e.target.value }))
                }
                placeholder="https://tiktok.com/@brunaxavier"
                className="w-full border border-[#E8E6E1] bg-[#FAF9F7] px-4 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
              />
            </div>
          </div>
        </section>

        <div className="sticky bottom-4 z-10 flex justify-end">
          <button
            type="submit"
            disabled={saving || uploadingPortrait}
            className="cursor-pointer border border-[#181715] bg-[#181715] px-8 py-3.5 font-sans text-[10px] uppercase tracking-[0.25em] text-[#FAF9F7] shadow-lg transition-colors hover:bg-[#4A4742] disabled:opacity-50"
          >
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </div>
      </form>
    </div>
  )
}