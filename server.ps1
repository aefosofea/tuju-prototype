Add-Type -AssemblyName System.Net.Http

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor 12288
[Net.ServicePointManager]::DefaultConnectionLimit = 32

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$cacheDir = Join-Path $root "tile-cache"
if (-not (Test-Path $cacheDir)) { New-Item -ItemType Directory -Force -Path $cacheDir | Out-Null }

$handler = New-Object System.Net.Http.HttpClientHandler
$http = New-Object System.Net.Http.HttpClient($handler)
$http.Timeout = [TimeSpan]::FromSeconds(15)
$http.DefaultRequestHeaders.UserAgent.ParseAdd("TuJuPlusMalaysia/1.0 (+http://localhost:8765)")

$httpListener = New-Object System.Net.HttpListener
$httpListener.Prefixes.Add("http://localhost:8765/")
$httpListener.Start()
Write-Output "TuJu+ server listening at http://localhost:8765/"

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".svg"  = "image/svg+xml"
}

function Send-Bytes($res, [byte[]]$bytes, [string]$contentType, [int]$statusCode = 200) {
  $res.StatusCode = $statusCode
  $res.ContentType = $contentType
  $res.Headers.Add("Cache-Control", "public, max-age=3600")
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}

while ($httpListener.IsListening) {
  $ctx = $null
  try {
    $ctx = $httpListener.GetContext()
    $reqPath = $ctx.Request.Url.AbsolutePath

    # 1. Proksi Jubin Peta (/tiles/{style}/{z}/{x}/{y}.png)
    if ($reqPath -match "^/tiles/(dark|street|sat|labels)/(\d+)/(\d+)/(\d+)\.png$") {
      $style = $Matches[1]
      $z = $Matches[2]
      $x = $Matches[3]
      $y = $Matches[4]

      $cacheFile = Join-Path $cacheDir "$style-$z-$x-$y.png"
      if (Test-Path $cacheFile -PathType Leaf) {
        $bytes = [System.IO.File]::ReadAllBytes($cacheFile)
        Send-Bytes $ctx.Response $bytes "image/png" 200
      } else {
        $targetUrl = switch ($style) {
          "dark"   { "https://a.basemaps.cartocdn.com/dark_all/$z/$x/$y.png" }
          "street" { "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/$z/$y/$x" }
          "sat"    { "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/$z/$y/$x" }
          "labels" { "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/$z/$y/$x" }
        }
        try {
          $bytes = $http.GetByteArrayAsync($targetUrl).GetAwaiter().GetResult()
          [System.IO.File]::WriteAllBytes($cacheFile, $bytes)
          Send-Bytes $ctx.Response $bytes "image/png" 200
        } catch {
          $ctx.Response.StatusCode = 502
        }
      }
    }
    # 2. Proksi Carian Tempat Malaysia (/api/geocode?q=...)
    elseif ($reqPath -eq "/api/geocode") {
      $q = $ctx.Request.QueryString["q"]
      if ([string]::IsNullOrWhiteSpace($q)) {
        Send-Bytes $ctx.Response ([System.Text.Encoding]::UTF8.GetBytes("[]")) "application/json; charset=utf-8" 200
      } else {
        $url = "https://nominatim.openstreetmap.org/search?format=json&countrycodes=my&accept-language=ms,en&limit=8&q=" + [uri]::EscapeDataString($q)
        try {
          $jsonStr = $http.GetStringAsync($url).GetAwaiter().GetResult()
          Send-Bytes $ctx.Response ([System.Text.Encoding]::UTF8.GetBytes($jsonStr)) "application/json; charset=utf-8" 200
        } catch {
          Send-Bytes $ctx.Response ([System.Text.Encoding]::UTF8.GetBytes("[]")) "application/json; charset=utf-8" 200
        }
      }
    }
    # 3. Proksi Laluan Memandu Malaysia (/api/route?from=lng,lat&to=lng,lat)
    elseif ($reqPath -eq "/api/route") {
      $from = $ctx.Request.QueryString["from"]
      $to = $ctx.Request.QueryString["to"]
      $url = "https://router.project-osrm.org/route/v1/driving/" + $from + ";" + $to + "?alternatives=true&steps=true&geometries=geojson&overview=full"
      try {
        $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 12 -Headers @{ "User-Agent" = "TuJuPlusMalaysia/1.0" }
        Send-Bytes $ctx.Response ([System.Text.Encoding]::UTF8.GetBytes($resp.Content)) "application/json; charset=utf-8" 200
      } catch {
        $errJson = '{"code":"Error","detail":"' + ($_.Exception.Message -replace '"', "'") + '"}'
        Send-Bytes $ctx.Response ([System.Text.Encoding]::UTF8.GetBytes($errJson)) "application/json; charset=utf-8" 200
      }
    }
    # 4. Fail Statik Tempatan
    else {
      if ($reqPath -eq "/") { $reqPath = "/index.html" }
      $safeRel = $reqPath.TrimStart("/").Replace("/", "\")
      $fullPath = Join-Path $root $safeRel

      if (Test-Path $fullPath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLower()
        $ct = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        Send-Bytes $ctx.Response $bytes $ct 200
      } else {
        $msg = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
        Send-Bytes $ctx.Response $msg "text/plain; charset=utf-8" 404
      }
    }
  } catch {
    # Abaikan ralat sambungan klien terputus
  } finally {
    if ($ctx -and $ctx.Response) {
      try { $ctx.Response.OutputStream.Close() } catch {}
    }
  }
}
