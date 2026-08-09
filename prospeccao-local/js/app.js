// Estado da aplicação
const estado = {
  bairro: null,
  coords: null, // { lat, lng } quando obtido via geolocalização
  categoriaAtual: null,
  resultados: [],
  filtroAtivo: "todos",
};

// --- Navegação entre etapas ---------------------------------------------

function irParaEtapa(idEtapa) {
  document.querySelectorAll(".step").forEach((el) => el.classList.remove("active"));
  document.getElementById(idEtapa).classList.add("active");
}

document.querySelectorAll("[data-back]").forEach((btn) => {
  btn.addEventListener("click", () => irParaEtapa(btn.dataset.back));
});

// --- Etapa 1: localização -----------------------------------------------

const statusEl = document.getElementById("location-status");

function definirStatus(msg, tipo) {
  statusEl.textContent = msg;
  statusEl.className = "status-msg" + (tipo ? ` ${tipo}` : "");
}

async function reverseGeocode(lat, lng) {
  // Nominatim (OpenStreetMap) não exige chave de API, ideal para um MVP.
  // Em produção com volume alto, prefira um provedor com SLA (Google, Mapbox...).
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`;
  const resp = await fetch(url, { headers: { Accept: "application/json" } });
  if (!resp.ok) throw new Error("Falha na geocodificação reversa");
  const data = await resp.json();
  const addr = data.address || {};
  return addr.suburb || addr.neighbourhood || addr.city_district || addr.city || addr.town || data.display_name || "sua região";
}

document.getElementById("btn-geo").addEventListener("click", () => {
  if (!("geolocation" in navigator)) {
    definirStatus("Seu navegador não suporta geolocalização. Use o campo de texto abaixo.", "error");
    return;
  }

  definirStatus("Solicitando permissão de localização...", null);

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      estado.coords = { lat: latitude, lng: longitude };
      definirStatus("Localizando sua região...", null);
      try {
        estado.bairro = await reverseGeocode(latitude, longitude);
        definirStatus(`Localização encontrada: ${estado.bairro}`, "success");
      } catch (e) {
        estado.bairro = "sua região";
        definirStatus("Não conseguimos identificar o nome da região, mas sua localização foi capturada.", "error");
      }
      setTimeout(() => irParaEtapaCategoria(), 600);
    },
    (err) => {
      definirStatus("Permissão de localização negada. Digite sua cidade ou bairro abaixo.", "error");
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

document.getElementById("form-manual-location").addEventListener("submit", (e) => {
  e.preventDefault();
  const valor = document.getElementById("input-cidade").value.trim();
  if (!valor) return;
  estado.bairro = valor;
  estado.coords = null;
  irParaEtapaCategoria();
});

function irParaEtapaCategoria() {
  document.getElementById("location-label").textContent = `Buscando perto de: ${estado.bairro}`;
  irParaEtapa("step-category");
}

// --- Etapa 2: categoria ---------------------------------------------------

const grid = document.getElementById("category-grid");
CATEGORIAS.forEach((cat) => {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "category-card";
  card.innerHTML = `<span class="icon">${cat.icon}</span><span>${cat.label}</span>`;
  card.addEventListener("click", () => buscar(cat.id, cat.label));
  grid.appendChild(card);
});

document.getElementById("form-custom-category").addEventListener("submit", (e) => {
  e.preventDefault();
  const valor = document.getElementById("input-categoria").value.trim();
  if (!valor) return;
  buscar(slugify(valor), capitalize(valor));
});

function slugify(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-");
}

function capitalize(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// --- Busca (hoje: mock | futuro: API real) --------------------------------

/**
 * Ponto único de integração com a fonte de dados de estabelecimentos.
 *
 * Hoje: gera dados fictícios localmente (gerarEstabelecimentosMock).
 *
 * Para produção, substitua o corpo desta função por uma chamada ao seu
 * backend, que por sua vez consulta a Google Places API (Nearby Search)
 * usando estado.coords.lat / estado.coords.lng e a categoria escolhida.
 * A chave da Google Places API NUNCA deve ser exposta no frontend — ela
 * precisa ficar atrás de um backend/serverless function que faça o proxy
 * da chamada e devolva só os campos necessários (nome, endereço, telefone,
 * e se o campo "website" veio preenchido ou não).
 */
async function buscarEstabelecimentos(categoriaId, categoriaLabel, bairro) {
  await new Promise((resolve) => setTimeout(resolve, 500)); // simula latência de rede
  return gerarEstabelecimentosMock(categoriaId, categoriaLabel, bairro, 12);
}

async function buscar(categoriaId, categoriaLabel) {
  estado.categoriaAtual = { id: categoriaId, label: categoriaLabel };
  irParaEtapa("step-results");

  document.getElementById("results-title").textContent = `${categoriaLabel} perto de ${estado.bairro}`;
  document.getElementById("results-summary").textContent = "";
  document.getElementById("loading").classList.remove("hidden");
  document.getElementById("results-list").innerHTML = "";
  document.getElementById("empty-state").classList.add("hidden");

  estado.resultados = await buscarEstabelecimentos(categoriaId, categoriaLabel, estado.bairro);

  document.getElementById("loading").classList.add("hidden");
  estado.filtroAtivo = "todos";
  document.querySelectorAll(".filter-chip").forEach((c) => c.classList.toggle("active", c.dataset.filter === "todos"));
  renderizarResultados();
}

// --- Filtros e renderização -----------------------------------------------

document.querySelectorAll(".filter-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    estado.filtroAtivo = chip.dataset.filter;
    renderizarResultados();
  });
});

function aplicarFiltro(lista) {
  switch (estado.filtroAtivo) {
    case "sem-site":
      return lista.filter((r) => !r.hasSite);
    case "sem-instagram":
      return lista.filter((r) => !r.hasInstagram);
    case "sem-ambos":
      return lista.filter((r) => !r.hasSite && !r.hasInstagram);
    default:
      return lista.filter((r) => !r.hasSite || !r.hasInstagram); // leads relevantes: falta pelo menos um
  }
}

function renderizarResultados() {
  const lista = aplicarFiltro(estado.resultados);
  const listEl = document.getElementById("results-list");
  const emptyEl = document.getElementById("empty-state");
  const summaryEl = document.getElementById("results-summary");

  listEl.innerHTML = "";
  summaryEl.textContent = `${lista.length} de ${estado.resultados.length} estabelecimentos com potencial de prospecção`;

  if (lista.length === 0) {
    emptyEl.classList.remove("hidden");
    return;
  }
  emptyEl.classList.add("hidden");

  lista.forEach((item) => listEl.appendChild(criarCard(item)));
}

function criarCard(item) {
  const li = document.createElement("li");
  li.className = "result-card";

  const badges = [];
  if (!item.hasSite) badges.push('<span class="badge no-site">Sem site</span>');
  if (!item.hasInstagram) badges.push('<span class="badge no-instagram">Sem Instagram</span>');
  if (item.hasSite && item.hasInstagram) badges.push('<span class="badge online">Já tem presença online</span>');

  li.innerHTML = `
    <div class="result-head">
      <span class="result-name">${item.nome}</span>
      <span class="result-distance">${item.distanciaKm} km</span>
    </div>
    <div class="result-meta">${item.categoria} · ${item.endereco}</div>
    <div class="result-meta">${item.telefone}</div>
    <div class="badges">${badges.join("")}</div>
    <div class="result-actions">
      <button class="btn-copy" type="button">Copiar dados</button>
    </div>
  `;

  li.querySelector(".btn-copy").addEventListener("click", (e) => {
    const texto = `${item.nome} | ${item.categoria} | ${item.endereco} | ${item.telefone}`;
    navigator.clipboard.writeText(texto).then(() => {
      const btn = e.target;
      const original = btn.textContent;
      btn.textContent = "Copiado!";
      setTimeout(() => (btn.textContent = original), 1500);
    });
  });

  return li;
}
