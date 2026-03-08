# ============================================================
#  🚀 تشغيل كامل النظام (Backend + Frontend)
#  Enterprise SaaS Management System
# ============================================================

Write-Host ""
Write-Host "  ╔══════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║   Enterprise SaaS - Full System Launcher     ║" -ForegroundColor Cyan
Write-Host "  ║   الباكند  : http://localhost:8000           ║" -ForegroundColor Green
Write-Host "  ║   Swagger  : http://localhost:8000/swagger   ║" -ForegroundColor Green
Write-Host "  ║   الفرونت  : http://localhost:3000           ║" -ForegroundColor Green
Write-Host "  ╚══════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

$rootPath = $PSScriptRoot

# ─── تحقق من المتطلبات ─────────────────────────────────────
$dotnetOk = $null -ne (Get-Command dotnet -ErrorAction SilentlyContinue)
$nodeOk   = $null -ne (Get-Command node   -ErrorAction SilentlyContinue)
$npmOk    = $null -ne (Get-Command npm    -ErrorAction SilentlyContinue)

Write-Host "  [فحص المتطلبات]" -ForegroundColor Yellow
Write-Host "  .NET SDK  : $(if ($dotnetOk) { '✅ موجود (' + (dotnet --version) + ')' } else { '❌ غير مثبت - https://dotnet.microsoft.com/download' })"
Write-Host "  Node.js   : $(if ($nodeOk)   { '✅ موجود (' + (node --version) + ')' }   else { '❌ غير مثبت - https://nodejs.org/en/download' })"
Write-Host ""

if (-not $dotnetOk) {
    Write-Host "[!] يرجى تثبيت .NET SDK ثم إعادة التشغيل." -ForegroundColor Red
    Pause
    exit 1
}

# ─── تشغيل الباكند في نافذة جديدة ─────────────────────────
Write-Host "  [1/2] جاري تشغيل الباكند (.NET API)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Write-Host '=== Backend (.NET) - http://localhost:8000 ===' -ForegroundColor Cyan; Set-Location '$rootPath\backend-dotnet'; dotnet run --project SaasApi.csproj --urls 'http://localhost:8000'"
) -WindowStyle Normal

Start-Sleep -Seconds 3

# ─── تشغيل الفرونت إند في نافذة جديدة ─────────────────────
if ($npmOk) {
    Write-Host "  [2/2] جاري تشغيل الفرونت إند (React)..." -ForegroundColor Magenta
    Start-Process powershell -ArgumentList @(
        "-NoExit",
        "-Command",
        "Write-Host '=== Frontend (React) - http://localhost:3000 ===' -ForegroundColor Magenta; Set-Location '$rootPath\frontend'; if (-not (Test-Path node_modules)) { npm install }; npm start"
    ) -WindowStyle Normal
} else {
    Write-Host ""
    Write-Host "  ⚠️  تعذّر تشغيل الفرونت إند — Node.js غير مثبت." -ForegroundColor Yellow
    Write-Host "  ➡️  يرجى تثبيت Node.js من: https://nodejs.org/en/download" -ForegroundColor Yellow
    Write-Host "  ➡️  بعد التثبيت شغّل: start-frontend.ps1" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "  ✅ تم إطلاق النوافذ. انتظر 10-15 ثانية ثم افتح المتصفح." -ForegroundColor Green
Write-Host "     الباكند  : http://localhost:8000/swagger" -ForegroundColor Green
Write-Host "     الفرونت  : http://localhost:3000" -ForegroundColor Green
Write-Host ""
