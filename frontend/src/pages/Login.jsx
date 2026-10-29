import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      const response = await axios.post(
        "http://127.0.0.1:5000/api/login",
        {
          email: email,
          password: password,
        }
      );

      console.log("LOGIN RESPONSE:", response.data);

      // -----------------------------------------
      // GET JWT TOKEN
      // -----------------------------------------

      const token = response.data.access_token;

      if (!token) {
        setError("Login failed: JWT token was not received.");
        return;
      }

      // -----------------------------------------
      // SAVE JWT TOKEN
      // -----------------------------------------

      localStorage.setItem("access_token", token);

      // -----------------------------------------
      // SAVE USER INFORMATION
      // -----------------------------------------
      localStorage.setItem(
  "access_token",
  response.data.access_token
);
      localStorage.setItem(
        "user",
        JSON.stringify(response.data.user)
      );

      setMessage("Login successful!");

      // -----------------------------------------
      // GO TO DASHBOARD
      // -----------------------------------------

      setTimeout(() => {
        navigate("/dashboard");
      }, 500);

    } catch (err) {
      console.error("LOGIN ERROR:", err);

      if (err.response) {
        setError(
          err.response.data.message ||
            "Login failed."
        );
      } else {
        setError(
          "Unable to connect to the server."
        );
      }
    }
  };

  // -----------------------------------------
  // FORGOT PASSWORD
  // -----------------------------------------

  const handleForgotPassword = () => {
    navigate("/forgot-password");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6">

      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="mb-8 text-center">

          <img
            src="/Logo.png"
            alt="DocuStruct AI"
            className="mx-auto h-14 w-auto object-contain"
          />

          <h1 className="mt-4 text-2xl font-bold text-white">
            Welcome back
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Login to your DocuStruct AI account
          </p>

        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm">

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            {/* Email */}
            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Email
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="you@example.com"
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
              />

            </div>

            {/* Password */}
            <div>

              <div className="mb-2 flex items-center justify-between">

                <label className="text-sm font-medium text-slate-300">
                  Password
                </label>

                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-sm text-blue-400 hover:text-blue-300"
                >
                  Forgot password?
                </button>

              </div>

              <input
                type="password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="••••••••"
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
              />

            </div>

            {/* Error */}
            {error && (
              <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            {/* Success */}
            {message && (
              <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-400">
                {message}
              </p>
            )}

            {/* Login Button */}
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-500"
            >
              Login
            </button>

          </form>

          {/* Register */}
          <p className="mt-6 text-center text-sm text-slate-400">

            Don't have an account?{" "}

            <button
              onClick={() =>
                navigate("/register")
              }
              className="font-medium text-blue-400 hover:text-blue-300"
            >
              Sign up
            </button>

          </p>

        </div>

        {/* Back */}
        <div className="mt-6 text-center">

          <button
            onClick={() => navigate("/")}
            className="text-sm text-slate-500 hover:text-slate-300"
          >
            ← Back to DocuStruct
          </button>

        </div>

      </div>

    </div>
  );
}

export default Login;