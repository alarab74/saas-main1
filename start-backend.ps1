# ============================================================
#  تشغيل الباكند (.NET API)
# ============================================================
Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Enterprise SaaS - Backend (.NET 8)" -ForegroundColor Cyan
Write-Host "  الرابط : http://localhost:8000" -ForegroundColor Green
Write-Host "  Swagger : http://localhost:8000/swagger" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

$backendPath = "$PSScriptRoot\backend-dotnet"

if (-not (Test-Path $backendPath)) {
    Write-Host "[خطأ] مجلد backend-dotnet غير موجود!" -ForegroundColor Red
    exit 1
}

# تحقق من وجود dotnet
if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
    Write-Host "[خطأ] .NET SDK غير مثبت. يرجى التثبيت من:" -ForegroundColor Red
    Write-Host "  https://dotnet.microsoft.com/download" -ForegroundColor Yellow
    exit 1
}

Write-Host "[*] جاري تشغيل الباكند..." -ForegroundColor Yellow
Set-Location $backendPath
dotnet run --project SaasApi.csproj --urls "http://localhost:8000"
