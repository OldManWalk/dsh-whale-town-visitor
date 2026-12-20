param(
  [string]$SnapshotUrl = 'https://toy.oldmanwalk.top/api/toy/public-state',
  [string]$OutputRoot = (Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'WhaleTravel'),
  [string]$FishName = '小洄',
  [string]$Route = 'quiet-day'
)

$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$node = (Get-Command node -ErrorAction Stop).Source
$dist = Join-Path $OutputRoot 'dist'
$examples = Join-Path $OutputRoot 'examples'
New-Item -ItemType Directory -Force -Path $dist, $examples | Out-Null

& $node (Join-Path $project 'scripts\build-day-pack.js') --snapshot $SnapshotUrl --out $dist
if ($LASTEXITCODE -ne 0) { throw "每日内容包构建失败：$LASTEXITCODE" }
& $node (Join-Path $project 'scripts\validate-pack.js') (Join-Path $dist 'latest.json')
if ($LASTEXITCODE -ne 0) { throw "每日内容包校验失败：$LASTEXITCODE" }
& $node (Join-Path $project 'src\cli.js') --pack (Join-Path $examples 'day-pack.json') --name $FishName --route $Route --out (Join-Path $examples 'tour.html')
if ($LASTEXITCODE -ne 0) { throw "旅行页生成失败：$LASTEXITCODE" }
