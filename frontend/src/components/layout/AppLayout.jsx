// ============================================================
//  APP LAYOUT - ESTRUCTURA INSTITUCIONAL PRINCIPAL
// ============================================================
//
// Este layout define la estructura visual de TODAS las páginas
// protegidas del sistema.
//
// Comportamiento institucional:
//
// ✔ Sidebar superpuesto (overlay) para reforzar glassmorphism
// ✔ Al acercar el cursor (hover) → se abre automáticamente
// ✔ Al alejar el cursor o hacer clic en un item → se cierra automáticamente
// ✔ Header fijo
// ✔ Contenido con margen fijo (sidebar cerrado)
// ✔ Responsive completo
//
// ============================================================

import { Box } from "@mui/material";
import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const openSidebar = () => setSidebarOpen(true);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <Box sx={{ display: "flex", position: "relative", minHeight: "100vh", maxWidth: "100vw", overflowX: "hidden" }}>

      {/* HEADER FIJO */}
      <Header onToggleSidebar={toggleSidebar} sidebarOpen={sidebarOpen} />

      {/* SIDEBAR SUPERPUESTO */}
      <Sidebar
        open={sidebarOpen}
        onOpen={openSidebar}
        onClose={closeSidebar}
      />

      {/* OVERLAY PARA CERRAR SIDEBAR EN DISPOSITIVOS TÁCTILES */}
      {sidebarOpen && (
        <Box
          onClick={closeSidebar}
          sx={{
            display: { xs: "block", md: "none" },
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            zIndex: 998,
            backgroundColor: "rgba(0,0,0,0.2)",
          }}
        />
      )}

      {/* CONTENIDO PRINCIPAL */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          maxWidth: {
            xs: "100%",
            sm: "calc(100vw - 70px)",
            md: "calc(100vw - 70px)",
          },
          overflowX: "hidden",
          mt: 8, // espacio para header fijo

          // Margen fijo del sidebar colapsado
          ml: "70px",

          transition: "margin-left 0.3s ease",

          position: "relative",
          zIndex: 10, // contenido por debajo del overlay

          p: 2,
          boxSizing: "border-box",

          // RESPONSIVE
          "@media (max-width: 900px)": {
            ml: "60px",
            maxWidth: "calc(100vw - 60px)",
          },

          "@media (max-width: 600px)": {
            ml: "0px", // en móviles sidebar siempre superpuesto
            maxWidth: "100%",
          },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
