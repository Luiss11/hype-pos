import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();


  
  const entrar = async (e) => {
    e.preventDefault();

    try {
    setError("");

    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");

    const res = await api.post("/auth/login/", {
      username: username.trim(),
      password,
    });

    localStorage.setItem("access_token", res.data.access);
    localStorage.setItem("refresh_token", res.data.refresh);
    localStorage.setItem("user", JSON.stringify(res.data.user));

    navigate("/panel/inventario");
  } catch (err) {
    console.error("LOGIN ERROR:", err?.response?.status, err?.response?.data, err);
    setError(
      err?.response?.data?.detail || "Usuario o contraseña incorrectos"
    );
  }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
      <form
        onSubmit={entrar}
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
      >
        <h1 className="text-2xl font-bold">Login Hype POS</h1>

        {error ? (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-sm">
            {error}
          </div>
        ) : null}

        <input
          type="text"
          placeholder="Usuario"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800"
        />

        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800"
        />

        <button
          type="submit"
          className="w-full px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-semibold"
        >
          Entrar
        </button>
      </form>
    </div>
  );
}