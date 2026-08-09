// Dados de demonstração (mock). Nenhuma chamada de rede é feita para gerar
// esta lista — ela existe só para validar o fluxo do produto sem depender
// de uma API paga. Veja js/app.js -> buscarEstabelecimentos() para o ponto
// onde isso deve ser trocado por uma fonte de dados real (ex: Google Places API).

const CATEGORIAS = [
  { id: "dentista", label: "Dentista", icon: "🦷" },
  { id: "barbearia", label: "Barbearia", icon: "💈" },
  { id: "lanchonete", label: "Lanchonete", icon: "🍔" },
  { id: "salao-beleza", label: "Salão de Beleza", icon: "💇" },
  { id: "pet-shop", label: "Pet Shop", icon: "🐾" },
  { id: "academia", label: "Academia", icon: "🏋️" },
  { id: "restaurante", label: "Restaurante", icon: "🍽️" },
  { id: "oficina", label: "Oficina Mecânica", icon: "🔧" },
];

// Blocos usados para montar nomes fictícios de estabelecimentos por categoria.
const NOME_TEMPLATES = {
  dentista: ["Odonto {sobrenome}", "Clínica Sorriso {sobrenome}", "Dr(a). {sobrenome} Odontologia", "Espaço Dental {bairro}"],
  barbearia: ["Barbearia do {sobrenome}", "Barber {bairro}", "Corte & Estilo {sobrenome}", "Barbearia {bairro}"],
  lanchonete: ["Lanchonete do {sobrenome}", "Point do Lanche {bairro}", "Sabor & Cia {sobrenome}", "Lanches {bairro}"],
  "salao-beleza": ["Salão {sobrenome}", "Studio Beleza {bairro}", "{sobrenome} Hair & Nails", "Espaço Glamour {bairro}"],
  "pet-shop": ["Pet Shop {sobrenome}", "Mundo Animal {bairro}", "Petz do {sobrenome}", "Amigo Fiel {bairro}"],
  academia: ["Academia {sobrenome}", "{bairro} Fitness", "Studio Power {sobrenome}", "Academia Corpo & Cia"],
  restaurante: ["Restaurante {sobrenome}", "Sabor {bairro}", "Cantina do {sobrenome}", "Restaurante {bairro}"],
  oficina: ["Oficina {sobrenome}", "Auto Center {bairro}", "Mecânica do {sobrenome}", "Oficina {bairro} Motors"],
  default: ["{sobrenome} {categoria}", "{categoria} {bairro}", "{categoria} do {sobrenome}"],
};

const SOBRENOMES = ["Silva", "Souza", "Oliveira", "Costa", "Pereira", "Santos", "Almeida", "Ferreira", "Lima", "Carvalho", "Ribeiro", "Martins"];
const RUAS = ["Rua das Flores", "Av. Brasil", "Rua Sete de Setembro", "Rua XV de Novembro", "Av. Central", "Rua do Comércio", "Travessa São José"];

function embaralhar(array) {
  const copia = [...array];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function gerarNome(categoriaId, categoriaLabel, bairro) {
  const templates = NOME_TEMPLATES[categoriaId] || NOME_TEMPLATES.default;
  const template = templates[Math.floor(Math.random() * templates.length)];
  const sobrenome = SOBRENOMES[Math.floor(Math.random() * SOBRENOMES.length)];
  return template
    .replace("{sobrenome}", sobrenome)
    .replace("{bairro}", bairro)
    .replace("{categoria}", categoriaLabel);
}

function gerarTelefone() {
  const ddd = 21 + Math.floor(Math.random() * 8) * 10;
  const numero = 90000 + Math.floor(Math.random() * 9999);
  return `(${ddd}) 9${numero}-${1000 + Math.floor(Math.random() * 8999)}`;
}

/**
 * Gera uma lista simulada de estabelecimentos para uma categoria e bairro.
 * hasSite / hasInstagram são sorteados com peso a favor de "sem presença
 * online", já que o produto existe para destacar justamente esses leads.
 */
function gerarEstabelecimentosMock(categoriaId, categoriaLabel, bairro, quantidade = 10) {
  const resultados = [];
  for (let i = 0; i < quantidade; i++) {
    const hasSite = Math.random() < 0.35;
    const hasInstagram = Math.random() < 0.4;
    resultados.push({
      id: `${categoriaId}-${i}-${Date.now()}`,
      nome: gerarNome(categoriaId, categoriaLabel, bairro),
      categoria: categoriaLabel,
      endereco: `${RUAS[Math.floor(Math.random() * RUAS.length)]}, ${10 + Math.floor(Math.random() * 990)} - ${bairro}`,
      telefone: gerarTelefone(),
      distanciaKm: +(0.2 + Math.random() * 7.8).toFixed(1),
      hasSite,
      hasInstagram,
    });
  }
  return embaralhar(resultados).sort((a, b) => a.distanciaKm - b.distanciaKm);
}
