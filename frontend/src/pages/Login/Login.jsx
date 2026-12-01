// ============================================================
// LOGIN.JSX - FORMULARIO GLASS INSTITUCIONAL (SIN MUI, SIN THEME)
// ============================================================
//
// - Fondo de imagen institucional tecnológica (Testing)
// - Patrón institucional desde /public/patterns con 50% de transparencia
// - No depende del theme
// - No usa MUI
// - Estilo glass institucional
//
// ============================================================

import { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { loginRequest } from "../../api/auth";
import { loginSuccess } from "../../store/authSlice";
import { useNavigate, useSearchParams } from "react-router-dom";

// ------------------------------------------------------------
// LOGO HIT (decoración superior)
// ------------------------------------------------------------
const LogoHit = () => (
  <img
    src="/HIT.png"
    alt="Logo HIT"
    style={{
      width: "180px",
      height: "auto",
      opacity: 0.95,
      filter: "drop-shadow(0 0 10px rgba(0, 119, 200, 0.35))",
      userSelect: "none",
      pointerEvents: "none",
      cursor: "default",
    }}
  />
);

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reason = searchParams.get("reason");

  // ------------------------------------------------------------
  // RESET Y CONFIGURACIÓN BASE DEL <body>
  // ------------------------------------------------------------
  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.minHeight = "100vh";
    document.body.style.width = "100%";
    document.body.style.backgroundColor = "#030e1e";

    return () => {
      document.body.style.margin = "";
      document.body.style.padding = "";
      document.body.style.minHeight = "";
      document.body.style.width = "";
      document.body.style.backgroundColor = "";
    };
  }, []);

  // ------------------------------------------------------------
  // ANIMACIÓN DE ENTRADA
  // ------------------------------------------------------------
  useEffect(() => {
    const styles = `
      @keyframes fadeSlide {
        from { opacity: 0; transform: translateY(25px); }
        to { opacity: 1; transform: translateY(0); }
      }
    `;
    const styleTag = document.createElement("style");
    styleTag.innerHTML = styles;
    document.head.appendChild(styleTag);

    return () => {
      document.head.removeChild(styleTag);
    };
  }, []);

  // ------------------------------------------------------------
  // SUBMIT DEL LOGIN
  // ------------------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Evita que axiosClient envíe un token viejo al backend
    localStorage.removeItem("token");

    try {
      const data = await loginRequest(email, password);

      dispatch(
        loginSuccess({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          usuario: data.usuario,
        })
      );

      navigate("/");
    } catch (err) {
      setError("Credenciales incorrectas");
    }
  };

  // ------------------------------------------------------------
  // RENDER
  // ------------------------------------------------------------
  return (
    <div
      style={{
        position: "relative",
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "16px",
        overflow: "hidden",
        backgroundColor: "#030e1e",
        userSelect: "none",
        cursor: "default",
      }}
    >
      {/* CAPA 1: IMAGEN DE FONDO (TESTING) */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundImage: 'url("/bg-login-testing.jpg")',
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          zIndex: 0,
        }}
      />

      {/* CAPA 1.5: GRADIENTE INSTITUCIONAL SUTIL PARA INTEGRACIÓN Y CONTRASTE */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          background:
            "radial-gradient(circle at center, rgba(5, 54, 92, 0.40) 0%, rgba(3, 14, 30, 0.72) 100%)",
          zIndex: 1,
        }}
      />

      {/* CAPA 2: PATRÓN INSTITUCIONAL CON 50% DE TRANSPARENCIA */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundImage: 'url("/patterns/pattern-dark.svg")',
          backgroundSize: "140px",
          backgroundRepeat: "repeat",
          opacity: 0.5, // 50% de transparencia
          pointerEvents: "none",
          zIndex: 2,
        }}
      />

      {/* CAPA 3: FORMULARIO GLASS INSTITUCIONAL */}
      <div
        style={{
          position: "relative",
          zIndex: 3,
          width: "100%",
          maxWidth: "420px",
          padding: "24px 28px",
          borderRadius: "16px",
          animation: "fadeSlide 0.6s ease-out",
          background: "rgba(255, 255, 255, 0.07)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid rgba(255, 255, 255, 0.20)",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.45)",
          color: "#FFFFFF",
          userSelect: "none",
          cursor: "default",
          pointerEvents: "auto",
        }}
      >
        {/* LOGO HIT */}
        <div style={{ textAlign: "center", marginBottom: "18px" }}>
          <LogoHit />
        </div>

        <h1
          style={{
            margin: "0 0 16px 0",
            textAlign: "center",
            fontSize: "22px",
            fontWeight: 800,
            letterSpacing: "0.5px",
          }}
        >
          Iniciar Sesión
        </h1>

        {reason === "inactivity" && !error && (
          <div
            style={{
              marginBottom: "12px",
              padding: "10px 14px",
              borderRadius: "8px",
              background: "rgba(255, 152, 0, 0.25)",
              border: "1px solid rgba(255, 152, 0, 0.5)",
              color: "#FFFFFF",
              fontSize: "13px",
              lineHeight: 1.4,
            }}
          >
            ⏱️ Tu sesión se ha cerrado automáticamente por superar el tiempo de inactividad configurado. Ingrese nuevamente para continuar.
          </div>
        )}

        {error && (
          <div
            style={{
              marginBottom: "12px",
              padding: "8px 10px",
              borderRadius: "8px",
              background: "rgba(255,0,0,0.25)",
              border: "1px solid rgba(255,255,255,0.3)",
              color: "#FFFFFF",
              fontSize: "14px",
            }}
          >
            {error}
          </div>
        )}

        {/* FORMULARIO */}
        <form
          onSubmit={handleSubmit}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            userSelect: "none",
          }}
        >
          {/* EMAIL */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label
              htmlFor="email"
              style={{
                fontSize: "14px",
                color: "rgba(255,255,255,0.85)",
              }}
            >
              Email *
            </label>

            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.4)",
                background: "rgba(255,255,255,0.1)",
                color: "#FFFFFF",
                fontSize: "14px",
                outline: "none",
                userSelect: "text",
                cursor: "text",
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* PASSWORD */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label
              htmlFor="password"
              style={{
                fontSize: "14px",
                color: "rgba(255,255,255,0.85)",
              }}
            >
              Contraseña *
            </label>

            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.4)",
                background: "rgba(255,255,255,0.1)",
                color: "#FFFFFF",
                fontSize: "14px",
                outline: "none",
                userSelect: "text",
                cursor: "text",
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* BOTÓN */}
          <button
            type="submit"
            style={{
              marginTop: "4px",
              width: "100%",
              padding: "10px 0",
              borderRadius: "10px",
              border: "none",
              backgroundColor: "#0077C8",
              color: "#FFFFFF",
              fontWeight: 700,
              fontSize: "15px",
              cursor: "pointer",
              userSelect: "none",
            }}
          >
            Entrar
          </button>
        </form>

        {/* LINK RECUPERAR */}
        <div
          style={{
            marginTop: "12px",
            textAlign: "center",
            userSelect: "none",
          }}
        >
          <span
            style={{
              fontSize: "13px",
              color: "#84CFED",
              textDecoration: "underline",
              cursor: "pointer",
            }}
            onClick={() => navigate("/recuperar")}
          >
            ¿Olvidaste tu contraseña?
          </span>
        </div>

        {/* LOGOS INSTITUCIONALES */}
        <div
          style={{
            marginTop: "20px",
            textAlign: "center",
            fontSize: "11px",
            opacity: 0.9,
            userSelect: "none",
          }}
        >
          <img
            src="/logo-gobierno.png"
            alt="Gobierno de Tucumán"
            style={{ width: 180, opacity: 0.9, marginBottom: "6px" }}
          />

          <div>Ministerio de Economía y Producción</div>
          <div>Dirección General de Innovación y Desarrollo Digital</div>
        </div>
      </div>
    </div>
  );
}
