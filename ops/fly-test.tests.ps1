#requires -Version 7.2
# Offline fault injection. Run with pwsh -File ops/fly-test.tests.ps1.
# No elevation, network, account, writes, test framework or cleanup required.
$ErrorActionPreference = 'Stop'
$preview = . (Join-Path $PSScriptRoot 'fly-test.ps1') -Org 'demo' -Connector 'hackmas-synthetic'
if ($preview -notlike 'Preview only*') { throw 'Expected offline preview' }

# Keep the file check independent of concurrent edits to the actual JS bundle.
function Get-Item {
    param($LiteralPath)
    return Microsoft.PowerShell.Management\Get-Item -LiteralPath $PSCommandPath
}
function Invoke-SnowshiftFly {
    param([string[]] $Arguments, [switch] $Discard)
    $command = if ($Arguments[0] -eq 'billing') { 'billing' } else { $Arguments[1] }
    $trace.Add($command)
    if ($Arguments -notcontains 'demo') { throw 'Unexpected organization' }
    switch ($command) {
        'billing' {
            $credit = @{ kind='starter'; remaining_cents=100; expires_at=[datetimeoffset]::UtcNow.AddDays(2) }
            if ($fault -eq 'expired') { $credit.expires_at = [datetimeoffset]::UtcNow.AddDays(-2) }
            if ($fault -eq 'empty') { $credit.remaining_cents = 0 }
            return @{ organization='demo'; plan=$(if ($fault -eq 'paid') { 'Developer' } else { 'Free Plan' })
                billing_status='TRIAL_ACTIVE'; billed_by_parent=($fault -eq 'parent')
                card_on_file=($fault -eq 'card' -or ($fault -eq 'lateCard' -and $state.created))
                purchased_credit_cents=0; period=@{ total_cents=0 }; credits=@($credit) }
        }
        'list' {
            $result = @{ sprites=@() }
            if ($state.created -or $fault -eq 'existing') { $result.sprites += @{name=$SpriteName} }
            if ($fault -eq 'prefix') { $result.sprites += @{name="$SpriteName-other"} }
            return $result
        }
        'api' {
            $policy = @{ name_prefix=$SpriteName; allow_all=($fault -eq 'open') }
            if ($fault -eq 'partial') { $policy.name_prefix = 'hackmas-' }
            $c = @{ id='c1'; provider='custom_api'; provider_account_name='hackmas-synthetic'
                    provider_info=@{base_api_url='https://httpbin.org/'}
                    access_policy=$policy; sprite_count=[int]$state.created }
            if ($fault -eq 'wrongHost') { $c.provider_info.base_api_url = 'https://httpbin.org.invalid/' }
            if ($fault -eq 'noOrigin') { $c.provider_info = @{} }
            if ($fault -eq 'http') { $c.provider_info.base_api_url = 'http://httpbin.org/' }
            if ($fault -eq 'conflict') { $c.provider_info.base_url = 'https://other.invalid/' }
            if ($fault -eq 'scopeChange' -and $state.created) { $c.sprite_count = 2 }
            return @{ connections=@($c) }
        }
        'create' {
            if ($Arguments -notcontains '--no-start' -or $Arguments -notcontains '--ephemeral-disk') { throw 'Unsafe create' }
            $state.created = $true
            return @{ id='s1'; name=$SpriteName; organization='demo'; status='cold' }
        }
        'spend-limit' {
            if ($Arguments[2] -eq 'set') {
                if ($Arguments -notcontains '0.01') { throw 'Expected one cent' }
                return
            }
            return @{ sprite=$SpriteName; spend_limit=@{ amount_cents=$(if ($fault -eq 'budget') { 5 } else { 1 }); reached=$false } }
        }
        'config' {
            return @{ sprite=$SpriteName; url_auth=$(if ($fault -eq 'public') { 'public' } else { 'sprite' })
                private_access='admins'; resources=@{ max_cpus=1; max_ram_gb=1; idle_timeout_ms=10000
                ephemeral_disk=($fault -ne 'durable'); auto_idle=$true } }
        }
        'info' {
            $c = @{id='c1';name='hackmas-synthetic';provider='custom_api';allowed=($fault -ne 'denied')}
            $info = @{ id='s1'; name=$SpriteName; organization='demo'; status=$state.status
                       spend_limit=@{amount_cents=1}; connectors=@($c) }
            if ($fault -eq 'extra') { $info.connectors += @{id='c2';allowed=$true} }
            if ($fault -eq 'replaced' -and $state.status -eq 'running') { $info.id='s2' }
            return $info
        }
        'file' {
            $state.status = 'running'
            if ($Arguments -join ' ' -cnotlike '*--parents agent.mjs engine.mjs feed.mjs /tmp/snowshift/') { throw 'Unexpected upload' }
            if ($fault -eq 'upload') { throw 'PRIVATE_TEST_STRING' }
            return
        }
        'exec' {
            if (($Arguments -join ' ') -cnotlike '*--timeout 30s --no-port-forward --no-stdin -- node /tmp/snowshift/agent.mjs --sprite hackmas-synthetic') { throw 'Unexpected exec' }
            if ($fault -eq 'exec') { throw 'PRIVATE_TEST_STRING' }
            $proof = @{ ok=$true; source='sprite'; available=3; planned=4; moved=1; blocked=2; finish=24; note='PRIVATE_TEST_STRING' }
            if ($fault -eq 'unsafe') { $proof.finish='PRIVATE_TEST_STRING' }
            if ($fault -eq 'fixture') { $proof.source='sample' }
            return $proof
        }
        'stop' {
            if ($Arguments -notcontains '--cold' -or $fault -eq 'stop') { throw 'PRIVATE_TEST_STRING' }
            $state.status = 'cold'
            return
        }
        default { throw 'Unexpected call' }
    }
}

$Run = $true
$noCreate = @('expired','empty','paid','parent','card','existing','prefix','open','partial','wrongHost','noOrigin','http','conflict')
$noWake = @('lateCard','scopeChange','budget','public','durable','denied','extra')
$awake = @('upload','exec','unsafe','fixture','stop','replaced','ok')
$cases = $noCreate + $noWake + $awake
foreach ($fault in $cases) {
    $state = @{ created=$false;status='cold' }
    $trace = [Collections.Generic.List[string]]::new()
    $failure = $false
    try { $response = Invoke-SnowshiftTest } catch { $failure = $true; $response = $_.Exception.Message }
    if ($response -match 'PRIVATE_TEST_STRING' -or $failure -eq ($fault -eq 'ok')) { throw "Unexpected outcome for $fault" }
    if (($fault -in $noCreate) -ne (-not $trace.Contains('create'))) { throw "Creation guard failed for $fault" }
    if (($fault -in $awake) -ne $trace.Contains('file')) { throw "Wake guard failed for $fault" }
    if (($fault -in $awake -and $fault -ne 'replaced') -ne $trace.Contains('stop')) { throw "Cold stop guard failed for $fault" }
    if ($fault -in @('replaced','stop') -and $response -notlike 'Cold stop unconfirmed*') { throw 'Unreported stop failure' }
    if ($fault -eq 'ok' -and (($response | ConvertFrom-Json).planned -ne 4 -or $state.status -ne 'cold')) { throw 'Missing proof' }
}
Write-Output "PASS. Offline preview and $($cases.Count) mocked Sprite runs."
