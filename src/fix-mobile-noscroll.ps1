
Param(
    [string]$Path1 = "src\TriviaGame.jsx",
    [string]$Path2 = "TriviaGame.jsx"
)

# Pick the first existing path
$target = $null
if (Test-Path $Path1) { $target = $Path1 }
elseif (Test-Path $Path2) { $target = $Path2 }

if (-not $target) {
    Write-Host "Не найден файл src\TriviaGame.jsx или TriviaGame.jsx. Запусти скрипт из корня проекта или передай путь: .\fix-mobile-noscroll.ps1 -Path1 'путь\к\файлу.jsx'"
    exit 1
}

# Read file
$content = Get-Content -Raw -Encoding UTF8 $target

# Make a backup
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupPath = "$target.$timestamp.bak"
Set-Content -Encoding UTF8 $backupPath $content

$original = $content

# Replacements
# 1) min-h-screen -> min-h-[100svh]
$content = $content -replace 'min-h-screen', 'min-h-[100svh]'

# 2) h-screen -> h-[100svh]  (avoid h-screen-* matches)
$content = $content -replace '(?<!(\w|-))h-screen(?![\w-])', 'h-[100svh]'

# 3) make categories row tighter:
#    - common pattern gap-3 sm:gap-4 -> gap-1 sm:gap-2
$content = $content -replace 'gap-3\s+sm:gap-4', 'gap-1 sm:gap-2'
#    - also if only gap-3 present after grid cols, shrink to gap-2
$content = $content -replace '(grid\s+grid-cols-\d+\s+)(?:[^"\n]*?)gap-3', '${1}gap-2'
#    - if gap-4 alone exists, reduce a bit
$content = $content -replace '(grid\s+grid-cols-\d+\s+)(?:[^"\n]*?)gap-4', '${1}gap-2'

# Save if changed
if ($content -ne $original) {
    Set-Content -Encoding UTF8 $target $content
    Write-Host "Готово. Изменения применены к $target"
    Write-Host "Резервная копия: $backupPath"
} else {
    Write-Host "Нечего менять — шаблоны не найдены. Файл оставлен без изменений."
    Write-Host "Проверь, есть ли в файле классы: 'min-h-screen', 'h-screen', 'grid grid-cols-* gap-*'."
}
