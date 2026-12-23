param([Parameter(Mandatory)] [string] $Destination)
$ErrorActionPreference = 'Stop'

function Get-VoiceDependency($Path, $Url, $Hash) {
    if (!(Test-Path $Path)) {
        curl.exe -fL --retry 3 --continue-at - $Url -o "$Path.partial"
        if ($LASTEXITCODE -ne 0) { throw "Download failed for $Path" }
        Move-Item -LiteralPath "$Path.partial" -Destination $Path
    }
    if ((Get-FileHash $Path).Hash -ne $Hash) { throw "Checksum mismatch for $Path" }
}

$libraries = @{
    'org.k2fsa.sherpa.onnx' = 'F89F28FC6FBBC894A46C2C73B040780EC6EA7A21400D9D219DCE4D2333981D57'
    'org.k2fsa.sherpa.onnx.runtime.win-x64' = '2257C06893D1D90792EA3157606DE33A51122D935B6913BED5442D2FFB9E9BD7'
}
foreach ($id in $libraries.Keys) {
    $url = "https://api.nuget.org/v3-flatcontainer/$id/1.13.8/$id.1.13.8.nupkg"
    Get-VoiceDependency ".cache/$id.zip" $url $libraries[$id]
    Expand-Archive ".cache/$id.zip" -DestinationPath ".cache/$id" -Force
}
Copy-Item '.cache/org.k2fsa.sherpa.onnx/lib/net45/sherpa-onnx.dll',
    '.cache/org.k2fsa.sherpa.onnx.runtime.win-x64/runtimes/win-x64/native/*.dll' -Destination $Destination -Force
Copy-Item 'src/desktop/licenses' -Destination $Destination -Recurse -Force

$model = 'kokoro-multi-lang-v1_1'
$archive = '.cache/kokoro-full.tar.bz2'
Get-VoiceDependency $archive "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/$model.tar.bz2" 'B78E1AC42B852E839CCEAAFBE88F66806BF5860992D1D7B9A3F2AD1198427AED'
if (!(Test-Path ".cache/full/$model/number-zh.fst")) {
    New-Item -ItemType Directory -Path .cache/full -Force | Out-Null
    tar.exe -xf $archive -C .cache/full
    if ($LASTEXITCODE -ne 0) { throw 'Voice model extraction failed' }
}
New-Item -ItemType Directory -Path "$Destination/voices" -Force | Out-Null
Copy-Item ".cache/full/$model/*" -Destination "$Destination/voices" -Force -Recurse
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /optimize+ /codepage:65001 /out:.cache\VoicePack.exe scripts\VoicePack.cs src\desktop\VoiceCatalog.cs
if ($LASTEXITCODE -ne 0) { throw 'Voice pack compilation failed' }
& .cache\VoicePack.exe ".cache/full/$model/voices.bin" "$Destination/voices/voices.bin"
if ($LASTEXITCODE -ne 0) { throw 'Voice pack generation failed' }
Copy-Item 'src/desktop/previews' -Destination "$Destination/voices" -Force -Recurse
