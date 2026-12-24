# Brings the songs from the "music" folder on GitHub into the local music folder and returns their names.
# Stops with a clear message if something is wrong, so an update never goes out with songs missing.
param([string]$Api = 'https://api.github.com/repos/Coloseal/A-TAK-Overlay-JSOC/contents/music?ref=main')   # another address only for testing
$ErrorActionPreference = 'Stop'
$dir = Join-Path (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)) 'music'
New-Item -ItemType Directory $dir -Force | Out-Null
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ua = @{ 'User-Agent' = 'TacMapOverlay-release' }
try { $files = Invoke-RestMethod $Api -Headers $ua }
catch {
    if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 404) { return }   # no music folder yet: no songs
    throw "Couldn't read the music folder on GitHub: $($_.Exception.Message)"
}
foreach ($f in $files) {
    if ($f.type -ne 'file' -or $f.name -notlike '*.mp3') { continue }
    if ($f.size -gt 12MB) { throw "$($f.name) is $([math]::Round($f.size / 1MB, 1)) MB. Songs can be at most 12 MB: save it at a lower quality (192 kbps is plenty)." }
    $to = Join-Path $dir $f.name
    $wc = New-Object Net.WebClient; $wc.Headers['User-Agent'] = $ua['User-Agent']
    $wc.DownloadFile($f.download_url, $to)   # (Invoke-WebRequest can't save names with [brackets])
    if ((Get-Item -LiteralPath $to).Length -ne $f.size) { throw "$($f.name) didn't download completely." }
    $b = New-Object byte[] 3; $s = [IO.File]::OpenRead($to); [void]$s.Read($b, 0, 3); $s.Close()
    if (-not (($b[0] -eq 0x49 -and $b[1] -eq 0x44 -and $b[2] -eq 0x33) -or ($b[0] -eq 0xFF -and ($b[1] -band 0xE0) -eq 0xE0))) { throw "$($f.name) isn't really an mp3 (renaming a file doesn't convert it)." }
    $f.name
}
