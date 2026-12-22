# Writes down what Windows' own speech recognition hears in each WAV of a folder, one "name<tab>text" per line.
#   powershell -ExecutionPolicy Bypass -File authoring/hear.ps1 folder [part of]
param([Parameter(Mandatory)][string]$Folder, [int]$Part = 1, [int]$Of = 1)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$files = @(Get-ChildItem $Folder -Filter *.wav | Sort-Object Length)
$out = @()
for ($i = $Part - 1; $i -lt $files.Count; $i += $Of) {
  $ear = New-Object System.Speech.Recognition.SpeechRecognitionEngine ([Globalization.CultureInfo]'en-US')
  $ear.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
  $ear.SetInputToWaveFile($files[$i].FullName)
  $ear.BabbleTimeout = [TimeSpan]::Zero; $ear.InitialSilenceTimeout = [TimeSpan]::FromSeconds(3)
  $text = @()
  while ($true) { try { $r = $ear.Recognize() } catch { break }; if ($null -eq $r) { break }; $text += $r.Text }
  $ear.Dispose()
  $out += $files[$i].BaseName + "`t" + ($text -join ' ')
}
[IO.File]::WriteAllLines((Join-Path (Resolve-Path $Folder).Path "heard-$Part.txt"), $out)
