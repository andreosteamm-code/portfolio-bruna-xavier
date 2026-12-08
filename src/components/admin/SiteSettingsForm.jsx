import { useState, useEffect, useRef } from 'react'
import { saveSiteSettings } from '../../services/portfolioService'
import { uploadAboutPhoto } from '../../services/adminService'
import {
  DEFAULT_TUNNEL_TEXTS,
  DEFAULT_ABOUT_PILLARS,
  mergeTunnelTexts,
  mergeAboutPillars,
} from '../../utils/editorialDefaults'

function buildInitialPillars(raw) {
  return mergeAboutPillars(raw).map(({ title, description }) => ({
    title,
    description,
  }))
}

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
    tunnel_texts: mergeTunnelTexts(null),
    about_pillars: buildInitialPillars(null),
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
      tunnel_texts: mergeTunnelTexts(settings.tunnel_texts),
      about_pillars: buildInitialPillars(settings.about_pillars),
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
      onNotify?.('Foto da seção "Sobre a Bruna" atualizada.')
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

  const updateChapterField = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      tunnel_texts: {
        ...prev.tunnel_texts,
        chapters: prev.tunnel_texts.chapters.map((ch, i) =>
          i === index ? { ...ch, [field]: value } : ch
        ),
      },
    }))
  }

  const updatePillarField = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      about_pillars: prev.about_pillars.map((pillar, i) =>
        i === index ? { ...pillar, [field]: value } : pillar
      ),
    }))
  }

  const resetTunnelDefaults = () => {
    setForm((prev) => ({
      ...prev,
      tunnel_texts: mergeTunnelTexts(DEFAULT_TUNNEL_TEXTS),
    }))
  }

  const resetPillarsDefaults = () => {
    setForm((prev) => ({
      ...prev,
      about_pillars: buildInitialPillars(DEFAULT_ABOUT_PILLARS),
    }))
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
        tunnel_texts: mergeTunnelTexts(updated.tunnel_texts),
        about_pillars: buildInitialPillars(updated.about_pillars),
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
        <h2 className="font-serif font-light text-3xl text-[#3D2E27]">
          Configurações do Site
        </h2>
        <p className="mt-1 text-xs text-[#5A463B]">
          Edite perfil, contatos, frases do Túnel 3D e os 3 pilares do Sobre a
          Bruna em um único lugar.
        </p>
      </div>

      {saveError && (
        <div
          role="alert"
          className="border border-[#9E3B2B]/35 bg-[#F7E5E1] px-4 py-3.5 text-xs text-[#9E3B2B] leading-relaxed"
        >
          <p className="font-semibold uppercase tracking-[0.16em] text-[10px] mb-1">
            Erro ao salvar no Supabase
          </p>
          <p>{saveError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* BLOCO 1: Perfil, Retrato e Contatos */}
        <section className="bg-[#FDFBF7] border border-[#3D2E27]/12 p-6 sm:p-8 space-y-6">
          <div className="pb-6 border-b border-[#3D2E27]/10">
            <label className="block font-sans text-[10px] tracking-[0.22em] uppercase text-[#5A463B] mb-3">
              Foto da Fotógrafa — Seção Sobre a Bruna
            </label>

            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="w-28 aspect-[3/4] shrink-0 overflow-hidden border border-[#3D2E27]/15 bg-[#EFE4D6] flex items-center justify-center">
                {form.about_photo_url ? (
                  <img
                    src={form.about_photo_url}
                    alt="Retrato da fotógrafa"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-serif italic text-xl text-[#7D675B]">
                    BX
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <p className="text-xs text-[#5A463B] leading-relaxed">
                  Envie um retrato exclusivo da Bruna (sem marca d’água). Essa
                  imagem aparece apenas na seção <strong>Sobre</strong>, sem
                  repetir fotos de clientes.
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
                    className="cursor-pointer border border-[#3D2E27] px-4 py-2 font-sans text-[10px] tracking-[0.22em] uppercase text-[#3D2E27] hover:bg-[#3D2E27] hover:text-[#FDFBF7] disabled:opacity-50 transition-colors"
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
                      className="cursor-pointer font-sans text-[10px] tracking-[0.2em] uppercase text-[#9E3B2B]/80 hover:text-[#9E3B2B] disabled:opacity-50 transition-colors"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block font-sans text-[10px] tracking-[0.22em] uppercase text-[#5A463B] mb-2">
              Nome da Fotógrafa
            </label>
            <input
              type="text"
              required
              value={form.photographer_name}
              onChange={(e) =>
                setForm((f) => ({ ...f, photographer_name: e.target.value }))
              }
              className="w-full bg-[#FAF5EE] border border-[#3D2E27]/20 px-4 py-2.5 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
            />
          </div>

          <div>
            <label className="block font-sans text-[10px] tracking-[0.22em] uppercase text-[#5A463B] mb-2">
              Bio — Sobre a Bruna
            </label>
            <textarea
              rows={5}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Conte sua história, seu olhar fotográfico e como funciona a experiência dos ensaios..."
              className="w-full bg-[#FAF5EE] border border-[#3D2E27]/20 px-4 py-3 text-sm text-[#3D2E27] leading-relaxed focus:outline-none focus:border-[#3D2E27]"
            />
          </div>

          <div>
            <label className="block font-sans text-[10px] tracking-[0.22em] uppercase text-[#5A463B] mb-2">
              Número do WhatsApp (com DDD)
            </label>
            <input
              type="text"
              value={form.whatsapp_number}
              onChange={(e) =>
                setForm((f) => ({ ...f, whatsapp_number: e.target.value }))
              }
              placeholder="5548999999999"
              className="w-full bg-[#FAF5EE] border border-[#3D2E27]/20 px-4 py-2.5 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-sans text-[10px] tracking-[0.22em] uppercase text-[#5A463B] mb-2">
                Instagram (URL ou @usuario)
              </label>
              <input
                type="text"
                value={form.instagram_url}
                onChange={(e) =>
                  setForm((f) => ({ ...f, instagram_url: e.target.value }))
                }
                placeholder="https://instagram.com/brunaxavierfotografa"
                className="w-full bg-[#FAF5EE] border border-[#3D2E27]/20 px-4 py-2.5 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
              />
            </div>

            <div>
              <label className="block font-sans text-[10px] tracking-[0.22em] uppercase text-[#5A463B] mb-2">
                TikTok (URL ou @usuario)
              </label>
              <input
                type="text"
                value={form.tiktok_url}
                onChange={(e) =>
                  setForm((f) => ({ ...f, tiktok_url: e.target.value }))
                }
                placeholder="https://tiktok.com/@brunaxavier"
                className="w-full bg-[#FAF5EE] border border-[#3D2E27]/20 px-4 py-2.5 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
              />
            </div>
          </div>
        </section>

        {/* BLOCO 2: Textos do Túnel 3D (site_settings.tunnel_texts) */}
        <section className="bg-[#FDFBF7] border border-[#3D2E27]/12 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#3D2E27]/10">
            <div>
              <h3 className="font-serif font-light text-2xl text-[#3D2E27]">
                Textos do Túnel 3D
              </h3>
              <p className="mt-0.5 text-xs text-[#5A463B]">
                Frases exibidas durante o scroll na sala escura inicial.
              </p>
            </div>
            <button
              type="button"
              onClick={resetTunnelDefaults}
              className="cursor-pointer font-sans text-[9.5px] tracking-[0.2em] uppercase text-[#7D675B] hover:text-[#3D2E27] transition-colors"
            >
              Restaurar padrão
            </button>
          </div>

          <div className="p-4 sm:p-5 bg-[#FAF5EE]/70 border border-[#3D2E27]/10 space-y-4">
            <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-[#3D2E27]">
              Abertura Inicial
            </p>

            <div>
              <label className="block font-sans text-[10px] tracking-[0.2em] uppercase text-[#5A463B] mb-1.5">
                Título Principal
              </label>
              <input
                type="text"
                value={form.tunnel_texts.introTitle}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    tunnel_texts: {
                      ...prev.tunnel_texts,
                      introTitle: e.target.value,
                    },
                  }))
                }
                className="w-full bg-[#FDFBF7] border border-[#3D2E27]/20 px-3.5 py-2.5 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
              />
            </div>

            <div>
              <label className="block font-sans text-[10px] tracking-[0.2em] uppercase text-[#5A463B] mb-1.5">
                Subtítulo
              </label>
              <input
                type="text"
                value={form.tunnel_texts.introSubtitle}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    tunnel_texts: {
                      ...prev.tunnel_texts,
                      introSubtitle: e.target.value,
                    },
                  }))
                }
                className="w-full bg-[#FDFBF7] border border-[#3D2E27]/20 px-3.5 py-2.5 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
              />
            </div>
          </div>

          <div className="space-y-4">
            {form.tunnel_texts.chapters.map((chapter, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 bg-[#FAF5EE]/70 border border-[#3D2E27]/10 space-y-3.5"
              >
                <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-[#3D2E27]">
                  Capítulo {String(idx + 1).padStart(2, '0')}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-sans text-[10px] tracking-[0.2em] uppercase text-[#5A463B] mb-1.5">
                      Rótulo (ex: 01 — A DIREÇÃO)
                    </label>
                    <input
                      type="text"
                      value={chapter.label}
                      onChange={(e) =>
                        updateChapterField(idx, 'label', e.target.value)
                      }
                      className="w-full bg-[#FDFBF7] border border-[#3D2E27]/20 px-3.5 py-2 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
                    />
                  </div>

                  <div>
                    <label className="block font-sans text-[10px] tracking-[0.2em] uppercase text-[#5A463B] mb-1.5">
                      Título
                    </label>
                    <input
                      type="text"
                      value={chapter.title}
                      onChange={(e) =>
                        updateChapterField(idx, 'title', e.target.value)
                      }
                      className="w-full bg-[#FDFBF7] border border-[#3D2E27]/20 px-3.5 py-2 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-sans text-[10px] tracking-[0.2em] uppercase text-[#5A463B] mb-1.5">
                    Descrição
                  </label>
                  <textarea
                    rows={2}
                    value={chapter.description}
                    onChange={(e) =>
                      updateChapterField(idx, 'description', e.target.value)
                    }
                    className="w-full bg-[#FDFBF7] border border-[#3D2E27]/20 px-3.5 py-2 text-sm text-[#3D2E27] leading-relaxed focus:outline-none focus:border-[#3D2E27]"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* BLOCO 3: Pilares do Sobre a Bruna (site_settings.about_pillars) */}
        <section className="bg-[#FDFBF7] border border-[#3D2E27]/12 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#3D2E27]/10">
            <div>
              <h3 className="font-serif font-light text-2xl text-[#3D2E27]">
                Pilares do Sobre a Bruna
              </h3>
              <p className="mt-0.5 text-xs text-[#5A463B]">
                Os 3 diferenciais exibidos em linhas finas na seção Sobre.
              </p>
            </div>
            <button
              type="button"
              onClick={resetPillarsDefaults}
              className="cursor-pointer font-sans text-[9.5px] tracking-[0.2em] uppercase text-[#7D675B] hover:text-[#3D2E27] transition-colors"
            >
              Restaurar padrão
            </button>
          </div>

          <div className="space-y-4">
            {form.about_pillars.map((pillar, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 bg-[#FAF5EE]/70 border border-[#3D2E27]/10 space-y-3.5"
              >
                <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-[#3D2E27]">
                  Pilar {String(idx + 1).padStart(2, '0')}
                </p>

                <div>
                  <label className="block font-sans text-[10px] tracking-[0.2em] uppercase text-[#5A463B] mb-1.5">
                    Título do Pilar
                  </label>
                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) =>
                      updatePillarField(idx, 'title', e.target.value)
                    }
                    className="w-full bg-[#FDFBF7] border border-[#3D2E27]/20 px-3.5 py-2 text-sm text-[#3D2E27] focus:outline-none focus:border-[#3D2E27]"
                  />
                </div>

                <div>
                  <label className="block font-sans text-[10px] tracking-[0.2em] uppercase text-[#5A463B] mb-1.5">
                    Descrição
                  </label>
                  <textarea
                    rows={2}
                    value={pillar.description}
                    onChange={(e) =>
                      updatePillarField(idx, 'description', e.target.value)
                    }
                    className="w-full bg-[#FDFBF7] border border-[#3D2E27]/20 px-3.5 py-2 text-sm text-[#3D2E27] leading-relaxed focus:outline-none focus:border-[#3D2E27]"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="sticky bottom-4 z-10 flex justify-end">
          <button
            type="submit"
            disabled={saving || uploadingPortrait}
            className="cursor-pointer border border-[#3D2E27] bg-[#3D2E27] text-[#FDFBF7] px-8 py-3.5 font-sans text-[10px] tracking-[0.25em] uppercase shadow-lg hover:bg-[#5A463B] disabled:opacity-50 transition-colors"
          >
            {saving ? 'Salvando...' : 'Salvar Todas as Configurações'}
          </button>
        </div>
      </form>
    </div>
  )
}