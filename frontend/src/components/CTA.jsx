import { useNavigate } from "react-router-dom"

function CTA() {
  const navigate = useNavigate()

  return (
    <section className="border-t border-white/10 py-24">
      <div className="mx-auto max-w-5xl px-6">

        <div className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-blue-600/10 px-8 py-16 text-center">

          {/* Background glow */}
          <div className="absolute left-1/2 top-0 -z-10 h-64 w-64 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />

          <p className="text-sm font-semibold uppercase tracking-wider text-blue-400">
            Get Started
          </p>

          <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
            Ready to simplify document processing?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-slate-400">
            Upload your documents and let DocuStruct AI turn them into
            structured, usable data.
          </p>

          {/* Get Started Button */}
          <button
            onClick={() => navigate("/login")}
            className="mt-8 rounded-lg bg-blue-600 px-7 py-3 font-semibold text-white transition hover:bg-blue-500"
          >
            Get Started →
          </button>

        </div>
      </div>
    </section>
  )
}

export default CTA