# Rutas de las herramientas de Android. Lo usan compilar.ps1 y firmar-app.ps1.
$ErrorActionPreference = "Stop"
$Base = Join-Path $env:USERPROFILE "Documents\Akashia-android"
if (-not (Test-Path $Base)) { throw "No esta la carpeta $Base" }
$Jdk = (Get-ChildItem (Join-Path $Base "jdk") -Directory | Select-Object -First 1).FullName
$Herramientas = Join-Path $Base "sdk\build-tools\36.1.0"
$env:JAVA_HOME = $Jdk
$env:ANDROID_HOME = Join-Path $Base "sdk"
$env:GRADLE_USER_HOME = Join-Path $Base "gradle-home"
# En este computador Java no puede usar la carpeta temporal de Windows.
New-Item -ItemType Directory -Force (Join-Path $Base "tmp") | Out-Null
$env:JAVA_TOOL_OPTIONS = "-Djdk.net.unixdomain.tmpdir=`"$(Join-Path $Base 'tmp')`""
