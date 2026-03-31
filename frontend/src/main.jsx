import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import OrdenarParaLlevar from "./pages/OrdenarParaLlevar";
import Menu from "./pages/Menu";
import PanelLayout from "./pages/PanelLayout";
import AdminTables from "./pages/AdminTables";
import Caja from "./pages/Caja";
import Cocina from "./pages/Cocina";
import Inventario from "./pages/Inventario";
import TomarOrden from "./pages/TomarOrden";
import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={<Navigate to="/panel/pedidos" replace />} />
        <Route path="/caja" element={<Navigate to="/panel/caja" replace />} />
        <Route path="/cocina" element={<Navigate to="/panel/cocina" replace />} />
        <Route path="/inventario" element={<Navigate to="/panel/inventario" replace />} />
        <Route path="/tomar-orden" element={<Navigate to="/panel/tomar-orden" replace />} />

        <Route path="/mesa/:codigo" element={<Menu />} />
        <Route path="/ordenar" element={<OrdenarParaLlevar />} />

        <Route
          path="/panel"
          element={
            <ProtectedRoute>
              <PanelLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/panel/pedidos" replace />} />
          <Route path="pedidos" element={<AdminTables />} />
          <Route path="caja" element={<Caja />} />
          <Route path="cocina" element={<Cocina />} />
          <Route path="inventario" element={<Inventario />} />
          <Route path="tomar-orden" element={<TomarOrden />} />
        </Route>

        <Route path="*" element={<div style={{ padding: 20 }}>404 - Ruta no existe</div>} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);