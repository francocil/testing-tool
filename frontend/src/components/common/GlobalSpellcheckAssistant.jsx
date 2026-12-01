// ============================================================
//  GLOBAL SPELLCHECK HIGHLIGHTER - ESTILO WHATSAPP WEB
//  (Overlay con subrayado rojo ondulado bajo las palabras erróneas)
// ============================================================

import { useEffect, useState, useRef, useCallback } from "react";
import {
  Box,
  Paper,
  Typography,
  ClickAwayListener,
  MenuItem,
  MenuList,
  ListItemIcon,
  ListItemText,
} from "@mui/material";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import {
  initSpellchecker,
  findMisspelledWords,
  getSuggestions,
} from "../../services/spellchecker";

export default function GlobalSpellcheckAssistant() {
  const [activeElement, setActiveElement] = useState(null);
  const [errors, setErrors] = useState([]);
  const [popupState, setPopupState] = useState(null); // { word, x, y, suggestions }
  const [ignoredWords, setIgnoredWords] = useState(new Set());
  const overlayRef = useRef(null);

  // Inicializar diccionario al cargar
  useEffect(() => {
    initSpellchecker();
  }, []);

  // Función para sincronizar la posición y el texto del overlay con el input/textarea
  const updateOverlay = useCallback((el, currentErrors) => {
    if (!overlayRef.current) return;
    if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA") || currentErrors.length === 0) {
      overlayRef.current.style.display = "none";
      return;
    }

    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);

    const overlay = overlayRef.current;
    overlay.style.display = "block";
    overlay.style.top = `${rect.top}px`;
    overlay.style.left = `${rect.left}px`;
    overlay.style.width = `${rect.width}px`;
    overlay.style.height = `${rect.height}px`;
    overlay.style.padding = style.padding;
    overlay.style.fontSize = style.fontSize;
    overlay.style.fontFamily = style.fontFamily;
    overlay.style.lineHeight = style.lineHeight;
    overlay.style.letterSpacing = style.letterSpacing;
    overlay.style.whiteSpace = el.tagName === "TEXTAREA" ? "pre-wrap" : "pre";
    overlay.style.overflowWrap = "break-word";
    overlay.style.scrollTop = `${el.scrollTop}px`;
    overlay.style.scrollLeft = `${el.scrollLeft}px`;

    const val = el.value || "";
    // Escapar HTML seguro
    const escapeHtml = (str) =>
      str.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

    // Resaltar palabras que están en currentErrors con línea roja ondulada
    const regex = new RegExp(`\\b(${currentErrors.map(e => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "g");

    const html = escapeHtml(val).replace(regex, (match) => {
      return `<span style="text-decoration: underline wavy #ff1744 2.5px; text-decoration-skip-ink: none;">${match}</span>`;
    });

    overlay.innerHTML = html;
  }, []);

  // Escuchar focus, input y scroll en cualquier campo
  useEffect(() => {
    let timeoutId = null;

    const inspectElement = (el) => {
      if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA")) {
        if (overlayRef.current) overlayRef.current.style.display = "none";
        return;
      }
      if (el.type === "password" || el.type === "hidden" || el.type === "checkbox") {
        if (overlayRef.current) overlayRef.current.style.display = "none";
        return;
      }

      const val = el.value || "";
      let found = [];
      if (val.trim().length > 1) {
        found = findMisspelledWords(val).filter((w) => !ignoredWords.has(w.toLowerCase()));
      }
      setErrors(found);
      setActiveElement(el);
      updateOverlay(el, found);
    };

    const handleFocusIn = (e) => inspectElement(e.target);
    const handleFocusOut = () => {
      if (overlayRef.current) overlayRef.current.style.display = "none";
    };

    const handleInput = (e) => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        inspectElement(e.target);
      }, 150);
    };

    const handleScroll = (e) => {
      if (e.target === activeElement) {
        updateOverlay(activeElement, errors);
      }
    };

    document.addEventListener("focusin", handleFocusIn, true);
    document.addEventListener("focusout", handleFocusOut, true);
    document.addEventListener("input", handleInput, true);
    document.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", () => updateOverlay(activeElement, errors));

    return () => {
      document.removeEventListener("focusin", handleFocusIn, true);
      document.removeEventListener("focusout", handleFocusOut, true);
      document.removeEventListener("input", handleInput, true);
      document.removeEventListener("scroll", handleScroll, true);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [activeElement, errors, ignoredWords, updateOverlay]);

  // Al hacer clic dentro del campo, si hace clic sobre una palabra errónea, abrir popup con sugerencias
  useEffect(() => {
    const handleClick = (e) => {
      const el = e.target;
      if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA")) return;
      if (errors.length === 0) {
        setPopupState(null);
        return;
      }

      const val = el.value || "";
      const pos = el.selectionStart;
      if (typeof pos !== "number") return;

      const leftPart = val.slice(0, pos);
      const rightPart = val.slice(pos);
      const leftWordMatch = leftPart.match(/[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+$/);
      const rightWordMatch = rightPart.match(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+/);

      const word = (leftWordMatch ? leftWordMatch[0] : "") + (rightWordMatch ? rightWordMatch[0] : "");

      if (word && errors.some(err => err.toLowerCase() === word.toLowerCase())) {
        const suggs = getSuggestions(word);
        const estimatedHeight = 50 + (suggs.length > 0 ? Math.min(suggs.length, 4) * 36 : 30) + 40;
        const spaceBelow = window.innerHeight - e.clientY;
        const openAbove = spaceBelow < estimatedHeight + 20 && e.clientY > estimatedHeight;

        setPopupState({
          word,
          x: e.clientX,
          y: e.clientY,
          openAbove,
          estimatedHeight,
          suggestions: suggs,
        });
      } else {
        setPopupState(null);
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
    };
  }, [errors]);

  // Reemplazar la palabra por la sugerencia seleccionada
  const handleApplySuggestion = (suggestion) => {
    if (!activeElement || !popupState) return;

    const currentVal = activeElement.value || "";
    const word = popupState.word;
    const regex = new RegExp(`\\b${word}\\b`, "g");
    const newVal = currentVal.replace(regex, suggestion);

    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value"
    )?.set;
    const nativeTextareaValueSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      "value"
    )?.set;

    if (activeElement.tagName === "TEXTAREA" && nativeTextareaValueSetter) {
      nativeTextareaValueSetter.call(activeElement, newVal);
    } else if (nativeInputValueSetter) {
      nativeInputValueSetter.call(activeElement, newVal);
    } else {
      activeElement.value = newVal;
    }

    activeElement.dispatchEvent(new Event("input", { bubbles: true }));
    activeElement.dispatchEvent(new Event("change", { bubbles: true }));

    const remaining = findMisspelledWords(newVal).filter((w) => !ignoredWords.has(w.toLowerCase()));
    setErrors(remaining);
    setPopupState(null);
    updateOverlay(activeElement, remaining);
  };

  // Ignorar palabra (agregar a vocabulario)
  const handleIgnoreWord = (word) => {
    const updated = new Set([...ignoredWords, word.toLowerCase()]);
    setIgnoredWords(updated);
    const remaining = errors.filter((w) => w.toLowerCase() !== word.toLowerCase());
    setErrors(remaining);
    setPopupState(null);
    updateOverlay(activeElement, remaining);
  };

  return (
    <>
      {/* CAPA TRANSPARENTE CON EL SUBRAYADO ROJO ONDULADO (IDÉNTICO A WHATSAPP) */}
      <div
        ref={overlayRef}
        style={{
          position: "fixed",
          display: "none",
          pointerEvents: "none",
          boxSizing: "border-box",
          color: "transparent",
          zIndex: 10,
          overflow: "hidden",
        }}
      />

      {/* MENÚ FLOTANTE AL HACER CLIC EN LA PALABRA ONDULADA EN ROJO */}
      {popupState && (
        <ClickAwayListener onClickAway={() => setPopupState(null)}>
          <Paper
            elevation={8}
            sx={{
              position: "fixed",
              top: popupState.openAbove
                ? Math.max(10, popupState.y - popupState.estimatedHeight - 10)
                : Math.min(window.innerHeight - popupState.estimatedHeight - 10, popupState.y + 12),
              left: Math.max(10, Math.min(window.innerWidth - 220, popupState.x - 30)),
              zIndex: 99999,
              minWidth: 190,
              maxWidth: 260,
              borderRadius: 2.5,
              background: (theme) =>
                theme.palette.mode === "light"
                  ? "rgba(255, 255, 255, 0.98)"
                  : "rgba(28, 28, 28, 0.98)",
              backdropFilter: "blur(12px)",
              border: "1px solid",
              borderColor: (theme) =>
                theme.palette.mode === "light"
                  ? "rgba(0, 0, 0, 0.12)"
                  : "rgba(255, 255, 255, 0.15)",
              boxShadow: "0 8px 30px rgba(0,0,0,0.28)",
              overflow: "hidden",
            }}
          >
            <Box sx={{ px: 1.5, py: 1, bgcolor: "action.hover", borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", fontSize: "0.72rem" }}>
                Sugerencias para &quot;{popupState.word}&quot;
              </Typography>
            </Box>

            <MenuList dense sx={{ py: 0.5 }}>
              {popupState.suggestions.length > 0 ? (
                popupState.suggestions.slice(0, 4).map((sugg) => (
                  <MenuItem
                    key={sugg}
                    onClick={() => handleApplySuggestion(sugg)}
                    sx={{
                      py: 0.8,
                      px: 1.5,
                      fontWeight: 600,
                      fontSize: "0.85rem",
                      color: "primary.main",
                      "&:hover": {
                        bgcolor: "primary.main",
                        color: "white",
                      },
                    }}
                  >
                    {sugg}
                  </MenuItem>
                ))
              ) : (
                <MenuItem disabled sx={{ fontSize: "0.8rem", fontStyle: "italic" }}>
                  Sin sugerencias
                </MenuItem>
              )}

              <MenuItem
                onClick={() => handleIgnoreWord(popupState.word)}
                sx={{
                  py: 0.6,
                  px: 1.5,
                  fontSize: "0.78rem",
                  color: "text.secondary",
                  borderTop: "1px solid rgba(0,0,0,0.06)",
                  mt: 0.5,
                }}
              >
                <ListItemIcon sx={{ minWidth: 26 }}>
                  <AddCircleOutlineIcon sx={{ fontSize: 16 }} />
                </ListItemIcon>
                <ListItemText
                  primary="Ignorar / Agregar palabra"
                  primaryTypographyProps={{ fontSize: "0.76rem" }}
                />
              </MenuItem>
            </MenuList>
          </Paper>
        </ClickAwayListener>
      )}
    </>
  );
}
