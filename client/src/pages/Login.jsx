import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "../css/login.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "https://quizapp-22.onrender.com"
).replace(/\/$/, "");

const CLIENT_URL = (
  import.meta.env.VITE_CLIENT_URL || "http://localhost:5175"
).replace(/\/$/, "");

function Login() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Force all login requests to Client Frontend
  useEffect(() => {
    if (window.location.origin !== CLIENT_URL) {
      window.location.replace(`${CLIENT_URL}/login`);
    }
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleGoogleLogin() {
    window.location.href = `${API_URL}/auth/google`;
  }

  async function handleLogin(e) {
    e.preventDefault();

    if (loading) return;

    // Prevent login from Admin frontend
    if (window.location.origin !== CLIENT_URL) {
      window.location.replace(`${CLIENT_URL}/login`);
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (!data.token || !data.user) {
        throw new Error("Token or user details not received");
      }

      const role = String(data.user.role || "")
        .trim()
        .toLowerCase();

      if (!["admin", "student", "user"].includes(role)) {
        throw new Error("Invalid user role: " + role);
      }

      // Save token on Client origin
      const userData = {
        ...data.user,
        role,
      };

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(userData));

      // Both Admin and Student go to Client Dashboard
      window.location.replace(`${CLIENT_URL}/dashboard`);
    } catch (err) {
      console.error("Login Error:", err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  // Avoid showing login form on Admin frontend
  if (typeof window !== "undefined" && window.location.origin !== CLIENT_URL) {
    return <div>Redirecting to Client Login...</div>;
  }

  return (
    <div className="login-container">
      <form className="login-box" onSubmit={handleLogin}>
        <h2>Welcome Back</h2>
        <p>Login to your account</p>

        {error && <div className="error">{error}</div>}

        <div className="input-group">
          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            required
            disabled={loading}
          />
        </div>

        <div className="input-group">
          <label>Password</label>

          <div className="password-box">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={loading}
            />

            <span
              onClick={() => setShowPassword((prev) => !prev)}
              style={{ cursor: "pointer" }}
            >
              {showPassword ? "Hide" : "Show"}
            </span>
          </div>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <button
          type="button"
          onClick={handleGoogleLogin}
          className="google-login-btn"
          disabled={loading}
        >
          <img
            src="https://www.svgrepo.com/show/475656/google-color.svg"
            alt="Google"
            width="20"
            height="20"
          />
          Continue with Google
        </button>

        <p className="register-link">
          Don't have an account?
          <Link to="/register"> Register</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;
