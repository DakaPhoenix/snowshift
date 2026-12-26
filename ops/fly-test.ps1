#requires -Version 7.2
# Private, one-shot Sprites 2 test for Snowshift. No elevation or login prompts.
# Preview offline with pwsh -File ops/fly-test.ps1 -Org SLUG -Connector hackmas-synthetic.
# After owner approval and browser sign-in, add -Run to use existing starter credit.
# Leaves the newly created Sprite cold. Its scratch files are discarded. Does not
# delete the Sprite or edit a connector. A second run needs a fresh approved name.
param(
    [string] $Org,
    [string] $Connector = 'hackmas-synthetic',
    [string] $SpriteName = 'hackmas-connector-probe',
    [switch] $Run
)

$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$files = @('agent.mjs', 'engine.mjs', 'feed.mjs')

function Invoke-SnowshiftFly {
    param([string[]] $Arguments, [switch] $Discard)
    # No shell expansion, raw CLI streams or interactive prompts. Run against
    # the saved login, never a token, endpoint or organization inherited by accident.
    $config = [Diagnostics.ProcessStartInfo]::new()
    $config.FileName = (Get-Command fly.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    $config.WorkingDirectory = $project
    $config.UseShellExecute = $false
    $config.CreateNoWindow = $true
    $config.RedirectStandardInput = $true
    $config.RedirectStandardOutput = $true
    $config.RedirectStandardError = $true
    foreach ($name in @($config.Environment.Keys)) {
        if ($name -match '^(FLY_|FLYCTL_|SPRITES?_|CURL_)') { [void] $config.Environment.Remove($name) }
    }
    $config.Environment['FLY_NO_PROMPT'] = '1'
    $config.Environment['FLY_NO_UPDATE_CHECK'] = '1'
    foreach ($argument in $Arguments) { $config.ArgumentList.Add($argument) }
    $process = [Diagnostics.Process]::new()
    $process.StartInfo = $config
    try {
        [void] $process.Start()
        $process.StandardInput.Close()
        $out = $process.StandardOutput.ReadToEndAsync()
        $err = $process.StandardError.BaseStream.CopyToAsync([IO.Stream]::Null)
        if (-not $process.WaitForExit(90000)) {
            $process.Kill($true)
            throw 'CLI timeout'
        }
        if ($process.ExitCode -ne 0) { throw 'CLI refused operation' }
        if (-not $Discard) {
            $json = $out.GetAwaiter().GetResult()
            if ($json.Length -gt 2MB -or $json -notmatch '^\s*\{') { throw 'Expected one object' }
            return ConvertFrom-Json -InputObject $json -AsHashtable -Depth 32 -ErrorAction Stop
        }
    } finally {
        $process.Dispose()
    }
}

function Test-SnowshiftNumber {
    param($Value)
    return (($Value -is [long] -or $Value -is [int] -or $Value -is [double]) -and
        [double]::IsFinite($Value) -and $Value -ge 0 -and $Value -lt 10000000)
}

function Assert-SnowshiftCredit {
    $bill = Invoke-SnowshiftFly @('billing', '-o', $Org, '--json')
    if ($bill.organization -cne $Org -or $bill.plan -notin @('Free', 'Free Plan') -or
        $bill.billing_status -notin @('CURRENT', 'TRIAL_ACTIVE') -or
        $bill.card_on_file -isnot [bool] -or $bill.card_on_file -or
        $bill.billed_by_parent -isnot [bool] -or $bill.billed_by_parent -or
        $bill.purchased_credit_cents -ne 0 -or $bill.period.total_cents -ne 0) { throw 'Billing guard' }
    $credit = @($bill.credits | Where-Object { $_.kind -ceq 'starter' })
    # Reserve headroom for delayed metering. The one-cent Sprite limit is checked
    # roughly every five minutes and resets at the UTC month boundary.
    if ($credit.Count -ne 1 -or -not (Test-SnowshiftNumber $credit[0].remaining_cents) -or
        $credit[0].remaining_cents -lt 5 -or
        [datetimeoffset]$credit[0].expires_at -le [datetimeoffset]::UtcNow.AddMinutes(5)) { throw 'Starter guard' }
}

function Assert-SnowshiftScope {
    param([int] $ExpectedCount)
    # A name prefix is not an exact name. Exclude any other matching Sprite
    # before creating one and recheck the effective policy before the upload.
    $list = Invoke-SnowshiftFly @('sprites','list','-o',$Org,'--json')
    if ($list.sprites -isnot [array]) { throw 'Missing inventory' }
    $matchesPrefix = @($list.sprites | Where-Object { $_.name.StartsWith($SpriteName, [StringComparison]::Ordinal) })
    if ($matchesPrefix.Count -ne $ExpectedCount -or
        ($ExpectedCount -eq 1 -and $matchesPrefix[0].name -cne $SpriteName)) { throw 'Sprite collision' }
    $response = Invoke-SnowshiftFly @('sprites','api','-o',$Org,'/v1/oauth/connections','--max-time','20')
    $match = @($response.connections | Where-Object { $_.provider_account_name -ceq $Connector })
    $entry = $match[0]
    $policy = $entry.access_policy
    if ($match.Count -ne 1 -or $entry.provider -cne 'custom_api' -or
        [string]::IsNullOrWhiteSpace($entry.id) -or $entry.needs_reauth -or
        $entry.sprite_count -ne $ExpectedCount -or $policy.allow_all -or
        $policy.name_prefix -cne $SpriteName -or $policy.sprite_labels.Count -gt 0) { throw 'Connector guard' }
    # The gateway appends /status/200. Accept only a bare HTTPS origin. Ignore
    # display names, test URLs and usage examples as evidence of the destination.
    $origins = @($entry.provider_info.base_api_url, $entry.provider_info.custom_api.base_api_url,
        $entry.provider_info.base_url) | Where-Object { $null -ne $_ }
    if (-not $origins) { throw 'Missing Custom API origin' }
    foreach ($origin in $origins) {
        if ($origin -isnot [string] -or $origin -cnotmatch '\Ahttps://httpbin\.org/?\z') { throw 'Wrong Custom API origin' }
    }
    return $entry.id
}

function Get-SnowshiftInfo {
    param([string] $ExpectedId)
    $info = Invoke-SnowshiftFly @('sprites','info','-o',$Org,$SpriteName,'--json')
    if ($info.id -cne $ExpectedId -or $info.name -cne $SpriteName -or
        ($info.organization -and $info.organization -cne $Org)) { throw 'Sprite identity changed' }
    return $info
}

function Get-SnowshiftProof {
    param($Report)
    if ($Report.ok -isnot [bool] -or -not $Report.ok -or $Report.source -cne 'sprite') { throw 'Unverified proof' }
    $proof = [ordered]@{ ok = $true; source = 'sprite' }
    foreach ($key in @('available','planned','moved','blocked','finish')) {
        if (-not (Test-SnowshiftNumber $Report[$key])) { throw 'Unexpected proof field' }
        $proof[$key] = $Report[$key]
    }
    return ConvertTo-Json $proof -Compress
}

function Invoke-SnowshiftTest {
    $stage = 'validating arguments'
    $ownedId = $null
    $mayHaveStarted = $false
    $verifiedCold = $false
    $failed = $false
    try {
        if (-not $Run) {
            return 'Preview only. No network or Fly changes. With -Run, check no-card starter credit and connector scope, create one private ephemeral Sprite, set a one-cent limit, run three reviewed files for up to 30 seconds and cold-stop it.'
        }
        if ($Org -cnotmatch '\A[a-z0-9][a-z0-9-]{0,62}\z' -or
            $SpriteName -cnotmatch '\A[a-z0-9][a-z0-9-]{0,61}[a-z0-9]\z' -or
            $Connector -cne 'hackmas-synthetic') { throw 'Missing or invalid parameters' }
        $stage = 'checking local source files'
        foreach ($file in $files) {
            $item = Get-Item -LiteralPath (Join-Path $project $file)
            if ($item -isnot [IO.FileInfo] -or $item.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint) -or
                $item.Length -le 0 -or $item.Length -gt 1MB) { throw 'Invalid source file' }
        }
        $stage = 'checking the Free plan, no card and at least five cents of valid starter credit'
        Assert-SnowshiftCredit
        $stage = 'checking a fresh name, the dedicated Custom API policy and its HTTPS origin'
        $connectorId = Assert-SnowshiftScope 0
        $stage = 'creating a stopped scratch Sprite'
        $new = Invoke-SnowshiftFly @('sprites','create','-o',$Org,$SpriteName,'--json','--skip-console',
            '--no-start','--ephemeral-disk','--max-cpus','1','--max-ram-gb','1','--idle-timeout','10s')
        if ($new.name -cne $SpriteName -or [string]::IsNullOrWhiteSpace($new.id) -or
            ($new.organization -and $new.organization -cne $Org)) { throw 'No ownership proof' }
        $ownedId = $new.id
        $mayHaveStarted = $new.status -cne 'cold'
        if ($mayHaveStarted) { throw 'Unexpected startup' }
        $stage = 'setting and verifying the one-cent limit'
        Invoke-SnowshiftFly @('sprites','spend-limit','set','-o',$Org,$SpriteName,'0.01','--json') -Discard
        $budget = Invoke-SnowshiftFly @('sprites','spend-limit','-o',$Org,$SpriteName,'--json')
        if ($budget.sprite -cne $SpriteName -or $budget.spend_limit.amount_cents -ne 1 -or
            $budget.spend_limit.reached -isnot [bool] -or $budget.spend_limit.reached) { throw 'Limit guard' }
        $stage = 'checking private access, resources and effective connector permissions'
        $cfg = Invoke-SnowshiftFly @('sprites','config','-o',$Org,$SpriteName,'--json')
        $res = $cfg.resources
        if ($cfg.sprite -cne $SpriteName -or $cfg.url_auth -cne 'sprite' -or $cfg.private_access -cne 'admins' -or
            $cfg.service_url_auth.Count -gt 0 -or $res.ephemeral_disk -isnot [bool] -or -not $res.ephemeral_disk -or
            $res.max_cpus -ne 1 -or $res.max_ram_gb -ne 1 -or $res.idle_timeout_ms -ne 10000 -or
            ($null -ne $res.auto_idle -and [string]$res.auto_idle -notin @('true','warm','suspend'))) { throw 'Config guard' }
        if ((Assert-SnowshiftScope 1) -cne $connectorId) { throw 'Policy changed' }
        $info = Get-SnowshiftInfo $ownedId
        $permitted = @($info.connectors | Where-Object { $_.allowed })
        if ($info.status -cne 'cold' -or $info.spend_limit.amount_cents -ne 1 -or
            $permitted.Count -ne 1 -or $permitted[0].id -cne $connectorId -or
            $permitted[0].provider -cne 'custom_api' -or $permitted[0].name -cne $Connector -or
            $permitted[0].allowed -isnot [bool]) { throw 'Unexpected reach' }
        $stage = 'rechecking credit immediately before waking'
        Assert-SnowshiftCredit
        $stage = 'uploading the three approved files'
        $mayHaveStarted = $true
        $push = @('sprites','file','push','-o',$Org,'-s',$SpriteName,'--parents') + $files + @('/tmp/snowshift/')
        Invoke-SnowshiftFly $push -Discard
        $stage = 'running the agent and verifying its connector proof'
        $result = Invoke-SnowshiftFly @('sprites','exec','-o',$Org,'-s',$SpriteName,'--timeout','30s',
            '--no-port-forward','--no-stdin','--','node','/tmp/snowshift/agent.mjs','--sprite',$Connector)
        $proof = Get-SnowshiftProof $result
    } catch {
        $failed = $true
    } finally {
        if ($ownedId -and $mayHaveStarted) {
            # Only operate on the new scratch instance. Never destroy or replace a Sprite.
            try {
                $before = Get-SnowshiftInfo $ownedId
                if ($before.status -cne 'cold') {
                    Invoke-SnowshiftFly @('sprites','stop','-o',$Org,'--cold',$SpriteName,'--json') -Discard
                }
                $verifiedCold = (Get-SnowshiftInfo $ownedId).status -ceq 'cold'
            } catch { $verifiedCold = $false }
        }
    }
    if ($ownedId -and $mayHaveStarted -and -not $verifiedCold) { throw 'Cold stop unconfirmed. Check the new Sprite in Fly immediately.' }
    if ($failed) { throw "Snowshift stopped while $stage. No verified run." }
    return $proof
}

try { Invoke-SnowshiftTest } catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
