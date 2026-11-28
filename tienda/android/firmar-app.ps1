# Firma la app Android con tu llave. La primera vez crea la llave.
#
# Tu eliges la contrasena y solo la escribes en esta ventana: no se guarda en
# ningun archivo. Anotala en un lugar seguro.
param(
  # Para pruebas: otra llave, otra carpeta de salida y la contrasena ya puesta
  # en la variable de entorno que se indique.
  [string]$Llave,
  [string]$Salida,
  [string]$VariableClave
)
. (Join-Path $PSScriptRoot "entorno.ps1")
if (-not $Llave) { $Llave = Join-Path $Base "llave\akashia.keystore" }
if (-not $Salida) { $Salida = Join-Path $Base "salida" }

$proyecto = Join-Path $Base "proyecto\app\build\outputs"
$paquete = Join-Path $proyecto "bundle\release\app-release.aab"
$instalable = Join-Path $proyecto "apk\release\app-release-unsigned.apk"
if (-not (Test-Path $paquete) -or -not (Test-Path $instalable)) {
  throw "Falta compilar: ejecuta primero compilar.ps1"
}
$version = (Get-Content (Join-Path $Base "proyecto\twa-manifest.json") -Raw | ConvertFrom-Json).appVersion

function Read-Clave($texto) {
  $segura = Read-Host $texto -AsSecureString
  return [System.Net.NetworkCredential]::new("", $segura).Password
}

function Invoke-Paso($descripcion, $programa, $argumentos) {
  # Java escribe avisos normales por la salida de errores.
  $previo = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  $texto = & $programa @argumentos 2>&1 | ForEach-Object { "$_" }
  $codigo = $LASTEXITCODE
  $ErrorActionPreference = $previo
  if ($codigo -ne 0) {
    $texto | Where-Object { $_ -notmatch "JAVA_TOOL_OPTIONS" } | Write-Host
    throw "Fallo: $descripcion"
  }
  return $texto
}

$nueva = -not (Test-Path $Llave)
try {
  if ($VariableClave) {
    $env:AKASHIA_CLAVE = [Environment]::GetEnvironmentVariable($VariableClave)
  } elseif ($nueva) {
    Write-Host ""
    Write-Host "Vas a CREAR la llave de Akashia. Elige una contrasena de 8 caracteres o mas."
    Write-Host "Mientras escribes no se ve nada: es normal."
    $uno = Read-Clave "Contrasena nueva"
    $dos = Read-Clave "Repitela"
    if ($uno -cne $dos) { throw "No coinciden. Vuelve a ejecutar." }
    if ($uno.Length -lt 8) { throw "Debe tener 8 caracteres o mas. Vuelve a ejecutar." }
    $env:AKASHIA_CLAVE = $uno
  } else {
    $env:AKASHIA_CLAVE = Read-Clave "Contrasena de la llave"
  }

  if ($nueva) {
    New-Item -ItemType Directory -Force (Split-Path $Llave) | Out-Null
    Invoke-Paso "crear la llave" "$Jdk\bin\keytool.exe" @(
      "-genkeypair", "-keystore", $Llave, "-storetype", "PKCS12", "-alias", "akashia",
      "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000",
      "-dname", "CN=Anderson Angarita Parra, L=Barichara, C=CO",
      "-storepass:env", "AKASHIA_CLAVE") | Out-Null
    Write-Host "Llave creada."
  }

  New-Item -ItemType Directory -Force $Salida | Out-Null
  $aab = Join-Path $Salida "akashia-$version.aab"
  $apk = Join-Path $Salida "akashia-$version.apk"
  $alineado = Join-Path $Salida "alineado.apk"

  Write-Host "Firmando el paquete para Play Store..."
  Invoke-Paso "firmar el paquete (revisa la contrasena)" "$Jdk\bin\jarsigner.exe" @(
    "-keystore", $Llave, "-storepass:env", "AKASHIA_CLAVE",
    "-sigalg", "SHA256withRSA", "-digestalg", "SHA-256",
    "-signedjar", $aab, $paquete, "akashia") | Out-Null

  Write-Host "Firmando el instalable para probar en el celular..."
  Invoke-Paso "alinear" "$Herramientas\zipalign.exe" @("-f", "-p", "4", $instalable, $alineado) | Out-Null
  $firmador = "$Herramientas\lib\apksigner.jar"
  Invoke-Paso "firmar el instalable" "$Jdk\bin\java.exe" @(
    "-jar", $firmador, "sign", "--ks", $Llave, "--ks-key-alias", "akashia",
    "--ks-pass", "env:AKASHIA_CLAVE", "--out", $apk, $alineado) | Out-Null
  Remove-Item $alineado -Confirm:$false

  # La huella es publica: sirve para que akashia.app reconozca la app.
  $certificado = Invoke-Paso "comprobar la firma" "$Jdk\bin\java.exe" @("-jar", $firmador, "verify", "--print-certs", $apk)
  $huella = ($certificado | Select-String "certificate SHA-256 digest: ([0-9a-f]{64})").Matches[0].Groups[1].Value
  $huella = (($huella.ToUpper() -split "(..)" | Where-Object { $_ }) -join ":")
  Set-Content -Path (Join-Path $Salida "huella-sha256.txt") -Value $huella -Encoding ascii

  Write-Host ""
  Write-Host "LISTO"
  Write-Host "  Para Play Store:      $aab"
  Write-Host "  Para tu celular:      $apk"
  Write-Host "  Huella (no es secreta): $huella"
  if ($nueva) {
    Write-Host ""
    Write-Host "IMPORTANTE: guarda una copia de la llave y la contrasena fuera de este computador:"
    Write-Host "  $Llave"
  }
} finally {
  Remove-Item Env:AKASHIA_CLAVE -ErrorAction SilentlyContinue
}
