const KEY_PREFS = "caderno_estudo_prefs_v1";
const KEY_PROGRESS = "caderno_estudo_progresso_v1";
const KEY_IMPORTED = "caderno_estudo_importados_v1";

const DEFAULT_PREFS = {
  theme: "auto",
  fontScale: "md",
  soundEnabled: true,
  ttsMuted: false
};

function safeReadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return structuredClone(fallback);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function safeWriteJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getPrefs() {
  return { ...DEFAULT_PREFS, ...safeReadJSON(KEY_PREFS, DEFAULT_PREFS) };
}

export function savePrefs(partial) {
  const next = { ...getPrefs(), ...partial };
  safeWriteJSON(KEY_PREFS, next);
  return next;
}

export function getAllProgress() {
  return safeReadJSON(KEY_PROGRESS, {});
}

export function getDeckProgress(baralhoId) {
  const all = getAllProgress();
  return all[baralhoId] ? { ...all[baralhoId] } : {};
}

export function saveCardProgress(baralhoId, cartaId, cardProgress) {
  const all = getAllProgress();
  if (!all[baralhoId] || typeof all[baralhoId] !== "object") {
    all[baralhoId] = {};
  }
  all[baralhoId][cartaId] = {
    status: cardProgress.status || "nova",
    tentativas: Number(cardProgress.tentativas) || 0,
    acertosSemAjuda: Number(cardProgress.acertosSemAjuda) || 0,
    emRevisao: Boolean(cardProgress.emRevisao),
    ultimaRespostaEm: cardProgress.ultimaRespostaEm || null
  };
  return safeWriteJSON(KEY_PROGRESS, all);
}

export function getImportedDecksMap() {
  return safeReadJSON(KEY_IMPORTED, {});
}

export function saveImportedDeck(deckData) {
  const map = getImportedDecksMap();
  map[deckData.baralho.id] = deckData;
  return safeWriteJSON(KEY_IMPORTED, map);
}

export function removeImportedDeck(baralhoId) {
  const map = getImportedDecksMap();
  if (Object.prototype.hasOwnProperty.call(map, baralhoId)) {
    delete map[baralhoId];
    return safeWriteJSON(KEY_IMPORTED, map);
  }
  return false;
}

export function validarBaralhoJSON(data) {
  const erros = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { valido: false, erros: ["O arquivo precisa ser um objeto JSON válido."] };
  }

  if (typeof data.schemaVersion !== "string" || !data.schemaVersion.trim()) {
    erros.push("Campo obrigatório ausente: schemaVersion.");
  }

  const b = data.baralho;
  if (!b || typeof b !== "object") {
    erros.push("Objeto obrigatório ausente: baralho.");
  } else {
    for (const campo of ["id", "titulo", "disciplina", "periodo", "prova"]) {
      if (typeof b[campo] !== "string" || !b[campo].trim()) {
        erros.push(`Campo obrigatório ausente ou inválido em baralho: ${campo}.`);
      }
    }
    if (!b.artigoBase || typeof b.artigoBase.referencia !== "string" || !b.artigoBase.referencia.trim()) {
      erros.push("Campo obrigatório ausente: baralho.artigoBase.referencia.");
    }
  }

  if (!Array.isArray(data.cartas) || data.cartas.length === 0) {
    erros.push("O baralho deve conter um array 'cartas' com pelo menos 1 carta.");
  } else {
    const validDiff = new Set(["facil", "media", "dificil"]);
    const validKeys = new Set(["A", "B", "C", "D"]);
    const seenIds = new Set();

    data.cartas.forEach((c, idx) => {
      const prefix = `Carta #${idx + 1}`;
      if (!c || typeof c !== "object") {
        erros.push(`${prefix}: estrutura inválida.`);
        return;
      }
      if (typeof c.id !== "string" || !c.id.trim()) {
        erros.push(`${prefix}: campo 'id' obrigatório.`);
      } else if (seenIds.has(c.id)) {
        erros.push(`${prefix}: id duplicado '${c.id}'.`);
      } else {
        seenIds.add(c.id);
      }
      for (const f of ["codigo", "tema", "enunciado", "respostaAberta"]) {
        if (typeof c[f] !== "string" || !c[f].trim()) {
          erros.push(`${prefix}: campo '${f}' obrigatório.`);
        }
      }
      if (!validDiff.has(c.dificuldade)) {
        erros.push(`${prefix}: 'dificuldade' deve ser 'facil', 'media' ou 'dificil'.`);
      }
      if (!c.quiz || !c.quiz.alternativas || typeof c.quiz.alternativas !== "object") {
        erros.push(`${prefix}: 'quiz.alternativas' obrigatório.`);
      } else {
        for (const k of ["A", "B", "C", "D"]) {
          if (typeof c.quiz.alternativas[k] !== "string" || !c.quiz.alternativas[k].trim()) {
            erros.push(`${prefix}: alternativa '${k}' ausente.`);
          }
        }
      }
      if (!c.quiz || !validKeys.has(c.quiz.gabarito)) {
        erros.push(`${prefix}: 'quiz.gabarito' deve ser A, B, C ou D.`);
      }
      if (!c.ajudas || typeof c.ajudas.dicaConceitual !== "string" || typeof c.ajudas.pistaArtigo !== "string") {
        erros.push(`${prefix}: 'ajudas.dicaConceitual' e 'ajudas.pistaArtigo' são obrigatórios.`);
      }
      if (!c.verso || typeof c.verso.justificativaCorreta !== "string" || !c.verso.justificativaCorreta.trim()) {
        erros.push(`${prefix}: 'verso.justificativaCorreta' obrigatório.`);
      }
      if (!c.verso || !c.verso.fonteArtigo || typeof c.verso.fonteArtigo.referencia !== "string") {
        erros.push(`${prefix}: 'verso.fonteArtigo.referencia' obrigatório.`);
      }
      if (c.verso && c.verso.errosDasDemais != null && (typeof c.verso.errosDasDemais !== "object" || Array.isArray(c.verso.errosDasDemais))) {
        erros.push(`${prefix}: 'verso.errosDasDemais', quando presente, deve ser um objeto.`);
      }
      if (c.verso && c.verso.fontesComplementares != null && !Array.isArray(c.verso.fontesComplementares)) {
        erros.push(`${prefix}: 'verso.fontesComplementares', quando presente, deve ser um array.`);
      }
    });
  }

  return { valido: erros.length === 0, erros };
}

export function criarModeloJSON() {
  return {
    schemaVersion: "1.0.0",
    baralho: {
      id: "modelo-disciplina-artigo-01",
      titulo: "Título do Artigo ou Unidade de Estudo",
      disciplina: "Nome da Disciplina",
      periodo: "2026.2",
      prova: "P1",
      artigoBase: {
        referencia: "SOBRENOME, Nome. Título do artigo. Periódico, ano.",
        observacao: "Opcional: notas sobre edição ou recorte."
      },
      tags: ["unidade-1", "revisao"],
      atualizadoEm: "2026-12-16"
    },
    cartas: [
      {
        id: "modelo-001",
        codigo: "MOD-01",
        tema: "Conceito central do texto",
        dificuldade: "facil",
        enunciado: "Enunciado claro e objetivo baseado estritamente no artigo estudado.",
        respostaAberta: "Síntese esperada para autoavaliação no Modo Flashcard.",
        quiz: {
          alternativas: {
            A: "Alternativa incorreta A.",
            B: "Alternativa correta B.",
            C: "Alternativa incorreta C.",
            D: "Alternativa incorreta D."
          },
          gabarito: "B",
          eliminarNo5050: ["A", "D"]
        },
        ajudas: {
          dicaConceitual: "Direcionamento conceitual sem entregar a resposta.",
          pistaArtigo: "Seção 1 — Introdução do artigo."
        },
        verso: {
          justificativaCorreta: "Explicação objetiva de por que B está correta segundo o artigo.",
          errosDasDemais: {
            A: "Motivo resumido pelo qual A está incorreta.",
            C: "Motivo resumido pelo qual C está incorreta.",
            D: "Motivo resumido pelo qual D está incorreta."
          },
          fonteArtigo: {
            referencia: "SOBRENOME (ano)",
            localizacao: "Seção 1, p. 12"
          },
          fontesComplementares: []
        },
        extensoes: {}
      }
    ]
  };
}
