# Turns a WAV into a small mono MP3 with the encoder that comes with Windows.
#   powershell -ExecutionPolicy Bypass -File authoring/to-mp3.ps1 in.wav out.mp3 [bits per second]
param([Parameter(Mandatory)][string]$In, [Parameter(Mandatory)][string]$Out, [uint32]$Bitrate = 48000)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
[void][Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType = WindowsRuntime]
[void][Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType = WindowsRuntime]

$methods = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$forResult = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' }
$forProgress = $methods | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' }
function Wait-Result($op, [type]$type) { $t = $forResult.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }

$source = Wait-Result ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path $In).Path)) ([Windows.Storage.StorageFile])
$full = [IO.Path]::GetFullPath([IO.Path]::Combine((Get-Location).Path, $Out))
$folder = Wait-Result ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync([IO.Path]::GetDirectoryName($full))) ([Windows.Storage.StorageFolder])
$target = Wait-Result ($folder.CreateFileAsync([IO.Path]::GetFileName($full), [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])

$mp3 = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::Low)
$mp3.Audio = [Windows.Media.MediaProperties.AudioEncodingProperties]::CreateMp3(24000, 1, $Bitrate)
$job = Wait-Result ((New-Object Windows.Media.Transcoding.MediaTranscoder).PrepareFileTranscodeAsync($source, $target, $mp3)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
if (-not $job.CanTranscode) { throw "Windows can't make this MP3: $($job.FailureReason)" }
$forProgress.MakeGenericMethod([double]).Invoke($null, @($job.TranscodeAsync())).Wait()
"{0:N1} MB  {1}" -f ((Get-Item $full).Length / 1MB), $Out
