// ==========================================================================
// PROTOTIPO CINÉPOLIS — MINIMALISMO EDITORIAL (Estilo The Last of Us Part II)
// Paleta oficial: #142B74 | #879FF1 | #111827 | #FFFFFF
// Completamente independiente del frontend original.
// ==========================================================================

const MOVIES = [
  {
    id: 1,
    titulo: "Godzilla Minus Zero",
    clasificacion: "B",
    duracion: "135 min",
    genero: "Ciencia Ficción",
    director: "Takashi Yamazaki",
    reparto: "Ryunosuke Kamiki, Minami Hamabe",
    sinopsis:
      "Dos años después de los turbulentos acontecimientos de Godzilla Minus One, la familia Shikishima enfrenta una nueva catástrofe en el Japón de 1949. Filmada y optimizada de forma única para pantallas IMAX.",
    backdrop:
      "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/GodzillaMinusZero/Es/Header_movie_1440x900_Still_Godzilla_5ago_2.jpg",
    horarios: [
      { id: 101, hora: "16:15", formato: "Tradicional 2D", idioma: "SUB", sala: "Sala 03", precio: 85 },
      { id: 102, hora: "19:00", formato: "IMAX", idioma: "SUB", sala: "Sala 01 · IMAX", precio: 145 },
      { id: 103, hora: "21:45", formato: "IMAX", idioma: "SUB", sala: "Sala 01 · IMAX", precio: 145 }
    ]
  },
  {
    id: 2,
    titulo: "Duna: Parte Tres",
    clasificacion: "B",
    duracion: "168 min",
    genero: "Drama · Ciencia Ficción",
    director: "Denis Villeneuve",
    reparto: "Timothée Chalamet, Zendaya, Florence Pugh",
    sinopsis:
      "Casi dos décadas después de que Paul Atreides tomara el control del Imperio, convertido en un emperador despiadado, debe afrontar las consecuencias de su reinado mientras antiguos aliados regresan.",
    backdrop:
      "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/DunaParte3/Es/dune_3_1440x900_copia.jpg",
    horarios: [
      { id: 201, hora: "15:30", formato: "Tradicional 2D", idioma: "SUB", sala: "Sala 05", precio: 85 },
      { id: 202, hora: "18:40", formato: "MACRO XE", idioma: "SUB", sala: "Sala 02 · XE", precio: 115 },
      { id: 203, hora: "22:00", formato: "VIP", idioma: "SUB", sala: "Sala VIP 01", precio: 195 }
    ]
  },
  {
    id: 3,
    titulo: "Ebenezer: Los Fantasmas De Navidad",
    clasificacion: "B15",
    duracion: "115 min",
    genero: "Drama · Fantasía",
    director: "Ti West",
    reparto: "Johnny Depp, Andrea Riseborough, Ian McKellen",
    sinopsis:
      "El nombre ya lo conoces, pero la historia no. Una reinterpretación sombría y atmosférica del clásico de Dickens sobre la redención de Ebenezer Scrooge.",
    backdrop:
      "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/EbenezerElFantasmaDeNavidad/Es/EBZR_Desktop_Header_Movie_Details_1440x900_2.jpg",
    horarios: [
      { id: 301, hora: "17:10", formato: "Tradicional 2D", idioma: "SUB", sala: "Sala 04", precio: 85 },
      { id: 302, hora: "20:05", formato: "Tradicional 2D", idioma: "DOB", sala: "Sala 04", precio: 85 }
    ]
  },
  {
    id: 4,
    titulo: "Los Juegos Del Hambre: Amanecer En La Cosecha",
    clasificacion: "B",
    duracion: "158 min",
    genero: "Acción · Aventura",
    director: "Francis Lawrence",
    reparto: "Joseph Zada, Whitney Peak, Ralph Fiennes",
    sinopsis:
      "Veinticuatro años antes de los eventos originales, la mañana de la cosecha de los 50º Juegos del Hambre marca el inicio del Segundo Vasallaje de los Veinticinco.",
    backdrop:
      "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/LosJuegosDelHambreAmanecerEnLaCosecha/Es/1440x900_57.jpg",
    horarios: [
      { id: 401, hora: "14:50", formato: "Tradicional 2D", idioma: "DOB", sala: "Sala 06", precio: 85 },
      { id: 402, hora: "18:15", formato: "Tradicional 2D", idioma: "SUB", sala: "Sala 06", precio: 85 },
      { id: 403, hora: "21:20", formato: "4DX", idioma: "SUB", sala: "Sala 07 · 4DX", precio: 175 }
    ]
  },
  {
    id: 5,
    titulo: "El Bosque Salvaje: Wildwood",
    clasificacion: "B",
    duracion: "132 min",
    genero: "Animación · Aventura",
    director: "Travis Knight",
    reparto: "Peyton Elizabeth Lee, Jacob Tremblay, Carey Mulligan",
    sinopsis:
      "Después de que su hermano pequeño es secuestrado por una parvada de cuervos, Prue inicia una desesperada misión de rescate hacia un bosque prohibido lleno de criaturas parlantes.",
    backdrop:
      "https://pimcore-content.cinepolis.com/assets/Mexico/Tickets/Movies/ElBosqueSalvajeWildwood/Es/Header_movie_details_1440x900__2.jpg",
    horarios: [
      { id: 501, hora: "15:00", formato: "Tradicional 2D", idioma: "DOB", sala: "Sala 08", precio: 85 },
      { id: 502, hora: "17:45", formato: "Tradicional 2D", idioma: "DOB", sala: "Sala 08", precio: 85 }
    ]
  }
];

const DULCERIA_ITEMS = [
  { id: 1, cat: "Combos", nombre: "Combo Pareja", desc: "Palomitas grandes mantequilla + 2 refrescos grandes", precio: 265 },
  { id: 2, cat: "Combos", nombre: "Combo Nachos", desc: "Palomitas medianas + nachos clásicos con queso + 2 refrescos", precio: 295 },
  { id: 3, cat: "Palomitas", nombre: "Palomitas Para Llevar · Mantequilla", desc: "Porción jumbo recién preparada", precio: 115 },
  { id: 4, cat: "Palomitas", nombre: "Palomitas Caramelizadas", desc: "Receta clásica de caramelo tostado", precio: 130 },
  { id: 5, cat: "Bebidas", nombre: "Refresco Grande (946 ml)", desc: "Coca-Cola / Sin Azúcar / Sprite / Sidral", precio: 78 },
  { id: 6, cat: "Bebidas", nombre: "ICEE Cereza & Mora Azul", desc: "Bebida congelada grande", precio: 89 }
];

const state = {
  view: "cartelera",
  selectedMovieId: MOVIES[0].id,
  selectedShowtime: MOVIES[0].horarios[1],
  selectedSeats: [],
  occupiedSeats: new Set(["D5", "D6", "E7", "E8", "F4", "F5", "F6"]),
  dulceriaQty: {},
  dulceriaCat: "Todos",
  ticketConfirmed: false,
  timerSeconds: 14 * 60 + 42
};

// ==========================================================================
// NAVEGACIÓN Y TEMA
// ==========================================================================
function setView(viewName) {
  state.view = viewName;
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");

  document.querySelectorAll(".step-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  if (viewName === "asientos") renderSeatsView();
  if (viewName === "dulceria") renderDulceriaView();
  if (viewName === "checkout") renderCheckoutView();
}

document.querySelectorAll(".step-btn").forEach(btn => {
  btn.addEventListener("click", () => setView(btn.dataset.view));
});

document.getElementById("btn-home").addEventListener("click", () => setView("cartelera"));
document.getElementById("back-to-cartelera").addEventListener("click", () => setView("cartelera"));
document.getElementById("back-to-asientos").addEventListener("click", () => setView("asientos"));
document.getElementById("back-to-dulceria").addEventListener("click", () => setView("dulceria"));
document.getElementById("btn-to-dulceria").addEventListener("click", () => setView("dulceria"));
document.getElementById("btn-to-checkout").addEventListener("click", () => setView("checkout"));

document.getElementById("btn-theme").addEventListener("click", () => {
  const html = document.documentElement;
  const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
  html.setAttribute("data-theme", next);
});

document.querySelectorAll(".date-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".date-chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
  });
});

// ==========================================================================
// VISTA 01: CARTELERA (Navegable también con teclado ↑ / ↓ como menú TLOU II)
// ==========================================================================
function renderCartelera() {
  const listEl = document.getElementById("movie-list");
  listEl.innerHTML = "";

  MOVIES.forEach(movie => {
    const li = document.createElement("li");
    li.className = "movie-item";
    const active = movie.id === state.selectedMovieId;

    li.innerHTML = `
      <button class="movie-trigger ${active ? "active" : ""}" type="button" role="option" aria-selected="${active}">
        <span class="movie-trigger-title">${movie.titulo}</span>
        <span class="movie-trigger-meta">${movie.clasificacion} · ${movie.duracion}</span>
      </button>
    `;

    li.querySelector("button").addEventListener("click", () => {
      state.selectedMovieId = movie.id;
      renderCartelera();
    });

    listEl.appendChild(li);
  });

  const current = MOVIES.find(m => m.id === state.selectedMovieId) || MOVIES[0];
  document.getElementById("hero-backdrop").style.backgroundImage = `url('${current.backdrop}')`;

  const featureEl = document.getElementById("feature-column");
  featureEl.innerHTML = `
    <div class="feature-eyebrow">
      <span class="rating-box">${current.clasificacion}</span>
      <span>${current.genero}</span>
      <span>·</span>
      <span>${current.duracion}</span>
    </div>
    <h1 class="feature-title">${current.titulo}</h1>
    <p class="feature-synopsis">${current.sinopsis}</p>
    <div class="feature-credits">
      <span><strong>Dirección</strong>${current.director}</span>
      <span><strong>Elenco</strong>${current.reparto}</span>
    </div>
    <div class="showtimes-group">
      <div class="showtimes-label">Horarios disponibles · Selecciona para elegir asientos</div>
      <div class="showtimes-row" id="showtimes-row"></div>
    </div>
  `;

  const row = document.getElementById("showtimes-row");
  current.horarios.forEach(h => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "time-btn";
    btn.innerHTML = `
      <span class="time-val">${h.hora}</span>
      <span class="time-sub">${h.formato} · ${h.idioma}</span>
    `;
    btn.addEventListener("click", () => {
      state.selectedShowtime = h;
      state.selectedSeats = [];
      state.ticketConfirmed = false;
      setView("asientos");
    });
    row.appendChild(btn);
  });
}

// Soporte de navegación ↑ / ↓ con teclado en Cartelera
window.addEventListener("keydown", e => {
  if (state.view !== "cartelera") return;
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const idx = MOVIES.findIndex(m => m.id === state.selectedMovieId);
  const nextIdx = e.key === "ArrowDown"
    ? (idx + 1) % MOVIES.length
    : (idx - 1 + MOVIES.length) % MOVIES.length;
  state.selectedMovieId = MOVIES[nextIdx].id;
  renderCartelera();
});

// ==========================================================================
// VISTA 02: SELECCIÓN DE ASIENTOS
// ==========================================================================
function renderSeatsView() {
  const movie = MOVIES.find(m => m.id === state.selectedMovieId) || MOVIES[0];
  const st = state.selectedShowtime;

  document.getElementById("seat-function-meta").textContent = `${st.sala} · ${st.hora} · ${st.formato}`;
  document.getElementById("rail-movie-title").textContent = movie.titulo;
  document.getElementById("rail-function-sub").textContent = `${st.sala} — ${st.hora} hrs (${st.idioma})`;

  const matrix = document.getElementById("seat-matrix");
  matrix.innerHTML = "";

  const filas = ["A", "B", "C", "D", "E", "F", "G"];
  filas.forEach(fila => {
    const rowEl = document.createElement("div");
    rowEl.className = "seat-row";

    const labelL = document.createElement("span");
    labelL.className = "row-letter";
    labelL.textContent = fila;
    rowEl.appendChild(labelL);

    for (let col = 1; col <= 12; col++) {
      if (col === 4 || col === 10) {
        const aisle = document.createElement("span");
        aisle.className = "seat-aisle";
        rowEl.appendChild(aisle);
      }

      const code = `${fila}${col}`;
      const isOccupied = state.occupiedSeats.has(code);
      const isSelected = state.selectedSeats.includes(code);
      const isWheelchair = fila === "A" && (col === 4 || col === 5);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seat-btn";
      if (isOccupied) btn.classList.add("occupied");
      if (isSelected) btn.classList.add("selected");
      if (isWheelchair) btn.classList.add("wheelchair");
      btn.disabled = isOccupied;
      btn.textContent = col;
      btn.title = isWheelchair ? `${code} (Accesible)` : code;

      btn.addEventListener("click", () => {
        if (state.selectedSeats.includes(code)) {
          state.selectedSeats = state.selectedSeats.filter(s => s !== code);
        } else {
          state.selectedSeats = [...state.selectedSeats, code];
        }
        renderSeatsView();
      });

      rowEl.appendChild(btn);
    }

    matrix.appendChild(rowEl);
  });

  const listEl = document.getElementById("selected-seats-list");
  if (state.selectedSeats.length === 0) {
    listEl.innerHTML = `<span class="empty-hint">Selecciona tus lugares en el mapa.</span>`;
  } else {
    listEl.innerHTML = state.selectedSeats
      .map(s => `<div class="rail-line-item"><span>Butaca ${s}</span><span class="tabular">$${st.precio.toFixed(2)}</span></div>`)
      .join("");
  }

  const total = state.selectedSeats.length * st.precio;
  document.getElementById("seats-subtotal").textContent = `$${total.toFixed(2)}`;
  document.getElementById("btn-to-dulceria").disabled = state.selectedSeats.length === 0;
}

// ==========================================================================
// VISTA 03: DULCERÍA
// ==========================================================================
document.querySelectorAll(".cat-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".cat-tab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    state.dulceriaCat = tab.dataset.cat;
    renderDulceriaView();
  });
});

function renderDulceriaView() {
  const movie = MOVIES.find(m => m.id === state.selectedMovieId) || MOVIES[0];
  const st = state.selectedShowtime;

  document.getElementById("dulceria-movie-title").textContent = movie.titulo;
  document.getElementById("dulceria-seats-summary").textContent =
    state.selectedSeats.length > 0
      ? `${state.selectedSeats.length} boleto(s): ${state.selectedSeats.join(", ")} · ${st.hora}`
      : `${st.sala} · ${st.hora}`;

  const list = document.getElementById("dulceria-list");
  const filtered = state.dulceriaCat === "Todos"
    ? DULCERIA_ITEMS
    : DULCERIA_ITEMS.filter(i => i.cat === state.dulceriaCat);

  list.innerHTML = "";
  filtered.forEach(item => {
    const qty = state.dulceriaQty[item.id] || 0;
    const row = document.createElement("div");
    row.className = "dulceria-row";
    row.innerHTML = `
      <div>
        <div class="dulceria-name">${item.nombre}</div>
        <div class="dulceria-desc">${item.desc}</div>
      </div>
      <div class="dulceria-price">$${item.precio.toFixed(2)}</div>
      <div class="qty-control">
        <button type="button" class="qty-btn" data-op="-">−</button>
        <span class="qty-val">${qty}</span>
        <button type="button" class="qty-btn" data-op="+">+</button>
      </div>
    `;
    row.querySelector('[data-op="-"]').addEventListener("click", () => {
      state.dulceriaQty[item.id] = Math.max(0, (state.dulceriaQty[item.id] || 0) - 1);
      renderDulceriaView();
    });
    row.querySelector('[data-op="+"]').addEventListener("click", () => {
      state.dulceriaQty[item.id] = (state.dulceriaQty[item.id] || 0) + 1;
      renderDulceriaView();
    });
    list.appendChild(row);
  });

  const cartEl = document.getElementById("dulceria-cart-items");
  const added = DULCERIA_ITEMS.filter(i => (state.dulceriaQty[i.id] || 0) > 0);
  if (added.length === 0) {
    cartEl.innerHTML = `<span class="empty-hint">Sin productos agregados.</span>`;
  } else {
    cartEl.innerHTML = added
      .map(i => {
        const q = state.dulceriaQty[i.id];
        return `<div class="rail-line-item"><span>${q}× ${i.nombre}</span><span class="tabular">$${(q * i.precio).toFixed(2)}</span></div>`;
      })
      .join("");
  }

  document.getElementById("dulceria-total").textContent = `$${calcGrandTotal().toFixed(2)}`;
}

function calcGrandTotal() {
  const st = state.selectedShowtime;
  const tickets = state.selectedSeats.length * st.precio;
  const food = DULCERIA_ITEMS.reduce((acc, i) => acc + (state.dulceriaQty[i.id] || 0) * i.precio, 0);
  return tickets + food;
}

// ==========================================================================
// VISTA 04: CHECKOUT & BOLETO DIGITAL
// ==========================================================================
function renderCheckoutView() {
  const movie = MOVIES.find(m => m.id === state.selectedMovieId) || MOVIES[0];
  const st = state.selectedShowtime;
  const addedFood = DULCERIA_ITEMS.filter(i => (state.dulceriaQty[i.id] || 0) > 0);
  const total = calcGrandTotal();

  const col = document.getElementById("ticket-preview-col");
  col.innerHTML = `
    <div class="ticket-card ${state.ticketConfirmed ? "confirmed" : ""}">
      <div class="section-kicker">${state.ticketConfirmed ? "PASE CONFIRMADO · QR ACTIVO" : "RESUMEN DE RESERVA"}</div>
      <h2 class="rail-title">${movie.titulo}</h2>
      <p class="rail-sub">${st.sala} · ${st.hora} hrs · ${st.formato}</p>
      <div class="divider"></div>
      <div class="selected-seats-list">
        <div class="rail-line-item">
          <span>Boletos (${state.selectedSeats.length || 0})</span>
          <span class="tabular">${state.selectedSeats.join(", ") || "—"}</span>
        </div>
        ${addedFood.map(i => `
          <div class="rail-line-item">
            <span>${state.dulceriaQty[i.id]}× ${i.nombre}</span>
            <span class="tabular">$${(state.dulceriaQty[i.id] * i.precio).toFixed(2)}</span>
          </div>
        `).join("")}
      </div>
      <div class="divider"></div>
      <div class="total-row" style="margin-bottom: 0;">
        <span>Total</span>
        <strong class="tabular">$${total.toFixed(2)}</strong>
      </div>
      ${state.ticketConfirmed ? `
        <div class="ticket-qr">
          <div>
            <div class="ticket-code">FOLIO · CP-2026-8492</div>
            <p class="rail-sub" style="margin-top: 4px;">Presenta este código en el acceso a sala.</p>
          </div>
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-label="Código QR">
            <rect x="3" y="3" width="7" height="7"/>
            <rect x="14" y="3" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/>
            <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z"/>
          </svg>
        </div>
      ` : ""}
    </div>
  `;
}

document.getElementById("payment-form").addEventListener("submit", e => {
  e.preventDefault();
  state.ticketConfirmed = true;
  renderCheckoutView();
});

// Temporizador discreto en topbar
setInterval(() => {
  if (state.timerSeconds > 0) state.timerSeconds--;
  const m = String(Math.floor(state.timerSeconds / 60)).padStart(2, "0");
  const s = String(state.timerSeconds % 60).padStart(2, "0");
  document.getElementById("timer-readout").textContent = `${m}:${s}`;
}, 1000);

// Inicializar
renderCartelera();
