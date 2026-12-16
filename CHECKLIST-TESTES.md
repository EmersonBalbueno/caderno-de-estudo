# Checklist de Testes Manuais — Caderno de Estudo (v1.0.0)

> **Nota Técnica:** Validar em navegador real (desktop e mobile), leitor de tela (NVDA/VoiceOver/TalkBack) e Lighthouse após publicar em HTTPS (GitHub Pages) ou `localhost`.

- [ ] **Trava de clique duplo (P0):** abra `MOD-01` no Modo Quiz, dê dois cliques rápidos na mesma alternativa (ou pressione `2` duas vezes seguidas) e verifique no `localStorage` (`caderno_estudo_progresso_v1`) que `tentativas` incrementou exatamente `1` vez. Repita nos botões "Acertei" / "Preciso revisar" do Modo Flashcard.
- [ ] **Recarregamento após ajuda 50/50 (P1):** abra `MOD-01` no Modo Quiz, clique em **Ajuda 50/50** e, sem responder, recarregue a página (`F5`). Confirme na biblioteca que o baralho já exibe `⚠ 1 para revisar` e que o contador de "Revisar antes da prova" marca `1`.
- [ ] **Ciclo completo da fila `emRevisao` (P1):**
  - Erre `MOD-03` → confirme que entrou na fila.
  - Abra a fila "Revisar antes da prova", acerte `MOD-03` usando **Dica** → confirme que o banner exibe aviso de ajuda e que a carta permanece na fila.
  - Reinicie a fila e acerte `MOD-03` sem ajudas → confirme que o banner exibe `✓ Acerto limpo!` e que o contador da fila cai em `1`.
- [ ] **Campo opcional `errosDasDemais`:** responda `MOD-02` e confirme que o bloco "Por que as demais alternativas estão incorretas" não é renderizado e que `Localização: não informada no texto-base.` aparece sem erro no console.
- [ ] **Limpeza de sessão (P0):** alterne entre Quiz, Flashcard, Embaralhar e voltar à Biblioteca repetidamente; valide no DevTools que atalhos de teclado não disparam ações duplicadas.
- [ ] **Contraste em escala de cinza e acessibilidade (WCAG 2.2):** ative o filtro de emulação *Achromatopsia / Grayscale* no DevTools (*Rendering*) nos modos Claro e Noturno; confirme que acerto (`✓`, borda sólida), erro (`✕`, borda dupla), alternativa eliminada (tachada + tracejada) e foco (`:focus-visible`) permanecem claramente distinguíveis sem depender de cor, e teste em viewport `320px` sem rolagem horizontal.
- [ ] **Offline-first (PWA):** carregue o app publicado no GitHub Pages, ative **Offline** na aba *Network* do DevTools, recarregue a página e valide que o app abre, carrega o baralho modelo e persiste progresso normalmente.
