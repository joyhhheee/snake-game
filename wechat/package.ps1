$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
function Check-Exit {
    if ($LASTEXITCODE -ne 0) { throw "Command failed ($LASTEXITCODE)" }
}
$sha = git rev-parse --short HEAD
Check-Exit
$out = (New-Item -ItemType Directory -Force release).FullName
$stage = (New-Item -ItemType Directory (Join-Path $out "check-$sha-$([guid]::NewGuid())")).FullName
$zip = Join-Path $out "snake-wechat-$sha.zip"
if (Test-Path -LiteralPath $zip) { throw "Archive exists: $zip" }
git archive HEAD --output="$stage/source.tar"
Check-Exit
tar -xf "$stage/source.tar" -C $stage
Check-Exit
Push-Location $stage
try {
    npm.cmd ci --no-audit --no-fund
    Check-Exit
    npm.cmd run typecheck
    Check-Exit
    npm.cmd test
    Check-Exit
    npm.cmd run wx:test
    Check-Exit
    $files = @('project.config.json','game/game.json','game/game.js','game/bite.wav','game/buy.wav','game/loss.wav')
    tar -a -cf package.zip -C release/wechat @files
    Check-Exit
    New-Item -ItemType Directory unpacked | Out-Null
    tar -xf package.zip -C unpacked
    Check-Exit
    foreach ($file in $files) {
        if ((Get-FileHash "unpacked/$file").Hash -ne (Get-FileHash "release/wechat/$file").Hash) {
            throw "Mismatch: $file"
        }
    }
    Move-Item -LiteralPath package.zip -Destination $zip
    Get-FileHash $zip | Format-List
} finally {
    Pop-Location
}
