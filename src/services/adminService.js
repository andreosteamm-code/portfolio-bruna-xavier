import imageCompression from 'browser-image-compression'
import { supabase, isSupabaseConfigured, PORTFOLIO_BUCKET } from '../lib/supabase'
import { formatTitleFromFilename, slugify } from '../utils/formatters'
import { saveSiteSettings } from './portfolioService'

export { saveSiteSettings }

const MAX_RAW_FILE_SIZE_BYTES = 25 * 1024 * 1024
const MAX_COMPRESSED_BYTES = 15 * 1024 * 1024
const MAIN_MAX_DIMENSION = 1600
const MAIN_WEBP_QUALITY = 0.82
const THUMB_MAX_DIMENSION = 800
const THUMB_WEBP_QUALITY = 0.82
const WATERMARK_TEXT = 'BRUNA XAVIER'
const MAX_HOME_SHOWCASE_PER_CATEGORY = 4

function ensureClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Cliente Supabase não configurado. Verifique o arquivo .env.')
  }
  return supabase
}

function generateUniqueId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().slice(0, 12)
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function extractStoragePath(urlOrPath) {
  if (!urlOrPath) return null
  if (!/^https?:\/\//i.test(urlOrPath)) {
    return urlOrPath.replace(/^\/+/, '')
  }

  const marker = `/storage/v1/object/public/${PORTFOLIO_BUCKET}/`
  const idx = urlOrPath.indexOf(marker)
  if (idx === -1) return null

  const encodedPath = urlOrPath.slice(idx + marker.length).split('?')[0]
  return decodeURIComponent(encodedPath)
}

function loadImageFromBlob(blob) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Não foi possível decodificar a imagem para aplicar a marca d’água.'))
    }
    img.src = objectUrl
  })
}

function measureSpacedText(ctx, text, tracking) {
  const chars = Array.from(text)
  if (chars.length === 0) return 0
  let total = 0
  for (let i = 0; i < chars.length; i++) {
    total += ctx.measureText(chars[i]).width
    if (i < chars.length - 1) total += tracking
  }
  return total
}

function drawSpacedText(ctx, text, x, y, tracking, align = 'left') {
  const chars = Array.from(text)
  if (chars.length === 0) return

  const totalWidth = measureSpacedText(ctx, text, tracking)
  let cursorX = x
  if (align === 'right') cursorX = x - totalWidth
  if (align === 'center') cursorX = x - totalWidth / 2

  ctx.textAlign = 'left'
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y)
    cursorX += ctx.measureText(chars[i]).width + tracking
  }
}

async function bakeWatermarkWebp(resizedBlob, mode = 'corner') {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready
    } catch {
      // Prossegue com a fonte fallback
    }
  }

  const img = await loadImageFromBlob(resizedBlob)
  const width = img.naturalWidth || img.width
  const height = img.naturalHeight || img.height

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  ctx.drawImage(img, 0, 0, width, height)

  const minDim = Math.min(width, height)

  ctx.save()
  ctx.globalAlpha = 0.22
  ctx.fillStyle = '#FFFFFF'

  if (mode === 'diagonal') {
    const fontSize = Math.max(15, Math.round(minDim * 0.028))
    const tracking = fontSize * 0.42
    ctx.font = `300 ${fontSize}px "Montserrat", "Helvetica Neue", Arial, sans-serif`
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(20, 15, 12, 0.78)'
    ctx.shadowBlur = Math.max(3, Math.round(fontSize * 0.28))
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = Math.max(1, Math.round(fontSize * 0.06))

    const textW = measureSpacedText(ctx, WATERMARK_TEXT, tracking)
    const stepX = textW + fontSize * 6.5
    const stepY = fontSize * 7.2
    const diagRadius = Math.hypot(width, height) * 0.68

    ctx.translate(width / 2, height / 2)
    ctx.rotate((-26 * Math.PI) / 180)

    let rowIndex = 0
    for (let y = -diagRadius; y <= diagRadius; y += stepY) {
      const rowOffset = rowIndex % 2 === 0 ? 0 : stepX * 0.5
      for (let x = -diagRadius; x <= diagRadius; x += stepX) {
        drawSpacedText(ctx, WATERMARK_TEXT, x + rowOffset, y, tracking, 'center')
      }
      rowIndex += 1
    }
  } else {
    const fontSize = Math.max(13, Math.round(minDim * 0.024))
    const tracking = fontSize * 0.38
    const marginX = Math.max(20, Math.round(width * 0.04))
    const marginY = Math.max(18, Math.round(height * 0.036))

    ctx.font = `300 ${fontSize}px "Montserrat", "Helvetica Neue", Arial, sans-serif`
    ctx.textBaseline = 'bottom'
    ctx.shadowColor = 'rgba(20, 15, 12, 0.85)'
    ctx.shadowBlur = Math.max(3, Math.round(fontSize * 0.3))
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = Math.max(1, Math.round(fontSize * 0.07))

    drawSpacedText(
      ctx,
      WATERMARK_TEXT,
      width - marginX,
      height - marginY,
      tracking,
      'right'
    )
  }

  ctx.restore()

  const webpBlob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Falha ao gerar imagem WebP com marca d’água.'))
      },
      'image/webp',
      MAIN_WEBP_QUALITY
    )
  })

  if (webpBlob.type !== 'image/webp') {
    return imageCompression(webpBlob, {
      maxWidthOrHeight: MAIN_MAX_DIMENSION,
      maxSizeMB: 2.5,
      initialQuality: MAIN_WEBP_QUALITY,
      fileType: 'image/webp',
      useWebWorker: true,
    })
  }

  return webpBlob
}

export async function uploadOptimizedPhoto({
  file,
  category,
  displayOrder,
  isCover = false,
  watermarkMode = 'corner',
  onProgress,
}) {
  const client = ensureClient()

  if (!file || !file.type || !file.type.startsWith('image/')) {
    throw new Error('Arquivo inválido. Envie apenas imagens (JPG, PNG, WebP ou AVIF).')
  }

  if (file.size > MAX_RAW_FILE_SIZE_BYTES) {
    throw new Error('A imagem excede o limite de 25 MB antes da otimização.')
  }

  onProgress?.(8, 'Redimensionando foto principal (máx. 1600px)...')

  const resizedMain = await imageCompression(file, {
    maxWidthOrHeight: MAIN_MAX_DIMENSION,
    maxSizeMB: 3,
    initialQuality: 0.92,
    useWebWorker: true,
    onProgress: (p) => {
      onProgress?.(8 + Math.round(p * 0.24), 'Redimensionando foto principal...')
    },
  })

  onProgress?.(35, 'Aplicando marca d’água editorial (WebP)...')

  const mainWebp = await bakeWatermarkWebp(resizedMain, watermarkMode)

  if (mainWebp.size > MAX_COMPRESSED_BYTES) {
    throw new Error('A imagem comprimida ultrapassou o limite de 15 MB do Storage.')
  }

  onProgress?.(52, 'Gerando miniatura nítida (WebP 800px)...')

  const thumbWebp = await imageCompression(resizedMain, {
    maxWidthOrHeight: THUMB_MAX_DIMENSION,
    maxSizeMB: 0.45,
    initialQuality: THUMB_WEBP_QUALITY,
    fileType: 'image/webp',
    useWebWorker: true,
    onProgress: (p) => {
      onProgress?.(52 + Math.round(p * 0.14), 'Gerando miniatura (WebP 800px)...')
    },
  })

  const uid = generateUniqueId()
  const timestamp = Date.now()
  const folder = slugify(category.slug || category.name) || 'geral'
  const mainPath = `${folder}/${timestamp}-${uid}.webp`
  const thumbPath = `${folder}/thumbs/${timestamp}-${uid}-thumb.webp`

  onProgress?.(70, 'Enviando foto principal...')

  const { error: mainUploadError } = await client.storage
    .from(PORTFOLIO_BUCKET)
    .upload(mainPath, mainWebp, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    })

  if (mainUploadError) throw mainUploadError

  onProgress?.(85, 'Enviando miniatura...')

  const { error: thumbUploadError } = await client.storage
    .from(PORTFOLIO_BUCKET)
    .upload(thumbPath, thumbWebp, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    })

  if (thumbUploadError) {
    await client.storage.from(PORTFOLIO_BUCKET).remove([mainPath])
    throw thumbUploadError
  }

  const { data: mainPublic } = client.storage.from(PORTFOLIO_BUCKET).getPublicUrl(mainPath)
  const { data: thumbPublic } = client.storage.from(PORTFOLIO_BUCKET).getPublicUrl(thumbPath)

  onProgress?.(94, 'Salvando no portfólio...')

  const { data: inserted, error: insertError } = await client
    .from('photos')
    .insert({
      category_id: category.id,
      title: formatTitleFromFilename(file.name),
      url: mainPublic.publicUrl,
      thumb_url: thumbPublic.publicUrl,
      display_order: displayOrder,
      is_cover: isCover,
    })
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
    .single()

  if (insertError) {
    await client.storage.from(PORTFOLIO_BUCKET).remove([mainPath, thumbPath])
    throw insertError
  }

  onProgress?.(100, 'Concluído')
  return inserted
}

export async function uploadAboutPhoto(file, previousUrl = '') {
  const client = ensureClient()

  if (!file || !file.type || !file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG, WebP ou AVIF).')
  }

  if (file.size > MAX_RAW_FILE_SIZE_BYTES) {
    throw new Error('A imagem excede o limite de 25 MB.')
  }

  const compressed = await imageCompression(file, {
    maxWidthOrHeight: 1400,
    maxSizeMB: 2.0,
    initialQuality: 0.86,
    fileType: 'image/webp',
    useWebWorker: true,
  })

  const uid = generateUniqueId()
  const path = `about/portrait-${Date.now()}-${uid}.webp`

  const { error: uploadError } = await client.storage
    .from(PORTFOLIO_BUCKET)
    .upload(path, compressed, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    })

  if (uploadError) throw uploadError

  const { data: publicData } = client.storage.from(PORTFOLIO_BUCKET).getPublicUrl(path)

  const oldPath = extractStoragePath(previousUrl)
  if (oldPath && oldPath.startsWith('about/')) {
    await client.storage.from(PORTFOLIO_BUCKET).remove([oldPath])
  }

  return publicData.publicUrl
}

export async function updatePhotosOrder(orderedPhotos) {
  const client = ensureClient()

  const updates = orderedPhotos.map((photo, index) =>
    client
      .from('photos')
      .update({ display_order: index + 1 })
      .eq('id', photo.id)
  )

  const results = await Promise.all(updates)
  const failed = results.find((res) => res.error)
  if (failed?.error) throw failed.error
}

export async function setCoverPhoto(photoId, categoryId) {
  const client = ensureClient()

  const { error: resetError } = await client
    .from('photos')
    .update({ is_cover: false })
    .eq('category_id', categoryId)
    .neq('id', photoId)

  if (resetError) throw resetError

  const { error: setError } = await client
    .from('photos')
    .update({ is_cover: true, show_on_home: true })
    .eq('id', photoId)

  if (setError) throw setError

  const { data: showcasePhotos, error: listError } = await client
    .from('photos')
    .select('id, is_cover, display_order, created_at')
    .eq('category_id', categoryId)
    .eq('show_on_home', true)
    .order('is_cover', { ascending: false })
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (listError) throw listError

  let demotedIds = []
  if (showcasePhotos && showcasePhotos.length > MAX_HOME_SHOWCASE_PER_CATEGORY) {
    const nonCovers = showcasePhotos.filter((p) => p.id !== photoId && !p.is_cover)
    demotedIds = nonCovers
      .slice(MAX_HOME_SHOWCASE_PER_CATEGORY - 1)
      .map((p) => p.id)

    if (demotedIds.length > 0) {
      const { error: demoteError } = await client
        .from('photos')
        .update({ show_on_home: false })
        .in('id', demotedIds)

      if (demoteError) throw demoteError
    }
  }

  return { coverId: photoId, demotedIds }
}

export async function togglePhotoHomeShowcase(photoId, categoryId, nextValue) {
  const client = ensureClient()
  const desired = Boolean(nextValue)

  const { data: currentPhoto, error: fetchError } = await client
    .from('photos')
    .select('id, category_id, is_cover, show_on_home')
    .eq('id', photoId)
    .single()

  if (fetchError) throw fetchError

  if (!desired && currentPhoto.is_cover) {
    throw new Error(
      'A foto de capa é exibida automaticamente em 1º lugar na vitrine da Home. Defina outra capa antes de removê-la.'
    )
  }

  if (desired) {
    const { data: activeShowcase, error: countError } = await client
      .from('photos')
      .select('id')
      .eq('category_id', categoryId)
      .eq('show_on_home', true)
      .neq('id', photoId)

    if (countError) throw countError

    if ((activeShowcase?.length || 0) >= MAX_HOME_SHOWCASE_PER_CATEGORY) {
      throw new Error(
        'Limite de 4 fotos na vitrine desta categoria. Desmarque uma antes de escolher outra.'
      )
    }
  }

  const { data, error } = await client
    .from('photos')
    .update({ show_on_home: desired })
    .eq('id', photoId)
    .select('id, is_cover, show_on_home')
    .single()

  if (error) throw error
  return data
}

export async function updatePhotoTitle(photoId, title) {
  const client = ensureClient()

  const { data, error } = await client
    .from('photos')
    .update({ title: title.trim() })
    .eq('id', photoId)
    .select('id, title')
    .single()

  if (error) throw error
  return data
}

export async function deletePhoto(photo) {
  const client = ensureClient()

  const pathsToRemove = Array.from(
    new Set([extractStoragePath(photo.url), extractStoragePath(photo.thumb_url)].filter(Boolean))
  )

  if (pathsToRemove.length > 0) {
    const { error: storageError } = await client.storage
      .from(PORTFOLIO_BUCKET)
      .remove(pathsToRemove)
    if (storageError) throw storageError
  }

  const { error: dbError } = await client.from('photos').delete().eq('id', photo.id)
  if (dbError) throw dbError
}

export async function createCategory({ name, slug, display_order }) {
  const client = ensureClient()
  const cleanName = name.trim()
  const cleanSlug = slugify(slug || cleanName)

  if (!cleanName || !cleanSlug) {
    throw new Error('Informe um nome válido para a categoria.')
  }

  const { data, error } = await client
    .from('categories')
    .insert({
      name: cleanName,
      slug: cleanSlug,
      display_order: Number(display_order) || 0,
    })
    .select('id, name, slug, display_order, created_at')
    .single()

  if (error) throw error
  return data
}

export async function updateCategory(id, { name, slug, display_order }) {
  const client = ensureClient()
  const cleanName = name.trim()
  const cleanSlug = slugify(slug || cleanName)

  if (!cleanName || !cleanSlug) {
    throw new Error('Nome e slug não podem ficar vazios.')
  }

  const { data, error } = await client
    .from('categories')
    .update({
      name: cleanName,
      slug: cleanSlug,
      display_order: Number(display_order) || 0,
    })
    .eq('id', id)
    .select('id, name, slug, display_order, created_at')
    .single()

  if (error) throw error
  return data
}

export async function deleteCategory(id) {
  const client = ensureClient()

  const { data: photos } = await client
    .from('photos')
    .select('url, thumb_url')
    .eq('category_id', id)

  if (photos && photos.length > 0) {
    const paths = Array.from(
      new Set(
        photos
          .flatMap((p) => [extractStoragePath(p.url), extractStoragePath(p.thumb_url)])
          .filter(Boolean)
      )
    )
    if (paths.length > 0) {
      await client.storage.from(PORTFOLIO_BUCKET).remove(paths)
    }
  }

  const { error } = await client.from('categories').delete().eq('id', id)
  if (error) throw error
}

// --- Moderação de Depoimentos ---

export async function getAllTestimonials() {
  const client = ensureClient()

  const { data, error } = await client
    .from('testimonials')
    .select('*')
    .order('is_approved', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function toggleTestimonialApproval(id, isApproved) {
  const client = ensureClient()

  const { data, error } = await client
    .from('testimonials')
    .update({ is_approved: Boolean(isApproved) })
    .eq('id', id)
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function updateTestimonial(id, { author_name, context, quote }) {
  const client = ensureClient()

  const { data, error } = await client
    .from('testimonials')
    .update({
      author_name: String(author_name || '').trim().slice(0, 60),
      context: String(context || 'Outro').trim().slice(0, 60),
      quote: String(quote || '').trim().slice(0, 400),
    })
    .eq('id', id)
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function deleteTestimonial(id) {
  const client = ensureClient()

  const { error } = await client.from('testimonials').delete().eq('id', id)
  if (error) throw error
  return true
}