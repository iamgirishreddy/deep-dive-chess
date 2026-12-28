$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\dist')) + '\'
if (-not [IO.File]::Exists((Join-Path $root 'index.html'))) {
  throw 'Deep Dive Chess cannot find dist\index.html. Extract the complete ZIP, then run Start-Pocket-PGN.cmd from the extracted folder.'
}
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,4173)
$types = @{'.html'='text/html; charset=utf-8';'.js'='text/javascript';'.css'='text/css';'.wasm'='application/wasm';'.svg'='image/svg+xml';'.png'='image/png';'.ico'='image/x-icon';'.txt'='text/plain'}
$listener.Start()
try {
  $url = 'http://localhost:4173/'
  Write-Host "Pocket PGN is running at $url. Keep this window open while studying."
  Start-Process $url
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 3000
      $stream = $client.GetStream()
      $reader = [IO.StreamReader]::new($stream)
      $line = $reader.ReadLine()
      if (!$line -or $line -notmatch '^GET (/\S*) HTTP/1\.[01]$') {continue}
      $target = [Uri]::UnescapeDataString(($Matches[1] -split '\?',2)[0]).TrimStart('/')
      if (!$target) {$target = 'index.html'}
      while ($reader.ReadLine()) {}
      $path = [IO.Path]::GetFullPath([IO.Path]::Combine($root,$target))
      $status = '404 Not Found'
      $body = [byte[]]@()
      $mime = 'application/octet-stream'
      if ($path.StartsWith($root,[StringComparison]::OrdinalIgnoreCase) -and [IO.File]::Exists($path)) {
        $body = [IO.File]::ReadAllBytes($path)
        $ext = [IO.Path]::GetExtension($path)
        if ($types.ContainsKey($ext)) {$mime = $types[$ext]}
        $status = '200 OK'
      }
      $header = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $status`r`nContent-Type: $mime`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n")
      $stream.Write($header,0,$header.Length)
      $stream.Write($body,0,$body.Length)
    } catch [IO.IOException] {
      continue
    } finally {$client.Close()}
  }
} finally {$listener.Stop()}
