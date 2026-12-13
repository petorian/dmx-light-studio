# Use a Python executable outside the project path: PlatformIO 6.1.18 package
# postinstall scripts otherwise fail when the venv path contains spaces.
$previousPythonPath = $env:PYTHONPATH
$projectRoot = Split-Path -Parent $PSScriptRoot
try {
    $env:PYTHONPATH = Join-Path $projectRoot '.venv\Lib\site-packages'
    & python -m platformio @args
    $pioExit = $LASTEXITCODE
} finally {
    $env:PYTHONPATH = $previousPythonPath
}
exit $pioExit
