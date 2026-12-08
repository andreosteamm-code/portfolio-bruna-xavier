export function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function buildWhatsAppUrl(rawNumber, message) {
  const digits = String(rawNumber || '').replace(/\D/g, '')
  const encodedMsg = message ? `?text=${encodeURIComponent(message)}` : ''

  if (!digits) {
    return `https://wa.me/${encodedMsg}`
  }

  const fullNumber = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits
  return `https://wa.me/${fullNumber}${encodedMsg}`
}

export function normalizeSocialUrl(value, basePrefix) {
  const trimmed = String(value || '').trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('@')) {
    return `${basePrefix}${trimmed.slice(1)}`
  }
  if (trimmed.includes('.')) {
    return `https://${trimmed}`
  }
  return `${basePrefix}${trimmed}`
}

export function formatTitleFromFilename(filename) {
  const withoutExt = String(filename || 'Sem título').replace(/\.[^/.]+$/, '')
  const cleaned = withoutExt.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!cleaned) return 'Sem título'
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

/**
 * Filtra automaticamente nomes crus de câmera/sistema (IMG, DSC, PXL, DJI,
 * PHOTO, WhatsApp, Screenshot, extensões ou códigos/números).
 * Retorna o título limpo apenas quando for um nome autoral real digitado no /admin.
 */
export function formatEditorialCaption(rawTitle) {
  const title = String(rawTitle || '').trim()
  if (!title) return null

  // Extensões de arquivo de imagem/câmera
  if (
    /\.(jpe?g|png|webp|avif|gif|heic|heif|tiff?|bmp|raw|cr2|cr3|nef|arw|dng)$/i.test(
      title
    )
  ) {
    return null
  }

  // Prefixos/padrões comuns de câmera, celular, drone, WhatsApp e capturas de tela
  const rawSystemPattern =
    /(?:^|[\s_\-])(img|dsc|dscf|dscn|pxl|dji|photo|whatsapp|wa\d+|screenshot|screen\s*shot|captura\s+de\s+tela|dcim|mvimg|vid|scan|untitled|sem\s+t[ií]tulo|sem\s+legenda)(?:[\s_\-\d.]|$)/i
  if (rawSystemPattern.test(title)) {
    return null
  }

  // Nomes genéricos sequenciais (ex: "Foto 01", "Image 12", "MG 4821", "CR3 012")
  if (
    /^(?:foto|image|imagem|pic|picture|file|arquivo|mg|cr2|cr3|r\d{1,2})[\s_\-#]*\d+[\s_\-\da-z.]*$/i.test(
      title
    )
  ) {
    return null
  }

  // Apenas números, datas ou pontuação (ex: "20261115 164500", "0042")
  if (/^[\d\s_\-./:#()]+$/.test(title)) {
    return null
  }

  // Código único de arquivo/câmera sem espaço contendo letras + 3 ou mais dígitos (ex: "A7R01234", "4F9A1234")
  if (!/\s/.test(title) && /[a-z]/i.test(title) && /\d{3,}/.test(title)) {
    return null
  }

  // Predominância de dígitos típica de timestamps/UUIDs
  const lettersCount = (title.match(/[a-zÀ-ÿ]/gi) || []).length
  const digitsCount = (title.match(/\d/g) || []).length
  if (lettersCount < 2 || (digitsCount >= 6 && digitsCount > lettersCount)) {
    return null
  }

  return title
}