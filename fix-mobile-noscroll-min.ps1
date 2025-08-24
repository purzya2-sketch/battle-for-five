Param([string]$Target="src\TriviaGame.jsx")

if (!(Test-Path $Target)) { Write-Host "File not found: $Target"; exit 1 }

$txt = Get-Content -Raw -Encoding UTF8 $Target
Copy-Item $Target "$Target.bak"

$txt = $txt -replace 'min-h-screen','min-h-[100svh]'
$txt = $txt -replace '(?<!(\w|-))h-screen(?![\w-])','h-[100svh]'

# ужимаем зазоры в ряду категорий (и для cols-6, и для cols-5)
$txt = $txt -replace 'grid grid-cols-6 gap-3','grid grid-cols-6 gap-1'
$txt = $txt -replace 'grid grid-cols-6 gap-2','grid grid-cols-6 gap-1'
$txt = $txt -replace 'grid grid-cols-5 gap-3','grid grid-cols-5 gap-1'
$txt = $txt -replace 'grid grid-cols-5 gap-2','grid grid-cols-5 gap-1'

Set-Content -Encoding UTF8 $Target $txt
Write-Host "Done. Updated: $Target (backup: $Target.bak)"
