import { useState, useEffect } from "react";
import { resetPasswordRequest } from "../../api/auth";
import { useNavigate, useSearchParams } from "react-router-dom";

const LogoEscudoBlanco = () => (
  <img
    src="/EscudoTucuman-white.png"
    alt="Escudo Tucumán"
    style={{
      width: "120px",
      height: "auto",
      opacity: 0.9,
      filter: "drop-shadow(0 0 6px rgba(0,0,0,0.25))",
      userSelect: "none",
      pointerEvents: "none",
      cursor: "default",
    }}
  />
);

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const [params] = useSearchParams();
  const token = params.get("token");

  const navigate = useNavigate();

  // Fondo institucional
  useEffect(() => {
    document.body.style.backgroundImage =
      'radial-gradient(circle at center, #05365c 0%, rgba(32, 79, 129, 0.77) 100%), url("/patterns/pattern-dark.svg")';
    document.body.style.backgroundAttachment = "fixed";
    document.body.style.backgroundSize = "cover, 140px";
    document.body.style.backgroundRepeat = "no-repeat, repeat";

    return () => {
      document.body.style.backgroundImage = "";
      document.body.style.backgroundAttachment = "";
      document.body.style.backgroundSize = "";
      document.body.style.backgroundRepeat = "";
    };
  }, []);

  // Animación
  useEffect(() => {
    const styles = `
      @keyframes fadeSlide {
        from { opacity: 0; transform: translateY(25px); }
        to { opacity: 1; transform: translateY(0); }
      }
    `;
    const tag = document.createElement("style");
    tag.innerHTML = styles;
    document.head.appendChild(tag);
    return () => document.head.removeChild(tag);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");

    try {
      await resetPasswordRequest(token, password);
      setMsg("Contraseña actualizada correctamente.");
    } catch (err) {
      setError("Token inválido o expirado.");
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          padding: "24px 28px",
          borderRadius: "16px",
          animation: "fadeSlide 0.6s ease-out",
          background: "rgba(255, 255, 255, 0.18)",
          backdropFilter: "blur(18px)",
          border: "1px solid rgba(255, 255, 255, 0.35)",
          boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
          color: "#FFFFFF",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "18px" }}>
          <LogoEscudoBlanco />
        </div>

        <h1
          style={{
            margin: "0 0 16px 0",
            textAlign: "center",
            fontSize: "22px",
            fontWeight: 800,
          }}
        >
          Restablecer Contraseña
        </h1>

        {msg && (
          <div
            style={{
              marginBottom: "12px",
              padding: "8px 10px",
              borderRadius: "8px",
              background: "rgba(0,255,0,0.25)",
              border: "1px solid rgba(255,255,255,0.3)",
              color: "#FFFFFF",
              fontSize: "14px",
            }}
          >
            {msg}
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

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "14px" }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label
              htmlFor="password"
              style={{ fontSize: "14px", color: "rgba(255,255,255,0.85)" }}
            >
              Nueva contraseña *
            </label>

            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.4)",
                background: "rgba(255,255,255,0.1)",
                color: "#FFFFFF",
                fontSize: "14px",
              }}
            />
          </div>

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
            }}
          >
            Guardar contraseña
          </button>
        </form>

        <div style={{ marginTop: "12px", textAlign: "center" }}>
          <span
            style={{
              fontSize: "13px",
              color: "#84CFED",
              textDecoration: "underline",
              cursor: "pointer",
            }}
            onClick={() => navigate("/login")}
          >
            Volver al inicio de sesión
          </span>
        </div>
      </div>
    </div>
  );
}
