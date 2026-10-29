function HowItWorks() {
  const steps = [
    {
      number: "01",
      title: "Upload Document",
      description:
        "Upload an invoice or business document in PDF, JPG, or PNG format.",
    },
    {
      number: "02",
      title: "OCR Extraction",
      description:
        "Our OCR engine reads the text and information contained in your document.",
    },
    {
      number: "03",
      title: "AI Processing",
      description:
        "AI identifies tables, rows, columns, and important document fields.",
    },
    {
      number: "04",
      title: "Export Data",
      description:
        "Review the extracted information and export it as Excel or CSV.",
    },
  ]

  return (
    <section className="border-t border-white/10 py-24">
      <div className="mx-auto max-w-7xl px-6">

        {/* Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-500">
            How It Works
          </p>

          <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
            From document to data in four steps
          </h2>

          <p className="mt-4 text-slate-400">
            DocuStruct AI simplifies document processing by turning
            unstructured files into usable structured data.
          </p>
        </div>

        {/* Steps */}
        <div className="mt-16 grid gap-8 md:grid-cols-4">
          {steps.map((step, index) => (
            <div key={step.number} className="relative">

              {/* Connector */}
              {index !== steps.length - 1 && (
                <div className="absolute left-[calc(100%+1rem)] top-7 hidden h-px w-8 bg-slate-700 md:block" />
              )}

              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-sm font-bold text-blue-400">
                {step.number}
              </div>

              <h3 className="text-lg font-semibold text-white">
                {step.title}
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-400">
                {step.description}
              </p>

            </div>
          ))}
        </div>

      </div>
    </section>
  )
}

export default HowItWorks