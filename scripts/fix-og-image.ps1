Add-Type -AssemblyName System.Drawing
$src = "C:\Users\Bitronex\.gemini\antigravity-ide\brain\ecdcdf64-df68-4fd7-8292-e519259b3c49\enalah_og_banner_1790097066921.jpg"
$dstPng = Join-Path $PSScriptRoot "..\public\og-image.png"
$dstJpg = Join-Path $PSScriptRoot "..\public\og-image.jpg"

$img = [System.Drawing.Image]::FromFile((Resolve-Path $src).Path)
Write-Host ("Source: {0}x{1}" -f $img.Width, $img.Height)

# Target OG size 1200x630 — cover-crop if needed
$targetW = 1200
$targetH = 630
$bmp = New-Object System.Drawing.Bitmap $targetW, $targetH
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

$scale = [Math]::Max($targetW / $img.Width, $targetH / $img.Height)
$drawW = [int]($img.Width * $scale)
$drawH = [int]($img.Height * $scale)
$drawX = [int](($targetW - $drawW) / 2)
$drawY = [int](($targetH - $drawH) / 2)
$g.DrawImage($img, $drawX, $drawY, $drawW, $drawH)
$g.Dispose()
$img.Dispose()

$bmp.Save((Resolve-Path (Split-Path $dstPng -Parent)).Path + "\og-image.png", [System.Drawing.Imaging.ImageFormat]::Png)

$jpgEncoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters 1
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, 85L)
$bmp.Save((Resolve-Path (Split-Path $dstJpg -Parent)).Path + "\og-image.jpg", $jpgEncoder, $encoderParams)
$bmp.Dispose()

$pngInfo = Get-Item $dstPng
$jpgInfo = Get-Item $dstJpg
Write-Host ("Wrote PNG {0} bytes, JPG {1} bytes" -f $pngInfo.Length, $jpgInfo.Length)
