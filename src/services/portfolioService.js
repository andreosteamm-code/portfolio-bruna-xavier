import { supabase, isSupabaseConfigured } from '../lib/supabase'

export async function getPortfolioData() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      categories: [],
      photos: [],
      settings: null,
      testimonials: [],
    }
  }

  const [categoriesRes, photosRes, settingsRes, testimonialsRes] =
    await Promise.allSettled([
      supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true }),
      supabase
        .from('photos')
        .select(
          `
            id,
            category_id,
            album_id,
            title,
            url,
            thumb_url,
            display_order,
            is_cover,
            show_on_home,
            created_at,
            category:categories ( id, name, slug, display_order )
          `
        )
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase.from('site_settings').select('*').limit(1).maybeSingle(),
      supabase
        .from('testimonials')
        .select('id, author_name, context, quote, created_at')
        .eq('is_approved', true)
        .order('created_at', { ascending: false }),
    ])

  const categories =
    categoriesRes.status === 'fulfilled' && !categoriesRes.value.error
      ? categoriesRes.value.data || []
      : []

  const photos =
    photosRes.status === 'fulfilled' && !photosRes.value.error
      ? photosRes.value.data || []
      : []

  const settings =
    settingsRes.status === 'fulfilled' && !settingsRes.value.error
      ? settingsRes.value.data || null
      : null

  const testimonials =
    testimonialsRes.status === 'fulfilled' && !testimonialsRes.value.error
      ? testimonialsRes.value.data || []
      : []

  return {
    categories,
    photos,
    settings,
    testimonials,
  }
}

export async function saveSiteSettings(idOrPayload, maybePayload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Cliente Supabase não configurado. Verifique o arquivo .env.')
  }

  const hasSeparateId =
    typeof idOrPayload === 'string' || typeof idOrPayload === 'number'
  const rawPayload = hasSeparateId ? maybePayload || {} : idOrPayload || {}
  const { id: payloadId, created_at, updated_at, ...fields } = rawPayload
  const targetId = hasSeparateId ? idOrPayload : payloadId

  if (targetId) {
    const { data, error } = await supabase
      .from('site_settings')
      .update(fields)
      .eq('id', targetId)
      .select('*')
      .single()

    if (error) throw error
    return data
  }

  const { data: existing } = await supabase
    .from('site_settings')
    .select('id')
    .limit(1)
    .maybeSingle()

  if (existing?.id) {
    const { data, error } = await supabase
      .from('site_settings')
      .update(fields)
      .eq('id', existing.id)
      .select('*')
      .single()

    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('site_settings')
    .insert([fields])
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function getPublicCategories() {
  if (!isSupabaseConfigured || !supabase) return []

  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, display_order')
    .order('display_order', { ascending: true })

  if (error) return []
  return data || []
}

export async function submitTestimonial({ author_name, context, quote }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Serviço temporariamente indisponível.')
  }

  const payload = {
    author_name: String(author_name || '').trim().slice(0, 60),
    context: String(context || 'Outro').trim().slice(0, 60),
    quote: String(quote || '').trim().slice(0, 400),
    is_approved: false,
  }

  if (!payload.author_name || !payload.quote) {
    throw new Error('Preencha seu nome e seu depoimento.')
  }

  // Sem .select() após insert: usuários anônimos só têm SELECT em is_approved = true
  const { error } = await supabase.from('testimonials').insert([payload])

  if (error) {
    throw new Error(error.message || 'Erro ao enviar depoimento.')
  }

  return { ok: true }
}