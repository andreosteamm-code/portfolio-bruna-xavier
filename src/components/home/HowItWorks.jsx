const STEPS = [
  {
    number: '01',
    title: 'Antes do clique',
    description:
      'Conversamos sobre suas ideias, referências e expectativas. Planejamos cada detalhe para criar um ensaio que tenha a sua identidade.',
  },
  {
    number: '02',
    title: 'O momento de fotografar',
    description:
      'Um ensaio leve, espontâneo e sem pressões. Com direção cuidadosa, você fica à vontade para ser quem realmente é.',
  },
  {
    number: '03',
    title: 'Suas memórias, reveladas',
    description:
      'As imagens passam por uma curadoria especial e tratamento cuidadoso, preservando a naturalidade de cada momento. A entrega acontece em uma galeria online privada.',
  },
]

export default function HowItWorks() {
  return (
    <section
      aria-label="Cada detalhe importa."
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
            Do primeiro contato à entrega das fotografias, tudo é pensado para que você aproveite a experiência de forma leve e natural.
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