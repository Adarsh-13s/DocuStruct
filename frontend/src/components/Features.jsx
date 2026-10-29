function Features() {
  const features = [
    {
      icon: "📄",
      title: "OCR Extraction",
      description:
        "Extract text and important information from scanned invoices and business documents automatically.",
    },
    {
      icon: "🤖",
      title: "AI Table Detection",
      description:
        "Automatically identify tables, rows, columns, and structured information from complex documents.",
    },
    {
      icon: "📊",
      title: "Analytics Dashboard",
      description:
        "Track document processing, uploads, users, and extraction activity through visual analytics.",
    },
    {
      icon: "📥",
      title: "Excel & CSV Export",
      description:
        "Export extracted information into Excel or CSV files for easy use in business systems.",
    },
  ]

  return (
    <section id="features" className="border-t border-white/10 py-24">
      <div className="mx-auto max-w-7xl px-6">

        {/* Section heading */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-500">
            Powerful Features
          </p>

          <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
            Everything you need to process documents
          </h2>

          <p className="mt-4 text-slate-400">
            From document upload to structured data export, DocuStruct AI
            automates the entire extraction process.
          </p>
        </div>

        {/* Feature cards */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group rounded-2xl border border-white/10 bg-white/5 p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:bg-white/10"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-2xl">
                {feature.icon}
              </div>

              <h3 className="mt-5 text-lg font-semibold text-white">
                {feature.title}
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-400">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}

export default Features