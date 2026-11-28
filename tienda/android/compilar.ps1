# Compila la app Android (sin firmar). Solo hace falta para una version nueva:
# antes, sube el numero de version en generar.mjs y ejecuta "node generar.mjs".
. (Join-Path $PSScriptRoot "entorno.ps1")
Push-Location (Join-Path $Base "proyecto")
try {
  $registro = Join-Path $Base "tmp\gradle.log"
  Write-Host "Compilando (la primera vez tarda varios minutos)..."
  cmd /c ".\gradlew.bat --no-daemon --console=plain bundleRelease assembleRelease > `"$registro`" 2>&1"
  if ($LASTEXITCODE -ne 0) {
    Get-Content $registro -Tail 40
    throw "La compilacion fallo. Registro completo: $registro"
  }
  Write-Host "Compilada. Ahora ejecuta firmar-app.ps1"
} finally {
  Pop-Location
}
