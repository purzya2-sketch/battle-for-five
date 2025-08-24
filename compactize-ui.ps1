Param([string]$File="src\TriviaGame.jsx")

if (!(Test-Path $File)) { Write-Host "File not found: $File"; exit 1 }
$txt = Get-Content -Raw -Encoding UTF8 $File
Copy-Item $File "$File.bak"

# 1) safe-area ?????
$txt = $txt -replace "style=\{\{ paddingBottom: 'var\(--kb-inset, 0px\)'\s*\}\}",
                     "style={{ paddingBottom: 'calc(var(--kb-inset, 0px) + env(safe-area-inset-bottom, 0px))' }}"

# 2) ?????????: ?????? ??????? ?? xs/sm (?????????? ? md)
#    hidden sm:block -> hidden md:block
$txt = $txt -replace 'hidden\s+sm:block','hidden md:block'

# 3) ?????? ???????? ??????????: ???? ?????? ????? ?? xs/sm
$txt = $txt -replace 'className="font-bold text-\[11px\]\s+sm:text-\[13px\]\s+leading-tight\s+text-center"',
                     'className="hidden md:block font-bold text-[12px] sm:text-[13px] leading-tight text-center truncate"'

# 4) ?????? ?????????: ensure group + ?????????? padding + ????????? gap
$txt = $txt -replace 'rounded-xl\s+p-2\.5\s+sm:p-3\.5','rounded-xl p-2 sm:p-3'
$txt = $txt -replace 'grid-cols-7\s+gap-3\s+sm:gap-4','grid-cols-7 gap-1 sm:gap-2'
$txt = $txt -replace 'grid-cols-7\s+gap-2','grid-cols-7 gap-1 sm:gap-2'

Set-Content -Encoding UTF8 $File $txt
Write-Host "Done. Updated: $File (backup: $File.bak)"
