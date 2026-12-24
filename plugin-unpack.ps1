param([string]$JobDir)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead((Join-Path $JobDir 'package.zip'))
try {
    if($zip.Entries.Count -gt 1200){throw '文件过多'}
    $files=@{}
    $size=0L
    foreach($item in $zip.Entries){
        $key=$item.FullName.Replace('\','/')
        $size+=$item.Length
        if($size -gt 128MB -or $key.Length -gt 170){throw '解压体积或路径超过限制'}
        foreach($part in $key.TrimEnd('/').Split('/')){
            if(!$part -or $part -match '[<>:"|?*\x00-\x1f]|[. ]$|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)|^\.cs2-manager'){throw '文件路径无效'}
        }
        if($key.EndsWith('/')){continue}
        if($files.ContainsKey($key)){throw '文件重名'}
        $files[$key]=$item
    }
    $matchesDll=@($files.Keys | Where-Object {
        $parts=$_.Split('/')
        $parts.Length -ge 2 -and $parts[-1] -eq ($parts[-2]+'.dll')
    })
    if(!$matchesDll.Count){$matchesDll=@($files.Keys | Where-Object {$_ -match '^[^/]+\.dll$'})}
    if($matchesDll.Count -ne 1){throw '仅支持单插件 ZIP，主 DLL 请放在同名目录中'}
    $main=$matchesDll[0]
    $name=[IO.Path]::GetFileNameWithoutExtension($main)
    $prefix=$main.Substring(0,$main.LastIndexOf('/')+1)
    $out=Join-Path $JobDir 'new'
    foreach($key in $files.Keys){
        if(!$key.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase)){
            if($key -match '(^|/)(readme|license|changelog)(\.[a-z]+)?$'){continue}
            throw '包含插件目录外的依赖或配置，请手动核对安装说明'
        }
        $relative=$key.Substring($prefix.Length)
        if($relative -match '\.(exe|cmd|bat|com|ps1|vbs|lnk|msi|scr|sys|so)$'){throw '包含不支持的程序或平台文件'}
        $dest=[IO.Path]::Combine($out,$relative)
        [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
        $reader=$files[$key].Open()
        try {
            $writer=[IO.File]::Open($dest,[IO.FileMode]::CreateNew)
            try {
                $block=New-Object byte[] 65536
                while(($count=$reader.Read($block,0,$block.Length)) -gt 0){
                    if($writer.Position+$count -gt $files[$key].Length){throw '文件长度异常'}
                    $writer.Write($block,0,$count)
                }
                if($writer.Position -ne $files[$key].Length){throw '文件不完整'}
            } finally {$writer.Dispose()}
        } finally {$reader.Dispose()}
    }
    $dll=Join-Path $out ($name+'.dll')
    $assembly=[Reflection.AssemblyName]::GetAssemblyName($dll)
    if(![Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($dll)).Contains('CounterStrikeSharp.API')){throw '未识别到 CounterStrikeSharp 插件引用'}
    @{name=$name;version=$assembly.Version.ToString()} | ConvertTo-Json -Compress
} catch {
    if($_.Exception.Message -match '^[\u4e00-\u9fff]'){Write-Output $_.Exception.Message}
    exit 1
} finally {$zip.Dispose()}
