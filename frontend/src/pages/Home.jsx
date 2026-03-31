import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Home() {
  const [codigo, setCodigo] = useState("");
  const navigate = useNavigate();

  const handleSubmit = () => {
    if (codigo.trim() !== "") {
      navigate(`/mesa/${codigo}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center px-6">
      <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
        <h1 className="text-2xl font-bold mb-4 text-center">
          Bienvenido a HYPE POS
        </h1>

        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="Ingresa tu código de mesa"
          className="border w-full p-3 rounded-lg mb-4 focus:ring focus:ring-blue-300 outline-none"
        />

        <button
          onClick={handleSubmit}
          className="bg-blue-600 hover:bg-blue-700 w-full p-3 rounded-lg text-white font-semibold"
        >
          Entrar
        </button>
      </div>
    </div>
  );
}
