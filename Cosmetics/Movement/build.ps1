$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$sdk=(dotnet --list-sdks | Where-Object {$_ -match '^10\.'} | Select-Object -Last 1)
if(!$sdk){throw 'Requires .NET 10 SDK'}
$compiler=Join-Path (($sdk -split '\[')[1].Trim(']')) ($sdk.Split(' ')[0]+'/Roslyn/bincore/csc.dll')
$css='../Server/game/csgo/addons/counterstrikesharp'
$runtime=dotnet --list-runtimes|Where-Object {$_ -match '^Microsoft.NETCore.App 10\.0\.'}|Select-Object -Last 1
if(!$runtime){throw 'Requires .NET 10 runtime'}
$dir=Join-Path (($runtime -split '\[')[1].Trim(']')) ($runtime.Split(' ')[1])
$refs=Get-ChildItem "$dir/*.dll"|Where-Object Name -Match '^(System\.|netstandard|mscorlib|Microsoft\.CSharp)'|Where-Object Name -NotMatch 'Native.dll'|ForEach-Object {"/r:$($_.FullName)"}
& dotnet $compiler /nologo /langversion:preview /nullable:enable /utf8output /optimize+ /nostdlib+ @refs /target:library /out:MovementMenu.dll "/r:$css/api/CounterStrikeSharp.API.dll" "/r:$css/api/Microsoft.Extensions.Logging.Abstractions.dll" "/r:$css/shared/MenuManagerApi/MenuManagerApi.dll" '../../Duo/Practice.cs' MovementMenu.cs
if($LASTEXITCODE){throw 'Compilation failed'}
$target="$css/plugins/MovementMenu"
New-Item -ItemType Directory -Force $target|Out-Null
Copy-Item MovementMenu.dll "$target/MovementMenu.dll.new" -Force
[IO.File]::Move((Resolve-Path "$target/MovementMenu.dll.new").Path,(Join-Path (Resolve-Path $target).Path "MovementMenu.dll"),$true)
