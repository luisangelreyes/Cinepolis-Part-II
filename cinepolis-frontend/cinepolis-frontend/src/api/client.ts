import axios from "axios";

// Si se accede desde localhost usa el puerto 8000 directo (o el proxy);
// si se accede desde un túnel público (Cloudflare, localhost.run, ngrok, Tailscale),
// usa ruta relativa "" para que Vite enrute /api/* hacia FastAPI (127.0.0.1:8000).
const isLocalhost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

export const API_BASE_URL = isLocalhost ? "http://localhost:8000" : "";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor simple para que los errores de FastAPI (detail: "...")
// lleguen como Error legible en los componentes.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const detail = error?.response?.data?.detail;
    return Promise.reject(new Error(detail || error.message || "Error de red"));
  }
);
