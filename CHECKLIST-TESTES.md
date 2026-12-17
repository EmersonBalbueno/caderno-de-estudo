# Checklist de Testes Manuais — Caderno de Estudo (v4.0.0 — Edição Futurista Metálica)

> **Nota Técnica:** Validar em navegador real (desktop e mobile), leitor de tela e Lighthouse após publicar em HTTPS (GitHub Pages).

- [ ] **Coerência de fundo nas 3 paletas em TODAS as abas:** alterne entre **Petróleo**, **Clássico** e **Acervo** e navegue pelas 5 abas (`Estante`, `Cruzadas`, `Apontamentos`, `Agenda`, `Pesquisa & Bases`) e pela tela de `Estudo`; confirme que o fundo suave acompanha integralmente a paleta escolhida em todos os modos (Claro e Noturno).
- [ ] **Acabamento metálico futurista:** verifique a visibilidade equilibrada das ranhuras de **terracota metálica**, **grafite preto metálico** e **prateado metálico**, as cantoneiras chanfradas (`cantoneira-futurista.svg`), a estante futurista na capa e os **ícones dourados metálicos** bem destacados.
- [ ] **Palavras Cruzadas (curadas + gerador de baralhos):**
  - Abra a aba **Cruzadas** e jogue a grade de **Serviço de Referência & IA (Mattos & Prudencio, 2026)**; teste digitar letras com/sem acento, alternar direção com `Espaço` ou segundo clique, navegar com setas, **Verificar grade**, **Revelar letra**, **Revelar palavra** e **Fichar termo**.
  - Recarregue a página (`F5`) e confirme que as letras digitadas persistiram no `localStorage`.
  - Selecione qualquer baralho no seletor **Ou gerar automaticamente de um baralho**, clique em **Gerar grade** e confirme a montagem de uma grade 2D válida.
- [ ] **Moldura futurista das cartas + Vide Verso:** abra `SRIA-01` (Fácil), `SRIA-07` (Média), `SRIA-13` (Difícil) e uma **Carta Branca**; confirme o selo hexagonal chanfrado, a tira futurista de 84px, o fundo suave da paleta da carta e o bloco **Vide Verso** com **Copiar trecho** e **Fichar nos Apontamentos**.
- [ ] **Integridade técnica (P0/P1) e Offline (`sw.js` v6):** teste trava de clique duplo, 50/50 + `F5`, Backup portátil (incluindo estado das Cruzadas) e modo Offline no DevTools.
