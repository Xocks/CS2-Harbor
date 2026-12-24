# Run in PowerShell 7 on Windows x64 with a signed x64 Node.js distribution.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$node=(Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
if((Get-AuthenticodeSignature -LiteralPath $node).Status -ne 'Valid'){throw 'Node.js signature missing or invalid'}
$version=& $node -v
if($version -notmatch '^v(22|24)\.\d+\.\d+$' -or (& $node -p 'process.arch') -ne 'x64'){throw 'Expected x64 Node.js 22 or 24'}
& .\build.cmd
if($LASTEXITCODE){throw 'Build failed'}
$out=Join-Path $PSScriptRoot 'dist'
New-Item -ItemType Directory -Force -Path $out | Out-Null
$license=Join-Path $out 'NODE-LICENSE.txt'
Invoke-WebRequest -UseBasicParsing "https://raw.githubusercontent.com/nodejs/node/$version/LICENSE" -OutFile $license
if((Get-Item $license).Length -lt 10000){throw 'Incomplete Node.js license'}
$files=@('CS2Private.exe','Bridge.exe','PlayerAbilitiesManager.exe','WindowPlacement.exe','index.html','ui.js','ui.css','language.js','en.js',
 'manager.js','plugins.js','plugin-unpack.ps1','maps.js','modes.js','join.js','sakura.js',
 'Cosmetics/database.js','Cosmetics/sync.js','README.md','README.zh-CN.md','README.en.md')
$payload=Join-Path $out 'Harbor.zip'
$stream=[IO.File]::Open($payload,[IO.FileMode]::Create)
$zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
try{
 foreach($name in $files){
   [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $PSScriptRoot $name),$name)
 }
 [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$node,'runtime/node.exe')
 [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$license,'runtime/NODE-LICENSE.txt')
}finally{$zip.Dispose();$stream.Dispose()}
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$setup=Join-Path $out 'CS2-Harbor-Setup-x64.exe'
& $compiler /nologo /codepage:65001 /optimize+ /target:winexe /platform:x64 /win32manifest:app.manifest /r:System.IO.Compression.dll /r:Microsoft.CSharp.dll "/resource:$payload,Harbor.zip" "/out:$setup" Installer.cs
if($LASTEXITCODE){throw 'Installer build failed'}
$sha=(Get-FileHash $setup -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText($setup+'.sha256',$sha+'  '+[IO.Path]::GetFileName($setup)+"\n".Replace('\n',[Environment]::NewLine))
Write-Output "Built CS2 Harbor with Node.js $version. SHA256 $sha"
