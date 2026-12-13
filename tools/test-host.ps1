$projectRoot = Split-Path -Parent $PSScriptRoot
& "$projectRoot\.venv\Scripts\python.exe" "$projectRoot\tools\fixture_examples.py"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$env:ZIG_GLOBAL_CACHE_DIR = Join-Path $projectRoot 'tmp\zig-global'
$env:ZIG_LOCAL_CACHE_DIR = Join-Path $projectRoot 'tmp\zig-local'
New-Item -ItemType Directory -Force (Join-Path $projectRoot 'tmp') | Out-Null
& "$projectRoot\.venv\Scripts\python.exe" -m ziglang c++ -std=c++17 -Wall -Wextra -Werror -I "$projectRoot\include" -isystem "$projectRoot\.pio\libdeps\atoms3-lite\ArduinoJson\src" "$projectRoot\test\host\main.cpp" -o "$projectRoot\tmp\host-tests.exe"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& "$projectRoot\tmp\host-tests.exe"
exit $LASTEXITCODE
