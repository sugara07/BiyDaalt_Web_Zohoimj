# Keep the instructor's roster on the teacher/student computer.
param(
  [Parameter(Mandatory)][string]$CurrentPackage,
  [Parameter(Mandatory)][string]$PreviousPrivateZip,
  [Parameter(Mandatory)][string]$Output
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path -LiteralPath $Output) { throw 'Select a new output filename.' }
$old = [IO.Compression.ZipFile]::OpenRead((Resolve-Path $PreviousPrivateZip).Path)
$temp = $null
try {
  $name = 'submission/team-roster.md'
  $roster = $old.GetEntry($name)
  if (-not $roster -or $roster.Length -gt 65536) { throw 'Instructor roster was not found in the previous private ZIP.' }
  $destination = [IO.Path]::GetFullPath($Output)
  $temp = Join-Path ([IO.Path]::GetDirectoryName($destination)) ([IO.Path]::GetRandomFileName())
  [IO.File]::Copy((Resolve-Path $CurrentPackage).Path, $temp, $false)
  $new = [IO.Compression.ZipFile]::Open($temp,[IO.Compression.ZipArchiveMode]::Update)
  try {
    if (-not $new.GetEntry('server.js') -or $new.GetEntry($name)) { throw 'Choose the clean GitHub Actions ZIP.' }
    $inputStream = $roster.Open()
    try {
      $outputStream = $new.CreateEntry($name).Open()
      try { $inputStream.CopyTo($outputStream) } finally { $outputStream.Dispose() }
    } finally { $inputStream.Dispose() }
  } finally { $new.Dispose() }
  [IO.File]::Move($temp,$destination)
  Write-Output $destination
} finally {
  $old.Dispose()
  if ($temp -and [IO.File]::Exists($temp)) { [IO.File]::Delete($temp) }
}
