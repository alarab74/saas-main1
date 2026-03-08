# ============================================================
#  تشغيل الفرونت إند (React)
# ============================================================
Write-Host ""
Write-Host "============================================================" -ForegroundColor Magenta
Write-Host "  Enterprise SaaS - Frontend (React)" -ForegroundColor Magenta
Write-Host "  الرابط : http://localhost:3000" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Magenta
Write-Host ""

$frontendPath = "$PSScriptRoot\frontend"

if (-not (Test-Path $frontendPath)) {
    Write-Host "[خطأ] مجلد frontend غير موجود!" -ForegroundColor Red
    exit 1
}

# تحقق من وجود node/npm
$npmCmd = Get-Command npm -ErrorAction SilentlyContinue
if (-not $npmCmd) {
    Write-Host "[خطأ] Node.js غير مثبت. يرجى التثبيت من:" -ForegroundColor Red
    Write-Host "  https://nodejs.org/en/download" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "  بعد التثبيت أعد تشغيل PowerShell وشغّل هذا السكريبت." -ForegroundColor Yellow
    exit 1
}

Set-Location $frontendPath

# تثبيت الاعتماديات إن لم تكن موجودة
if (-not (Test-Path "node_modules")) {
    Write-Host "[*] جاري تثبيت الاعتماديات (npm install)..." -ForegroundColor Yellow
    npm install
}

Write-Host "[*] جاري تشغيل الفرونت إند..." -ForegroundColor Yellow
npm start
