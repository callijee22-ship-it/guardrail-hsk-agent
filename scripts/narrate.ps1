$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$taskScenes = Get-Content -LiteralPath 'media\scenes.json' -Raw -Encoding utf8 | ConvertFrom-Json
$taskSynth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$taskSynth.SelectVoice('Microsoft Heami Desktop')
$taskSynth.Rate = 1
try {
    for ($taskIndex = 0; $taskIndex -lt $taskScenes.Count; $taskIndex++) {
        $taskOutput = [IO.Path]::GetFullPath(('media\narration-{0:D2}.wav' -f ($taskIndex + 1)))
        $taskSynth.SetOutputToWaveFile($taskOutput)
        $taskSynth.Speak($taskScenes[$taskIndex].narration)
        $taskSynth.SetOutputToNull()
        Write-Output ('Narrated scene {0}' -f ($taskIndex + 1))
    }
} finally { $taskSynth.Dispose() }
