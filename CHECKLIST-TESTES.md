# Checklist de Testes Manuais — Caderno de Estudo (v4.1.0 — Menu Hambúrguer + Complete as Lacunas + Instalação PWA)

> **Nota Técnica:** Validar em navegador real (PC e celular), modo offline e Lighthouse após publicar no GitHub Pages.

- [ ] **Zero faixa fixa sobre o conteúdo (PC e Celular):** role a Estante, Palavras Cruzadas e Complete as Lacunas até o fim e confirme que o cabeçalho slim rola junto para cima e NADA fica na frente do texto ou da grade.
- [ ] **Menu Hambúrguer (`☰ Menu` e atalho `Alt+M`):** clique em **Menu**, navegue entre os 6 módulos, alterne as 3 paletas (**Petróleo**, **Clássico**, **Acervo**), **Claro/Noturno**, **A−/A+**, **Som/Voz**, **Pomodoro**, **Backup** e **Instalar**. Confirme que o menu fecha automaticamente ao escolher um módulo ou clicar fora / `Esc`.
- [ ] **Complete as Lacunas (`Lacunas`):**
  - Teste o texto pronto de **Mattos & Prudencio (2026)**: preencha lacunas, teste **Ver formato**, **+1 letra**, **Revelar lacuna**, **Banco de palavras**, **Verificar todas**, **Refazer só erradas/ajuda** e **Fichar nos Apontamentos**.
  - Clique em **+ Novo texto / Artigo**, cole um parágrafo real, teste **Gerar lacunas automaticamente** e **Escolher palavras clicando**, salve e recarregue (`F5`) para confirmar persistência.
- [ ] **Instalação PWA (PC e Celular):** clique em **Instalar** no topo ou dentro do Menu Hambúrguer; no Chrome/Edge (PC ou Android) confirme a instalação direta ou o guia no modal; abra o app instalado e teste desconectar a internet (`sw.js` v8).
