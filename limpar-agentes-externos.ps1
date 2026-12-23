<#
  limpar-agentes-externos.ps1 — Saneamento Seguro do Repositório do Caderno de Estudo (v4.9.2)
  Remove exclusivamente sobras conhecidas de aplicativos externos (ex.: Trilha da Informação enviada por engano),
  preservando 100% dos arquivos oficiais do Caderno (index.html, sw.js, manifest.json, assets/, estudos/, prompts/).
#>

$ErrorActionPreference = "Stop"
$alvo = Get-Location

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " Saneamento de Agentes Externos — Caderno de Estudo" -ForegroundColor Cyan
Write-Host " Pasta atual: $alvo" -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Cyan

if (-not (Test-Path (Join-Path $alvo "index.html"))) {
    Write-Host "ERRO: index.html nao encontrado nesta pasta. Execute dentro da pasta do repositorio caderno-de-estudo." -ForegroundColor Red
    exit 1
}

$htmlHead = Get-Content (Join-Path $alvo "index.html") -TotalCount 35 -Raw
if ($htmlHead -notmatch 'data-app-id="caderno-de-estudo"' -and $htmlHead -notmatch "Caderno de Estudo") {
    Write-Host "ABORTADO: o index.html desta pasta nao parece ser do Caderno de Estudo." -ForegroundColor Red
    exit 1
}

$alvosArquivos = @(
    "manifest.webmanifest",
    "pix-config.js",
    "autor-config.js",
    "LEIA-ME-ATUALIZACAO.md"
)

$alvosPastas = @(
    "icons",
    "audio",
    "backgrounds"
)

$encontrados = @()
foreach ($f in $alvosArquivos) {
    $p = Join-Path $alvo $f
    if (Test-Path $p -PathType Leaf) { $encontrados += $p }
}
foreach ($d in $alvosPastas) {
    $p = Join-Path $alvo $d
    if (Test-Path $p -PathType Container) { $encontrados += $p }
}

if ($encontrados.Count -eq 0) {
    Write-Host "Nenhum arquivo ou pasta externa encontrada. O repositorio do Caderno esta limpo!" -ForegroundColor Green
    exit 0
}

Write-Host "`nItens externos detectados para remocao:" -ForegroundColor Yellow
$encontrados | ForEach-Object { Write-Host "  - $_" -ForegroundColor Yellow }

$resp = Read-Host "`nDigite SIM para remover esses itens agora"
if ($resp -ne "SIM") {
    Write-Host "Operacao cancelada. Nada foi alterado." -ForegroundColor Gray
    exit 0
}

foreach ($item in $encontrados) {
    Remove-Item -LiteralPath $item -Recurse -Force
    Write-Host "Removido: $item" -ForegroundColor Green
}
