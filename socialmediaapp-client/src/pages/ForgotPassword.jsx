import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const res = await api.post("/auth/forgot-password", { email });
      setMessage(res.data.message);
    } catch (err) {
      setError("Something went wrong. Try again.");
    }
  };

  return (
    <div style={{ maxWidth: 350, margin: "60px auto" }}>
      <h2>Forgot password</h2>
      <form onSubmit={handleSubmit}>
        <input type="email" placeholder="Your email" value={email}
          onChange={(e) => setEmail(e.target.value)} required />
        <br /><br />
        <button type="submit">Send reset link</button>
      </form>
      {message && <p style={{ color: "lightgreen" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}
      <p><Link to="/login">Back to login</Link></p>
    </div>
  );
}