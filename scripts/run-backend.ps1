# Skala menjalankan backend Timesheet dengan variabel lingkungan dari .env
# File .env tidak di-track oleh git (lihat .gitignore)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoDir = Split-Path -Parent $scriptDir
$backendDir = Join-Path $repoDir "backend"
$envFile = Join-Path $repoDir ".env"

# Muat variabel dari .env jika ada
if (Test-Path $envFile) {
    $envContent = Get-Content $envFile | Where-Object { $_.Trim() -ne "" -and !$_.StartsWith("#") }
    foreach ($line in $envContent) {
        $parts = $line.Split("=", 2)
        if ($parts.Length -eq 2) {
            $key = $parts[0].Trim()
            $value = $parts[1].Trim()
            Set-Content -Path "env:$key" -Value $value
        }
    }
    Write-Host "Variabel lingkungan dimuat dari $envFile"
} else {
    Write-Warning "File .env tidak ditemukan di $envFile. Menggunakan nilai default."
}

Write-Host "Menjalankan backend di $backendDir ..."
Push-Location $backendDir
mvn spring-boot:run
Pop-Location