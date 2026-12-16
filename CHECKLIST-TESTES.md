# Checklist de Testes Manuais — Caderno de Estudo (v2.0.0)

> **Nota Técnica:** Validar em navegador real (desktop e mobile), leitor de tela (NVDA/VoiceOver/TalkBack) e Lighthouse após publicar em HTTPS (GitHub Pages) ou `localhost`.

## 1. Motor de Estudo & Integridade (P0 / P1)
- [ ] **Trava de clique duplo (P0):** abra `MOD-01` ou `SRIA-01` no Modo Quiz, clique duas vezes rapidamente na mesma alternativa e verifique no `localStorage` (`caderno_estudo_progresso_v1`) que `tentativas` incrementou exatamente `1` vez.
- [ ] **Recarregamento após ajuda 50/50 (P1):** acione **Ajuda 50/50** sem responder e pressione `F5`. Confirme que a carta já entrou em `Revisar antes da prova`.
- [ ] **Ciclo completo de `emRevisao` (P1):** erre uma carta → acerte com ajuda (continua na fila) → acerte de primeira sem ajuda (sai da fila).
- [ ] **Limpeza de sessão (P0):** alterne entre Quiz, Flashcard, Embaralhar e voltar à Estante; confirme que atalhos de teclado não disparam ações duplicadas.

## 2. Visual, 3 Estilos & Acessibilidade
- [ ] **Troca dos 3 estilos:** alterne entre **Petróleo**, **Clássico** e **Acervo** tanto no modo **Claro** quanto no **Noturno**; confirme que o cabeçalho, a ilustração da estante de livros, os baralhos e as cartas mudam de cor harmonicamente e preservam contraste legível.
- [ ] **Sem rolagem horizontal:** teste em viewport `320px` (celular estreito) nas 4 abas e dentro da carta.

## 3. Mesa Acadêmica (v2.0)
- [ ] **Anotação integrada na carta:** durante uma carta, clique em **Anotar**, digite uma observação e salve. Volte à aba **Apontamentos** e confirme que a ficha aparece com disciplina, código e fonte do artigo preenchidos; teste **Exportar .md**.
- [ ] **Calendário & Agenda:** clique em um dia futuro no calendário, cadastre uma **Prova** vinculada ao baralho de Mattos & Prudencio (2026) e confirme: (a) o ponto aparece no dia do calendário; (b) a contagem regressiva aparece no topo da Estante; (c) o botão **.ics** baixa um arquivo de calendário válido.
- [ ] **Área de Pesquisa & Bases:** digite uma expressão com os chips `AND` e `"termo exato"` e clique em **Pesquisar** em uma base; teste cadastrar uma base própria (ex.: `https://pubmed.ncbi.nlm.nih.gov/?term={q}`).
- [ ] **Cronômetro de Foco (Pomodoro):** inicie, pause e zere o cronômetro (`25:00` / `50:00`) sem travar a navegação entre abas.
- [ ] **Backup Portátil:** exporte o backup completo (`.json`) e teste restaurá-lo em uma janela anônima/privativa para confirmar a portabilidade integral.
- [ ] **Offline-first (PWA):** ative **Offline** no DevTools (*Network*), recarregue a página (`F5`) e confirme que Estante, Baralhos, Apontamentos, Agenda e Pomodoro continuam funcionando normalmente.
