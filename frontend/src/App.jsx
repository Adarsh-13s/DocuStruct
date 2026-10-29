import { Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Features from "./components/Features";
import HowItWorks from "./components/HowItWorks";
import CTA from "./components/CTA";
import Footer from "./components/Footer";
import ScrollToHash from "./components/ScrollToHash";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";


// -----------------------------------------
// HOME / LANDING PAGE
// -----------------------------------------

function Home() {
  return (
    <div
      id="home"
      className="min-h-screen bg-slate-950 text-white"
    >

      <Navbar />

      <main>

        {/* Hero */}
        <section id="hero">
          <Hero />
        </section>

        {/* Features */}
        <section id="features">
          <Features />
        </section>

        {/* How It Works */}
        <section id="how-it-works">
          <HowItWorks />
        </section>

        {/* About / CTA */}
        <section id="about">
          <CTA />
        </section>

      </main>

      <Footer />

    </div>
  );
}


// -----------------------------------------
// APP ROUTES
// -----------------------------------------

function App() {
  return (
    <>
      <ScrollToHash />

      <Routes>

        {/* Landing Page */}
        <Route
          path="/"
          element={<Home />}
        />

        {/* Login */}
        <Route
          path="/login"
          element={<Login />}
        />

        {/* Register */}
        <Route
          path="/register"
          element={<Register />}
        />

        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

      </Routes>
    </>
  );
}

export default App;