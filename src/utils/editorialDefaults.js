export const DEFAULT_TUNNEL_TEXTS = {
  introTitle: 'Fotografia que se sente, não apenas se vê.',
  introSubtitle: 'Retratos autorais com direção leve e estética de cinema.',
  chapters: [
    {
      label: '01 — A DIREÇÃO',
      title: 'Você não precisa saber posar.',
      description:
        'Cada ensaio é conduzido de forma leve, natural e sem rigidez — respeitando o seu ritmo para que o gesto mais bonito aconteça sem esforço.',
    },
    {
      label: '02 — A ATMOSFERA',
      title: 'Luz, paleta e tempo pensados para você.',
      description:
        'Antes mesmo do primeiro clique, desenhamos cenário, incidência de luz e identidade visual em harmonia com a sua essência.',
    },
    {
      label: '03 — O PORTFÓLIO',
      title: 'Cada história ganha seu próprio enquadramento.',
      description:
        'Prepare-se para entrar na galeria completa — clique em qualquer obra para apreciar cada detalhe em tela cheia.',
    },
  ],
}

export const DEFAULT_ABOUT_PILLARS = [
  {
    title: 'Direção Leve',
    description:
      'Condução natural e sem rigidez, respeitando o seu ritmo para que cada expressão aconteça com verdade.',
  },
  {
    title: 'Estética Editorial',
    description:
      'Luz estudada, composição limpa e coloração atemporal pensadas com o rigor de uma publicação de arte.',
  },
  {
    title: 'Atendimento Personalizado',
    description:
      'Acompanhamento próximo do conceito, paleta e cenário antes mesmo do primeiro clique.',
  },
]

function safeParseJson(value) {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function pickNonEmpty(value, fallback) {
  const str = typeof value === 'string' ? value.trim() : ''
  return str.length > 0 ? str : fallback
}

export function mergeTunnelTexts(raw) {
  const parsed = safeParseJson(raw)
  const source = parsed && typeof parsed === 'object' ? parsed : {}
  const rawChapters = Array.isArray(source.chapters) ? source.chapters : []

  return {
    introTitle: pickNonEmpty(source.introTitle, DEFAULT_TUNNEL_TEXTS.introTitle),
    introSubtitle: pickNonEmpty(
      source.introSubtitle,
      DEFAULT_TUNNEL_TEXTS.introSubtitle
    ),
    chapters: DEFAULT_TUNNEL_TEXTS.chapters.map((def, idx) => {
      const item =
        rawChapters[idx] && typeof rawChapters[idx] === 'object'
          ? rawChapters[idx]
          : {}
      return {
        label: pickNonEmpty(item.label, def.label),
        title: pickNonEmpty(item.title, def.title),
        description: pickNonEmpty(item.description, def.description),
      }
    }),
  }
}

export function mergeAboutPillars(raw) {
  const parsed = safeParseJson(raw)
  const rawList = Array.isArray(parsed) ? parsed : []

  return DEFAULT_ABOUT_PILLARS.map((def, idx) => {
    const item =
      rawList[idx] && typeof rawList[idx] === 'object' ? rawList[idx] : {}
    return {
      number: String(idx + 1).padStart(2, '0'),
      title: pickNonEmpty(item.title, def.title),
      description: pickNonEmpty(item.description, def.description),
    }
  })
}