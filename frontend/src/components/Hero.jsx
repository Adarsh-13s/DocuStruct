import { useNavigate } from "react-router-dom"

function Hero() {
  const navigate = useNavigate()

  return (
    <section className="relative overflow-hidden pt-32 pb-20">

      {/* Background glow */}
      <div className="absolute left-1/2 top-20 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />

      <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 lg:grid-cols-2">

        {/* Left Content */}
        <div>

          <div className="mb-6 inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm text-blue-400">
            ✨ AI-Powered Document Extraction
          </div>

          <h1 className="text-5xl font-bold leading-tight tracking-tight text-white sm:text-6xl">
            Turn Documents Into
            <span className="block text-blue-500">
              Structured Data
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-400">
            DocuStruct AI automatically extracts information from
            invoices and business documents using OCR and intelligent
            table detection.
          </p>

          {/* Buttons */}
          <div className="mt-8 flex flex-wrap gap-4">

            {/* Get Started Button */}
            <button
              onClick={() => navigate("/login")}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-500"
            >
              Get Started →
            </button>

            {/* Learn More Button */}
            <button
              onClick={() => {
                document.getElementById("features")?.scrollIntoView({
                  behavior: "smooth",
                })
              }}
              className="rounded-lg border border-slate-700 px-6 py-3 font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
            >
              Learn More
            </button>

          </div>

          {/* Small trust text */}
          <p className="mt-6 text-sm text-slate-500">
            Extract • Structure • Export
          </p>

        </div>

        {/* Right Visual */}
        <div className="relative">

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-sm">

            {/* Header */}
            <div className="mb-6 flex items-center justify-between">

              <div>
                <p className="text-sm font-medium text-white">
                  Invoice_2026.pdf
                </p>

                <p className="text-xs text-slate-500">
                  Document processing
                </p>
              </div>

              <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
                Processed
              </span>

            </div>

            {/* Processing steps */}
            <div className="space-y-4">

              {/* Step 1 */}
              <div className="flex items-center gap-4 rounded-lg bg-slate-900/70 p-4">

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                  📄
                </div>

                <div>
                  <p className="text-sm font-medium text-white">
                    Document Uploaded
                  </p>

                  <p className="text-xs text-slate-500">
                    Invoice detected
                  </p>
                </div>

                <span className="ml-auto text-green-400">
                  ✓
                </span>

              </div>

              {/* Step 2 */}
              <div className="flex items-center gap-4 rounded-lg bg-slate-900/70 p-4">

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400">
                  🔍
                </div>

                <div>
                  <p className="text-sm font-medium text-white">
                    OCR Extraction
                  </p>

                  <p className="text-xs text-slate-500">
                    Text successfully extracted
                  </p>
                </div>

                <span className="ml-auto text-green-400">
                  ✓
                </span>

              </div>

              {/* Step 3 */}
              <div className="flex items-center gap-4 rounded-lg bg-slate-900/70 p-4">

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 text-green-400">
                  🤖
                </div>

                <div>
                  <p className="text-sm font-medium text-white">
                    AI Table Detection
                  </p>

                  <p className="text-xs text-slate-500">
                    Table structure identified
                  </p>
                </div>

                <span className="ml-auto text-green-400">
                  ✓
                </span>

              </div>

              {/* Step 4 */}
              <div className="flex items-center gap-4 rounded-lg bg-slate-900/70 p-4">

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10 text-orange-400">
                  📊
                </div>

                <div>
                  <p className="text-sm font-medium text-white">
                    Structured Data
                  </p>

                  <p className="text-xs text-slate-500">
                    Ready for export
                  </p>
                </div>

                <span className="ml-auto text-green-400">
                  ✓
                </span>

              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  )
}

export default Hero