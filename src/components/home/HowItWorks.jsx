const STEPS = [
  {
    number: '01',
    title: 'Conceito e Preparação',
    description:
      'Alinhamos o estilo do ensaio, referências, paleta de roupas e o melhor horário de luz antes do dia das fotos.',
  },
  {
    number: '02',
    title: 'O Ensaio com Direção Leve',
    description:
      'Você não precisa saber posar — conduzo cada movimento de forma natural, calma e espontânea no seu ritmo.',
  },
  {
    number: '03',
    title: 'Curadoria e Entrega',
    description:
      'Cada imagem passa por seleção criteriosa e tratamento editorial fiel às cores naturais, entregue em galeria online privada.',
  },
]

export default function HowItWorks() {
  return (
    <section
      aria-label="Como funciona o ensaio"
      className="bg-[#FFFFFF] text-[#181715] border-t border-[#E8E6E1]"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 md:px-12 py-16 sm:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 border-b border-[#E8E6E1]">
          <div>
            <p className="font-sans font-normal text-[10px] tracking-[0.26em] uppercase text-[#5C5954]">
              Experiência
            </p>
            <h2 className="mt-2 font-serif font-light text-3xl sm:text-4xl md:text-[44px] tracking-[0.01em] text-[#181715] leading-tight">
              Como funciona
            </h2>
          </div>

          <p className="font-sans font-light text-xs sm:text-sm text-[#5C5954] max-w-sm leading-relaxed">
            Um processo simples e cuidadoso pensado para você aproveitar o
            momento com leveza.
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E8E6E1]">
          {STEPS.map((step) => (
            <li
              key={step.number}
              className="py-8 md:py-10 md:px-8 first:md:pl-0 last:md:pr-0"
            >
              <span className="font-sans font-normal text-[10px] tracking-[0.28em] uppercase text-[#5C5954] tabular-nums">
                {step.number}.
              </span>
              <h3 className="mt-3 font-serif font-normal text-2xl sm:text-[26px] text-[#181715] leading-snug">
                {step.title}
              </h3>
              <p className="mt-3 font-sans font-light text-sm leading-[1.8] text-[#5C5954]">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}