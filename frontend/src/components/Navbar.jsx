import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur-md">

      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-3"
        >
          <img
            src="/Logo.png"
            alt="DocuStruct AI"
            className="h-10 w-auto object-contain"
          />

          <span className="text-xl font-bold text-white">
            DocuStruct
          </span>
        </Link>


        {/* Navigation */}
        <div className="hidden items-center gap-8 md:flex">

          {/* Home */}
          <Link
            to="/"
            className="text-sm text-slate-300 transition hover:text-white"
          >
            Home
          </Link>

          {/* Features */}
          <Link
            to="/#features"
            className="text-sm text-slate-300 transition hover:text-white"
          >
            Features
          </Link>

          {/* About */}
          <Link
            to="/#about"
            className="text-sm text-slate-300 transition hover:text-white"
          >
            About
          </Link>

        </div>


        {/* Buttons */}
        <div className="flex items-center gap-3">

          {/* Login */}
          <Link
            to="/login"
            className="hidden text-sm font-medium text-slate-300 transition hover:text-white sm:block"
          >
            Login
          </Link>

          {/* Sign Up */}
          <Link
            to="/register"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            Sign Up
          </Link>

        </div>

      </div>

    </nav>
  );
}

export default Navbar;