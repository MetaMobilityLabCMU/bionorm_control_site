# Local preview server for the project page.
# Serves the repository folder at http://localhost:<port>/ to this computer only.
# Stop it with Ctrl+C or by closing the window.

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$types = @{
  '.html' = 'text/html; charset=utf-8';  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'; '.md' = 'text/plain; charset=utf-8'
  '.png'  = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.svg' = 'image/svg+xml'
  '.webp' = 'image/webp'; '.ico' = 'image/x-icon'
  '.glb'  = 'model/gltf-binary'; '.wasm' = 'application/wasm'
  '.mp4'  = 'video/mp4'; '.vtt' = 'text/vtt; charset=utf-8'
}

# Find a free port, starting at 8000.
$listener = $null
$port = 0
foreach ($p in 8000..8010) {
  $l = New-Object System.Net.HttpListener
  $l.Prefixes.Add("http://localhost:$p/")
  try { $l.Start(); $listener = $l; $port = $p; break } catch { $l.Close() }
}
if ($null -eq $listener) {
  Write-Host "Could not start a server on ports 8000-8010. Is another preview already running?"
  exit 1
}

$url = "http://localhost:$port/"
Write-Host "Serving $root"
Write-Host "Open    $url"
Write-Host "Stop with Ctrl+C or by closing this window."
Start-Process $url

try {
  while ($listener.IsListening) {
    $task = $listener.GetContextAsync()
    while (-not $task.Wait(200)) { }          # short waits keep Ctrl+C responsive
    $ctx = $task.Result
    $req = $ctx.Request
    $res = $ctx.Response
    try {
      $rel = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart('/')
      if ($rel -eq '' -or $rel.EndsWith('/')) { $rel = $rel + 'index.html' }
      $full = [System.IO.Path]::GetFullPath((Join-Path $root $rel))
      $inside = $full.StartsWith($root + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)
      $hidden = ($rel -split '[\\/]') | Where-Object { $_ -eq '.git' }

      if (-not $inside -or $hidden -or -not (Test-Path -LiteralPath $full -PathType Leaf)) {
        $res.StatusCode = 404
        $msg = [System.Text.Encoding]::UTF8.GetBytes("Not found: /$rel")
        $res.ContentType = 'text/plain; charset=utf-8'
        $res.OutputStream.Write($msg, 0, $msg.Length)
      }
      else {
        $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
        if ($types.ContainsKey($ext)) { $res.ContentType = $types[$ext] } else { $res.ContentType = 'application/octet-stream' }
        $res.Headers['Cache-Control'] = 'no-store'      # always show the latest edit
        $res.Headers['Accept-Ranges'] = 'bytes'

        $fs = [System.IO.File]::Open($full, 'Open', 'Read', 'ReadWrite')
        try {
          $size = $fs.Length
          $start = 0
          $end = $size - 1
          $range = $req.Headers['Range']               # lets videos seek
          if ($range -and $range -match '^bytes=(\d*)-(\d*)$' -and $size -gt 0) {
            if ($Matches[1] -ne '') {
              $start = [int64]$Matches[1]
              if ($Matches[2] -ne '') { $end = [Math]::Min([int64]$Matches[2], $size - 1) }
            }
            elseif ($Matches[2] -ne '') {
              $start = [Math]::Max(0, $size - [int64]$Matches[2])
            }
            if ($start -gt $end) {
              $res.StatusCode = 416
              $res.Headers['Content-Range'] = "bytes */$size"
              $start = 0; $end = -1
            }
            else {
              $res.StatusCode = 206
              $res.Headers['Content-Range'] = "bytes $start-$end/$size"
            }
          }
          $count = $end - $start + 1
          $res.ContentLength64 = [Math]::Max(0, $count)
          if ($req.HttpMethod -ne 'HEAD' -and $count -gt 0) {
            $null = $fs.Seek($start, 'Begin')
            $buf = New-Object byte[] 65536
            while ($count -gt 0) {
              $n = $fs.Read($buf, 0, [int][Math]::Min($buf.Length, $count))
              if ($n -le 0) { break }
              $res.OutputStream.Write($buf, 0, $n)
              $count -= $n
            }
          }
        }
        finally { $fs.Close() }
      }
      Write-Host ("{0}  {1}" -f $res.StatusCode, $req.Url.AbsolutePath)
    }
    catch {
      # the browser closed the connection early (common while a video seeks): ignore
    }
    finally {
      try { $res.Close() } catch { }
    }
  }
}
finally {
  $listener.Stop()
  $listener.Close()
}
