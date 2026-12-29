import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import api from "../api/api";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const token = params.get("token") || "";
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await api.post("/auth/reset-password", { email, token, newPassword });
      setMessage(res.data.message);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      const data = err.response?.data;
      setError(Array.isArray(data) ? data.join(" ") : "Could not reset password.");
    }
  };

  if (!email || !token) {
    return (
      <div style={{ maxWidth: 350, margin: "60px auto" }}>
        <p style={{ color: "red" }}>This reset link is not valid.</p>
        <Link to="/forgot-password">Request a new link</Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 350, margin: "60px auto" }}>
      <h2>Reset password</h2>
      <p><small>For {email}</small></p>
      <form onSubmit={handleSubmit}>
        <input type="password" placeholder="New password (min 6)" value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)} required />
        <br /><br />
        <button type="submit">Change password</button>
      </form>
      {message && <p style={{ color: "lightgreen" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}