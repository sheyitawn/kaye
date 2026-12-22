# Draws pages of a PDF as PNGs with the reader built into Windows, to see figures and equations.
#   powershell -ExecutionPolicy Bypass -File authoring/page.ps1 book.pdf outfolder 16,27 [width]
param([Parameter(Mandatory)][string]$Pdf, [Parameter(Mandatory)][string]$OutFolder, [Parameter(Mandatory)][string]$Pages, [uint32]$Width = 1100)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
[void][Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
[void][Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
$methods = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$forResult = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' }
$forAction = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' }
function Wait-Result($op, [type]$type) { $t = $forResult.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }

$file = Wait-Result ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path $Pdf).Path)) ([Windows.Storage.StorageFile])
$doc = Wait-Result ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
[void](New-Item -ItemType Directory -Force $OutFolder)
$options = New-Object Windows.Data.Pdf.PdfPageRenderOptions
$options.DestinationWidth = $Width
foreach ($n in $Pages.Split(',')) {
  $page = $doc.GetPage([uint32]$n - 1)
  $stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
  $forAction.Invoke($null, @($page.RenderToStreamAsync($stream, $options))).Wait()
  $in = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream.GetInputStreamAt(0))
  $out = [IO.File]::Create((Join-Path (Resolve-Path $OutFolder).Path ("{0}-{1}.png" -f [IO.Path]::GetFileNameWithoutExtension($file.Name), $n)))
  $in.CopyTo($out); $out.Close(); $page.Dispose()
}
"$($doc.PageCount) pages in $($file.Name); drew $Pages"
