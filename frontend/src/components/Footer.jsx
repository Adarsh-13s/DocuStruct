function Footer() {
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">

        <div className="flex items-center gap-2">

          {/* DocuStruct Logo */}
          <img
            src="/Logo.png"
            alt="DocuStruct AI"
            className="h-8 w-8 object-contain"
          />

          <span className="font-semibold text-white">
            DocuStruct AI
          </span>

        </div>

        <p className="text-sm text-slate-500">
          © 2026 DocuStruct AI. All rights reserved.
        </p>

      </div>
    </footer>
  )
}

export default Footer