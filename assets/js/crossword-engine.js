import { getCrosswordState, saveCrosswordState } from "./storage.js";

const STOPWORDS_PT = new Set([
  "PARA", "COMO", "SOBRE", "ENTRE", "MAIS", "MENOS", "PELO", "PELA", "PELOS", "PELAS",
  "QUAL", "QUAIS", "ONDE", "QUANDO", "PORQUE", "ISSO", "ISTO", "ESSA", "ESSE", "ESTE",
  "ESTA", "ESTES", "ESTAS", "ESSES", "ESSAS", "SEUS", "SUAS", "NOSSO", "NOSSA", "CADA",
  "TODO", "TODA", "TODOS", "TODAS", "APENAS", "AINDA", "MUITO", "POUCO", "OUTRO", "OUTRA",
  "MESMO", "MESMA", "DESDE", "APOS", "ANTES", "DEPOIS", "ATRAVES", "SEGUNDO", "CONFORME",
  "PARTE", "MODO", "FORMA", "TIPO", "GERAL", "ARTIGO", "ESTUDO", "PESQUISA", "TEXTO",
  "AUTORES", "AUTORAS", "SISTEMA", "PROCESSO", "USO", "USOS", "DADOS", "BASE", "CARTA",
  "CARTAS", "PROVA", "ATUAL", "TEMPO", "SENDO", "FORAM", "PODE", "PODEM", "DEVE", "DEVEM",
  "APRESENTA", "DESTACA", "INDICA", "MOSTRA", "REVELA", "DEFINE", "PERMITE", "REALIZA"
]);

export function normalizarPalavraCruzada(raw) {
  return String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

/**
 * Motor determinístico de cruzamento 2D (sem colisões paralelas ilegais).
 */
export function resolverGradeCruzada(termos, maxSize = 15) {
  const limpos = [];
  const vistos = new Set();

  for (const item of termos || []) {
    const norm = normalizarPalavraCruzada(item.palavra);
    if (norm.length >= 3 && norm.length <= maxSize && !vistos.has(norm)) {
      vistos.add(norm);
      limpos.push({
        norm,
        exibicao: item.exibicao || item.palavra || norm,
        dica: item.dica || "Conceito-chave do material estudado.",
        fonte: item.fonte || "",
        localizacao: item.localizacao || ""
      });
    }
  }

  if (limpos.length === 0) return null;

  limpos.sort((a, b) => b.norm.length - a.norm.length || a.norm.localeCompare(b.norm));

  const grid = new Map();
  const placed = [];

  const key = (r, c) => `${r},${c}`;

  const getBounds = () => {
    let rMin = Infinity;
    let rMax = -Infinity;
    let cMin = Infinity;
    let cMax = -Infinity;
    for (const k of grid.keys()) {
      const [r, c] = k.split(",").map(Number);
      if (r < rMin) rMin = r;
      if (r > rMax) rMax = r;
      if (c < cMin) cMin = c;
      if (c > cMax) cMax = c;
    }
    return { rMin, rMax, cMin, cMax };
  };

  const canPlace = (word, r, c, dir) => {
    const dr = dir === "H" ? 0 : 1;
    const dc = dir === "H" ? 1 : 0;
    const pr = dir === "H" ? 1 : 0;
    const pc = dir === "H" ? 0 : 1;
    const L = word.length;

    if (grid.has(key(r - dr, c - dc)) || grid.has(key(r + dr * L, c + dc * L))) {
      return { ok: false, score: 0 };
    }

    let intersections = 0;
    let minR = r;
    let maxR = r + dr * (L - 1);
    let minC = c;
    let maxC = c + dc * (L - 1);

    for (let i = 0; i < L; i += 1) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const ch = word[i];
      const existing = grid.get(key(rr, cc));

      if (existing !== undefined) {
        if (existing !== ch) return { ok: false, score: 0 };
        intersections += 1;
      } else {
        if (grid.has(key(rr - pr, cc - pc)) || grid.has(key(rr + pr, cc + pc))) {
          return { ok: false, score: 0 };
        }
      }
    }

    if (placed.length > 0 && intersections === 0) {
      return { ok: false, score: 0 };
    }

    if (grid.size > 0) {
      const b = getBounds();
      minR = Math.min(minR, b.rMin);
      maxR = Math.max(maxR, b.rMax);
      minC = Math.min(minC, b.cMin);
      maxC = Math.max(maxC, b.cMax);
    }

    const spanH = maxR - minR + 1;
    const spanW = maxC - minC + 1;
    if (spanH > maxSize || spanW > maxSize) {
      return { ok: false, score: 0 };
    }

    const score = intersections * 45 - spanH * spanW * 0.45 - Math.abs(spanH - spanW) * 1.5;
    return { ok: true, score };
  };

  const doPlace = (entry, r, c, dir) => {
    const dr = dir === "H" ? 0 : 1;
    const dc = dir === "H" ? 1 : 0;
    for (let i = 0; i < entry.norm.length; i += 1) {
      grid.set(key(r + dr * i, c + dc * i), entry.norm[i]);
    }
    placed.push({ entry, norm: entry.norm, row: r, col: c, dir });
  };

  doPlace(limpos[0], 0, 0, "H");
  let rest = limpos.slice(1);

  for (let pass = 0; pass < 4; pass += 1) {
    const nextRest = [];
    for (const entry of rest) {
      const w = entry.norm;
      let best = null;
      for (let i = 0; i < w.length; i += 1) {
        const ch = w[i];
        for (const [k, gch] of grid.entries()) {
          if (gch !== ch) continue;
          const [gr, gc] = k.split(",").map(Number);
          for (const dir of ["H", "V"]) {
            const sr = dir === "H" ? gr : gr - i;
            const sc = dir === "H" ? gc - i : gc;
            const res = canPlace(w, sr, sc, dir);
            if (res.ok && (!best || res.score > best.score)) {
              best = { score: res.score, row: sr, col: sc, dir };
            }
          }
        }
      }
      if (best) {
        doPlace(entry, best.row, best.col, best.dir);
      } else {
        nextRest.push(entry);
      }
    }
    rest = nextRest;
    if (rest.length === 0) break;
  }

  const b = getBounds();
  const rows = b.rMax - b.rMin + 1;
  const cols = b.cMax - b.cMin + 1;

  const cells = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      ativo: false,
      solucao: "",
      numero: null,
      palavras: []
    }))
  );

  for (const p of placed) {
    p.row -= b.rMin;
    p.col -= b.cMin;
  }

  // Numeração padrão de palavras cruzadas (cima para baixo, esquerda para direita)
  const startsMap = new Map();
  for (const p of placed) {
    const sk = key(p.row, p.col);
    if (!startsMap.has(sk)) startsMap.set(sk, []);
    startsMap.get(sk).push(p);
  }

  let numAtual = 1;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const lista = startsMap.get(key(r, c));
      if (lista && lista.length > 0) {
        for (const p of lista) {
          p.numero = numAtual;
        }
        cells[r][c].numero = numAtual;
        numAtual += 1;
      }
    }
  }

  const palavrasFinal = placed.map((p, idx) => {
    const id = `${p.dir}-${p.numero}-${idx}`;
    const dr = p.dir === "H" ? 0 : 1;
    const dc = p.dir === "H" ? 1 : 0;
    const coords = [];
    for (let i = 0; i < p.norm.length; i += 1) {
      const rr = p.row + dr * i;
      const cc = p.col + dc * i;
      cells[rr][cc].ativo = true;
      cells[rr][cc].solucao = p.norm[i];
      cells[rr][cc].palavras.push(id);
      coords.push({ r: rr, c: cc });
    }
    return {
      id,
      numero: p.numero,
      dir: p.dir,
      row: p.row,
      col: p.col,
      norm: p.norm,
      exibicao: p.entry.exibicao,
      dica: p.entry.dica,
      fonte: p.entry.fonte,
      localizacao: p.entry.localizacao,
      coords
    };
  });

  palavrasFinal.sort((a, b) => a.numero - b.numero || (a.dir === "H" ? -1 : 1));

  return { rows, cols, cells, palavras: palavrasFinal };
}

/**
 * Extrai automaticamente termos + dicas a partir de qualquer baralho JSON importado.
 */
export function extrairTermosDeBaralho(deckData) {
  if (!deckData || !Array.isArray(deckData.cartas)) return [];

  // Se o próprio baralho já trouxer um array opcional `cruzadas`, usa direto
  if (Array.isArray(deckData.cruzadas) && deckData.cruzadas.length >= 4) {
    return deckData.cruzadas;
  }

  const candidatos = [];
  const usados = new Set();

  for (const c of deckData.cartas) {
    const fonte = c.verso?.fonteArtigo?.referencia || deckData.baralho?.titulo || "";
    const localizacao = c.verso?.fonteArtigo?.localizacao || c.codigo || "";

    // Extrai palavras significativas do tema e da respostaAberta
    const bruto = `${c.tema || ""} ${c.respostaAberta || ""}`;
    const tokens = bruto.match(/[A-Za-zÀ-ÖØ-öø-ÿ]{4,14}/g) || [];
    let escolhida = null;

    for (const tk of tokens) {
      const norm = normalizarPalavraCruzada(tk);
      if (norm.length >= 5 && norm.length <= 13 && !STOPWORDS_PT.has(norm) && !usados.has(norm)) {
        escolhida = { original: tk.toUpperCase(), norm };
        break;
      }
    }

    if (escolhida) {
      usados.add(escolhida.norm);
      const regexOcultar = new RegExp(escolhida.original.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      const baseDica = (c.respostaAberta || c.enunciado || "").replace(regexOcultar, "_____");
      const dicaCurta = baseDica.length > 155 ? `${baseDica.slice(0, 152).trim()}...` : baseDica;
      candidatos.push({
        palavra: escolhida.norm,
        exibicao: escolhida.original,
        dica: `${c.codigo ? `[${c.codigo}] ` : ""}${dicaCurta}`,
        fonte,
        localizacao
      });
    }
    if (candidatos.length >= 12) break;
  }

  return candidatos;
}

function criarEl(tag, { className, text, attrs } = {}, children = []) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
  }
  for (const ch of children) {
    if (ch) el.appendChild(ch);
  }
  return el;
}

export class CrosswordModule {
  constructor({ mostrarToast, a11y, getCatalogo, carregarBaralhoCompleto, onFicharTermo }) {
    this._toast = mostrarToast;
    this._a11y = a11y;
    this._getCatalogo = getCatalogo;
    this._carregarBaralhoCompleto = carregarBaralhoCompleto;
    this._onFicharTermo = onFicharTermo;

    this._curadas = [];
    this._puzzleAtual = null;
    this._grade = null;
    this._estadoSalvo = getCrosswordState();
    this._entradas = {}; // "r,c" -> "A"
    this._verificadas = {}; // "r,c" -> "ok" | "err" | "reveal"
    this._palavraAtivaId = null;
    this._celulaAtiva = null; // { r, c }
    this._direcaoAtiva = "H";
    this._inputsMap = new Map(); // "r,c" -> HTMLInputElement
    this._ajudasUsadas = 0;

    this._dom = {
      selectPuzzle: document.getElementById("cw-select-puzzle"),
      selectDeckGen: document.getElementById("cw-select-deck"),
      btnGerarDeck: document.getElementById("btn-cw-gerar-deck"),
      tituloAtivo: document.getElementById("cw-titulo-ativo"),
      metaAtivo: document.getElementById("cw-meta-ativo"),
      progressoLabel: document.getElementById("cw-progresso-label"),
      barraProgresso: document.getElementById("cw-barra-progresso"),
      dicaAtivaDir: document.getElementById("cw-dica-ativa-dir"),
      dicaAtivaTexto: document.getElementById("cw-dica-ativa-texto"),
      btnTrocarDir: document.getElementById("btn-cw-trocar-dir"),
      gradeContainer: document.getElementById("cw-grade"),
      listaHorizontais: document.getElementById("cw-lista-h"),
      listaVerticais: document.getElementById("cw-lista-v"),
      btnVerificar: document.getElementById("btn-cw-verificar"),
      btnRevelarLetra: document.getElementById("btn-cw-revelar-letra"),
      btnRevelarPalavra: document.getElementById("btn-cw-revelar-palavra"),
      btnLimpar: document.getElementById("btn-cw-limpar"),
      bannerConcluida: document.getElementById("cw-banner-concluida"),
      textoConcluida: document.getElementById("cw-texto-concluida"),
      fonteAtivaBox: document.getElementById("cw-fonte-ativa"),
      fonteAtivaTexto: document.getElementById("cw-fonte-ativa-texto"),
      btnFicharTermo: document.getElementById("btn-cw-fichar")
    };

    this._vincularEventos();
  }

  async inicializar() {
    try {
      const resp = await fetch("./estudos/cruzadas.json");
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data.cruzadas)) {
          this._curadas = data.cruzadas;
        }
      }
    } catch {
      // Offline sem cache prévio: mantém fallback vazio até carregar catálogo
    }
    this._popularSeletores();
    if (this._curadas.length > 0 && !this._puzzleAtual) {
      this.carregarPuzzle(this._curadas[0]);
    }
  }

  recarregarDoStorage() {
    this._estadoSalvo = getCrosswordState();
    if (this._puzzleAtual) {
      this.carregarPuzzle(this._puzzleAtual);
    }
  }

  atualizarListaBaralhos() {
    const sel = this._dom.selectDeckGen;
    const atual = sel.value;
    const cat = this._getCatalogo();
    sel.replaceChildren(criarEl("option", { text: "Escolher baralho da Estante...", attrs: { value: "" } }));
    for (const item of cat) {
      sel.appendChild(
        criarEl("option", {
          text: `${item.disciplina} — ${item.titulo}`,
          attrs: { value: item.id }
        })
      );
    }
    if (cat.some((i) => i.id === atual)) sel.value = atual;
  }

  _popularSeletores() {
    const sel = this._dom.selectPuzzle;
    sel.replaceChildren();
    for (const pz of this._curadas) {
      sel.appendChild(
        criarEl("option", {
          text: `${pz.titulo} (${pz.termos.length} termos)`,
          attrs: { value: pz.id }
        })
      );
    }
    this.atualizarListaBaralhos();
  }

  _vincularEventos() {
    const d = this._dom;

    d.selectPuzzle.addEventListener("change", () => {
      const alvo = this._curadas.find((p) => p.id === d.selectPuzzle.value);
      if (alvo) this.carregarPuzzle(alvo);
    });

    d.btnGerarDeck.addEventListener("click", async () => {
      await this.gerarDeBaralhoPorId(d.selectDeckGen.value);
    });

    d.btnTrocarDir.addEventListener("click", () => this._alternarDirecao());

    d.btnVerificar.addEventListener("click", () => this._verificarGrade());
    d.btnRevelarLetra.addEventListener("click", () => this._revelarLetraAtiva());
    d.btnRevelarPalavra.addEventListener("click", () => this._revelarPalavraAtiva());
    d.btnLimpar.addEventListener("click", () => this._limparGrade());

    d.btnFicharTermo.addEventListener("click", () => {
      const p = this._obterPalavraAtiva();
      if (!p) return;
      const ok = this._onFicharTermo({
        disciplina: this._puzzleAtual?.disciplina || "Palavras Cruzadas",
        codigo: `CW-${p.numero}${p.dir}`,
        tema: p.exibicao,
        referencia: p.fonte || this._puzzleAtual?.titulo || "",
        localizacao: p.localizacao || "",
        texto: `${p.exibicao}: ${p.dica}`
      });
      if (ok) {
        this._toast(`Termo "${p.exibicao}" salvo na aba Apontamentos!`);
      }
    });
  }

  listarCuradas() {
    return this._curadas.map((p) => ({
      id: p.id,
      titulo: p.titulo || "Cruzada",
      disciplina: p.disciplina || "Geral",
      nivel: p.nivel || "",
      totalPalavras: Array.isArray(p.termos) ? p.termos.length : 0
    }));
  }

  selecionarCuradaPorId(id) {
    const alvo = this._curadas.find((p) => p.id === id);
    if (!alvo) return false;
    this._dom.selectPuzzle.value = alvo.id;
    this.carregarPuzzle(alvo);
    return true;
  }

  async gerarDeBaralhoPorId(deckId) {
    if (!deckId) {
      this._toast("Selecione um baralho da Estante para gerar a cruzada.");
      return false;
    }
    this._dom.selectDeckGen.value = deckId;
    const deckData = await this._carregarBaralhoCompleto(deckId);
    if (!deckData) {
      this._toast("Não foi possível carregar este baralho.");
      return false;
    }
    const termos = extrairTermosDeBaralho(deckData);
    if (termos.length < 3) {
      this._toast("Este baralho tem poucas cartas para gerar uma grade de cruzadas (mínimo 3).");
      return false;
    }
    const puzzleDinamico = {
      id: `cw-deck-${deckData.baralho.id}`,
      titulo: `Cruzada Automática · ${deckData.baralho.titulo}`,
      disciplina: deckData.baralho.disciplina,
      nivel: `Gerada do baralho · ${termos.length} termos`,
      termos
    };
    this.carregarPuzzle(puzzleDinamico);
    this._toast("Palavras cruzadas geradas a partir do baralho!");
    return true;
  }

  carregarPuzzle(puzzle) {
    const grade = resolverGradeCruzada(puzzle.termos, 15);
    if (!grade || grade.palavras.length === 0) {
      this._toast("Não foi possível montar uma grade válida com os termos fornecidos.");
      return;
    }

    this._puzzleAtual = puzzle;
    this._grade = grade;

    const salvo = this._estadoSalvo[puzzle.id] || {};
    this._entradas = { ...(salvo.entradas || {}) };
    this._verificadas = { ...(salvo.verificadas || {}) };
    this._ajudasUsadas = Number(salvo.ajudasUsadas) || 0;

    this._dom.tituloAtivo.textContent = puzzle.titulo;
    this._dom.metaAtivo.textContent = `${puzzle.disciplina} · ${grade.palavras.length} palavras cruzadas (${grade.rows}×${grade.cols})`;

    const primeira = grade.palavras[0];
    this._palavraAtivaId = primeira.id;
    this._direcaoAtiva = primeira.dir;
    this._celulaAtiva = { r: primeira.row, c: primeira.col };

    this._renderGrade();
    this._renderDicas();
    this._atualizarDestaquesEProgresso();
  }

  _persistir() {
    if (!this._puzzleAtual) return;
    this._estadoSalvo[this._puzzleAtual.id] = {
      entradas: { ...this._entradas },
      verificadas: { ...this._verificadas },
      ajudasUsadas: this._ajudasUsadas,
      atualizadoEm: new Date().toISOString()
    };
    saveCrosswordState(this._estadoSalvo);
  }

  _obterPalavraAtiva() {
    if (!this._grade || !this._palavraAtivaId) return null;
    return this._grade.palavras.find((p) => p.id === this._palavraAtivaId) || null;
  }

  _palavrasNaCelula(r, c) {
    if (!this._grade) return [];
    const cell = this._grade.cells[r]?.[c];
    if (!cell || !cell.ativo) return [];
    return cell.palavras
      .map((id) => this._grade.palavras.find((p) => p.id === id))
      .filter(Boolean);
  }

  _selecionarCelula(r, c, alternarSeMesma = false) {
    const lista = this._palavrasNaCelula(r, c);
    if (lista.length === 0) return;

    const mesma = this._celulaAtiva && this._celulaAtiva.r === r && this._celulaAtiva.c === c;
    if (mesma && alternarSeMesma && lista.length > 1) {
      const outra = lista.find((p) => p.id !== this._palavraAtivaId) || lista[0];
      this._palavraAtivaId = outra.id;
      this._direcaoAtiva = outra.dir;
    } else {
      const pref = lista.find((p) => p.dir === this._direcaoAtiva) || lista[0];
      this._palavraAtivaId = pref.id;
      this._direcaoAtiva = pref.dir;
    }
    this._celulaAtiva = { r, c };
    this._atualizarDestaquesEProgresso();

    const inp = this._inputsMap.get(`${r},${c}`);
    if (inp && document.activeElement !== inp) {
      inp.focus({ preventScroll: true });
    }
  }

  _alternarDirecao() {
    if (!this._celulaAtiva) return;
    this._selecionarCelula(this._celulaAtiva.r, this._celulaAtiva.c, true);
  }

  _selecionarPalavraPorId(id) {
    const p = this._grade?.palavras.find((x) => x.id === id);
    if (!p) return;
    this._palavraAtivaId = p.id;
    this._direcaoAtiva = p.dir;
    // Foca primeira célula vazia da palavra, ou a primeira célula se já preenchida
    const vazia = p.coords.find(({ r, c }) => !this._entradas[`${r},${c}`]);
    const alvo = vazia || p.coords[0];
    this._celulaAtiva = { r: alvo.r, c: alvo.c };
    this._atualizarDestaquesEProgresso();
    const inp = this._inputsMap.get(`${alvo.r},${alvo.c}`);
    if (inp) inp.focus({ preventScroll: true });
  }

  _renderGrade() {
    const g = this._grade;
    const container = this._dom.gradeContainer;
    this._inputsMap.clear();
    container.replaceChildren();

    // Largura de colunas controlada por classe CSS (zero inline style — 100% CSP)
    const clampedCols = Math.max(8, Math.min(16, g.cols));
    container.className = `cw-grid cw-cols-${clampedCols}`;

    for (let r = 0; r < g.rows; r += 1) {
      for (let c = 0; c < g.cols; c += 1) {
        const cell = g.cells[r][c];
        if (!cell.ativo) {
          container.appendChild(criarEl("div", { className: "cw-cell is-block", attrs: { "aria-hidden": "true" } }));
          continue;
        }

        const k = `${r},${c}`;
        const val = this._entradas[k] || "";

        const inp = criarEl("input", {
          className: "cw-input",
          attrs: {
            type: "text",
            inputmode: "text",
            maxlength: "2",
            autocomplete: "off",
            autocorrect: "off",
            spellcheck: "false",
            "aria-label": `Linha ${r + 1}, coluna ${c + 1}${cell.numero ? `, início da palavra ${cell.numero}` : ""}`,
            "data-r": String(r),
            "data-c": String(c)
          }
        });
        inp.value = val;

        inp.addEventListener("focus", () => {
          if (!this._celulaAtiva || this._celulaAtiva.r !== r || this._celulaAtiva.c !== c) {
            this._selecionarCelula(r, c, false);
          }
        });

        inp.addEventListener("click", () => {
          this._selecionarCelula(r, c, true);
        });

        inp.addEventListener("input", () => {
          const limpo = normalizarPalavraCruzada(inp.value);
          const letra = limpo.slice(-1);
          inp.value = letra;
          if (letra) {
            this._entradas[k] = letra;
            delete this._verificadas[k];
            this._persistir();
            this._avancarNaPalavra(r, c, 1);
            this._checarConclusaoPalavraEGrade();
          } else {
            delete this._entradas[k];
            delete this._verificadas[k];
            this._persistir();
          }
          this._atualizarDestaquesEProgresso();
        });

        inp.addEventListener("keydown", (e) => {
          if (e.key === "Backspace") {
            if (!inp.value) {
              e.preventDefault();
              this._avancarNaPalavra(r, c, -1, true);
            } else {
              delete this._entradas[k];
              delete this._verificadas[k];
              this._persistir();
              this._atualizarDestaquesEProgresso();
            }
          } else if (e.key === " ") {
            e.preventDefault();
            this._alternarDirecao();
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            this._moverSeta(r, c, 0, 1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            this._moverSeta(r, c, 0, -1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            this._moverSeta(r, c, 1, 0);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            this._moverSeta(r, c, -1, 0);
          }
        });

        this._inputsMap.set(k, inp);

        const wrap = criarEl(
          "div",
          {
            className: "cw-cell is-letter",
            attrs: { "data-cell-key": k }
          },
          [
            cell.numero ? criarEl("span", { className: "cw-num", text: String(cell.numero), attrs: { "aria-hidden": "true" } }) : null,
            inp
          ]
        );
        container.appendChild(wrap);
      }
    }
  }

  _avancarNaPalavra(r, c, passo, apagarAnterior = false) {
    const p = this._obterPalavraAtiva();
    if (!p) return;
    const idx = p.coords.findIndex((pt) => pt.r === r && pt.c === c);
    if (idx < 0) return;
    const nextIdx = idx + passo;
    if (nextIdx >= 0 && nextIdx < p.coords.length) {
      const alvo = p.coords[nextIdx];
      this._celulaAtiva = { r: alvo.r, c: alvo.c };
      const inp = this._inputsMap.get(`${alvo.r},${alvo.c}`);
      if (apagarAnterior && inp) {
        inp.value = "";
        delete this._entradas[`${alvo.r},${alvo.c}`];
        delete this._verificadas[`${alvo.r},${alvo.c}`];
        this._persistir();
      }
      if (inp) inp.focus({ preventScroll: true });
      this._atualizarDestaquesEProgresso();
    }
  }

  _moverSeta(r, c, dr, dc) {
    const g = this._grade;
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < g.rows && nc >= 0 && nc < g.cols) {
      if (g.cells[nr][nc].ativo) {
        this._direcaoAtiva = dr !== 0 ? "V" : "H";
        this._selecionarCelula(nr, nc, false);
        return;
      }
      nr += dr;
      nc += dc;
    }
  }

  _palavraEstaCorreta(p) {
    return p.coords.every(({ r, c }, idx) => (this._entradas[`${r},${c}`] || "") === p.norm[idx]);
  }

  _checarConclusaoPalavraEGrade() {
    const p = this._obterPalavraAtiva();
    if (p && this._palavraEstaCorreta(p)) {
      this._a11y.tocarFeedback("correct");
    }
    const todas = this._grade.palavras.every((w) => this._palavraEstaCorreta(w));
    if (todas) {
      this._a11y.tocarFeedback("bell");
      this._toast("Parabéns! Palavras cruzadas concluídas com 100% de precisão!");
    }
  }

  _renderDicas() {
    const d = this._dom;
    d.listaHorizontais.replaceChildren();
    d.listaVerticais.replaceChildren();

    for (const p of this._grade.palavras) {
      const btn = criarEl(
        "button",
        {
          className: "cw-clue-item",
          attrs: { type: "button", "data-clue-id": p.id }
        },
        [
          criarEl("span", { className: "cw-clue-num", text: `${p.numero}.` }),
          criarEl("span", { className: "cw-clue-text", text: p.dica }),
          criarEl("span", { className: "cw-clue-len", text: `${p.norm.length} letras` })
        ]
      );
      btn.addEventListener("click", () => this._selecionarPalavraPorId(p.id));
      if (p.dir === "H") {
        d.listaHorizontais.appendChild(btn);
      } else {
        d.listaVerticais.appendChild(btn);
      }
    }
  }

  _atualizarDestaquesEProgresso() {
    if (!this._grade) return;
    const pAtiva = this._obterPalavraAtiva();
    const coordsAtivas = new Set((pAtiva?.coords || []).map(({ r, c }) => `${r},${c}`));
    const ativaKey = this._celulaAtiva ? `${this._celulaAtiva.r},${this._celulaAtiva.c}` : "";

    // Atualiza visual das células
    for (const node of this._dom.gradeContainer.querySelectorAll(".cw-cell.is-letter")) {
      const k = node.getAttribute("data-cell-key");
      const status = this._verificadas[k] || "";
      node.classList.toggle("is-word-active", coordsAtivas.has(k));
      node.classList.toggle("is-cell-active", k === ativaKey);
      node.classList.toggle("is-ok", status === "ok");
      node.classList.toggle("is-err", status === "err");
      node.classList.toggle("is-reveal", status === "reveal");
    }

    // Atualiza barra de dica ativa
    if (pAtiva) {
      const dirTxt = pAtiva.dir === "H" ? "→ Horizontal" : "↓ Vertical";
      this._dom.dicaAtivaDir.textContent = `${pAtiva.numero} · ${dirTxt} (${pAtiva.norm.length} letras)`;
      this._dom.dicaAtivaTexto.textContent = pAtiva.dica;

      const resolvida = this._palavraEstaCorreta(pAtiva);
      if (pAtiva.fonte || pAtiva.localizacao) {
        this._dom.fonteAtivaBox.hidden = false;
        const meta = [pAtiva.fonte, pAtiva.localizacao].filter(Boolean).join(" · ");
        this._dom.fonteAtivaTexto.textContent = resolvida
          ? `Termo confirmado: ${pAtiva.exibicao} — Fonte: ${meta}`
          : `Rastreabilidade desta pista: ${meta}`;
      } else {
        this._dom.fonteAtivaBox.hidden = true;
      }
    }

    // Atualiza lista de dicas e progresso geral
    let resolvidas = 0;
    for (const p of this._grade.palavras) {
      const ok = this._palavraEstaCorreta(p);
      if (ok) resolvidas += 1;
      const btn = document.querySelector(`[data-clue-id="${p.id}"]`);
      if (btn) {
        btn.classList.toggle("is-active", p.id === this._palavraAtivaId);
        btn.classList.toggle("is-solved", ok);
      }
    }

    const total = this._grade.palavras.length;
    const pct = total > 0 ? Math.round((resolvidas / total) * 100) : 0;
    this._dom.progressoLabel.textContent = `${resolvidas} de ${total} palavras corretas (${pct}%) · Ajudas: ${this._ajudasUsadas}`;
    this._dom.barraProgresso.value = pct;

    const concluida = total > 0 && resolvidas === total;
    this._dom.bannerConcluida.hidden = !concluida;
    if (concluida) {
      this._dom.textoConcluida.textContent = `Você dominou todas as ${total} palavras deste desafio com ${this._ajudasUsadas} ajuda(s) usada(s).`;
    }
  }

  _verificarGrade() {
    if (!this._grade) return;
    let certas = 0;
    let erradas = 0;
    for (let r = 0; r < this._grade.rows; r += 1) {
      for (let c = 0; c < this._grade.cols; c += 1) {
        const cell = this._grade.cells[r][c];
        if (!cell.ativo) continue;
        const k = `${r},${c}`;
        const val = this._entradas[k] || "";
        if (!val) continue;
        if (val === cell.solucao) {
          if (this._verificadas[k] !== "reveal") this._verificadas[k] = "ok";
          certas += 1;
        } else {
          this._verificadas[k] = "err";
          erradas += 1;
        }
      }
    }
    this._persistir();
    this._atualizarDestaquesEProgresso();
    this._a11y.tocarFeedback(erradas === 0 && certas > 0 ? "correct" : "hint");
    this._toast(
      erradas === 0 && certas > 0
        ? `Verificação: ${certas} letra(s) correta(s) e nenhum erro!`
        : `Verificação: ${certas} correta(s) e ${erradas} incorreta(s) marcadas.`
    );
  }

  _revelarLetraAtiva() {
    if (!this._grade || !this._celulaAtiva) return;
    const { r, c } = this._celulaAtiva;
    const cell = this._grade.cells[r]?.[c];
    if (!cell || !cell.ativo) return;
    const k = `${r},${c}`;
    this._entradas[k] = cell.solucao;
    this._verificadas[k] = "reveal";
    this._ajudasUsadas += 1;
    const inp = this._inputsMap.get(k);
    if (inp) inp.value = cell.solucao;
    this._persistir();
    this._a11y.tocarFeedback("hint");
    this._avancarNaPalavra(r, c, 1);
    this._checarConclusaoPalavraEGrade();
    this._atualizarDestaquesEProgresso();
  }

  _revelarPalavraAtiva() {
    const p = this._obterPalavraAtiva();
    if (!p) return;
    for (let i = 0; i < p.coords.length; i += 1) {
      const { r, c } = p.coords[i];
      const k = `${r},${c}`;
      this._entradas[k] = p.norm[i];
      this._verificadas[k] = "reveal";
      const inp = this._inputsMap.get(k);
      if (inp) inp.value = p.norm[i];
    }
    this._ajudasUsadas += 1;
    this._persistir();
    this._a11y.tocarFeedback("hint");
    this._checarConclusaoPalavraEGrade();
    this._atualizarDestaquesEProgresso();
    this._toast(`Palavra revelada: ${p.exibicao}`);
  }

  _limparGrade() {
    if (!this._grade) return;
    this._entradas = {};
    this._verificadas = {};
    this._ajudasUsadas = 0;
    for (const inp of this._inputsMap.values()) {
      inp.value = "";
    }
    this._persistir();
    this._atualizarDestaquesEProgresso();
    this._toast("Grade limpa. Pronta para nova tentativa.");
  }
}
