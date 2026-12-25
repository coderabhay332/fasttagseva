# Manual endpoint smoke test. Starts the compiled server, exercises every
# route, prints PASS/FAIL per check, then stops the server.
$ErrorActionPreference = 'Continue'
$base = 'http://localhost:5000/api'
$results = @()
function Check($name, $cond, $detail) {
  $script:results += [pscustomobject]@{ Name = $name; Pass = [bool]$cond; Detail = $detail }
  $tag = if ($cond) { 'PASS' } else { 'FAIL' }
  Write-Host ("[{0}] {1} {2}" -f $tag, $name, $detail)
}
# Returns @{ status; body } for any response, including errors.
function Req($method, $url, $headers, $body, $contentType) {
  try {
    $p = @{ Method = $method; Uri = $url; Headers = $headers; ErrorAction = 'Stop' }
    if ($null -ne $body) { $p.Body = $body }
    if ($contentType) { $p.ContentType = $contentType }
    $r = Invoke-WebRequest @p
    return @{ status = [int]$r.StatusCode; body = ($r.Content | ConvertFrom-Json -ErrorAction SilentlyContinue); raw = $r.Content }
  } catch {
    $resp = $_.Exception.Response
    $status = if ($resp) { [int]$resp.StatusCode.value__ } else { 0 }
    $raw = ''
    try { $sr = New-Object IO.StreamReader($resp.GetResponseStream()); $raw = $sr.ReadToEnd() } catch {}
    return @{ status = $status; body = ($raw | ConvertFrom-Json -ErrorAction SilentlyContinue); raw = $raw }
  }
}

# ---- Start server ----
$srv = Start-Process -FilePath 'node' -ArgumentList 'dist/index.js' -WorkingDirectory $PSScriptRoot -PassThru -WindowStyle Hidden -RedirectStandardOutput "$PSScriptRoot\srv-run.log" -RedirectStandardError "$PSScriptRoot\srv-err.log"
Write-Host "Started server pid=$($srv.Id), waiting for port 5000..."
$up = $false
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 1
  try { $null = Invoke-WebRequest -Uri 'http://localhost:5000/' -TimeoutSec 2 -ErrorAction Stop; $up = $true; break } catch {
    if ($_.Exception.Response) { $up = $true; break }  # responded (even error) => listening
  }
}
Check 'server-boots' $up "port 5000 listening=$up"
if (-not $up) {
  Write-Host '--- srv-err.log ---'; Get-Content "$PSScriptRoot\srv-err.log" -ErrorAction SilentlyContinue
  Write-Host '--- srv-run.log ---'; Get-Content "$PSScriptRoot\srv-run.log" -ErrorAction SilentlyContinue
  if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force }
  return
}

$json = 'application/json'
$ts = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$email = "smoke+$ts@example.com"
$password = 'Passw0rd!23'

# ---- Health ----
$h = Req 'GET' 'http://localhost:5000/' $null $null $null
Check 'health-root' ($h.status -eq 200) "status=$($h.status)"

# ---- Auth: unauth access rejected ----
$u = Req 'GET' "$base/users/me" $null $null $null
Check 'users/me-no-token-401' ($u.status -eq 401) "status=$($u.status) success=$($u.body.success)"
Check 'error-shape-success-false' ($u.body.success -eq $false -and $u.body.error_code -eq 401) "error_code=$($u.body.error_code)"

# ---- Create user ----
$cu = Req 'POST' "$base/users/create" @{} (@{ name='Smoke Test'; email=$email; password=$password; phone='9876543210' } | ConvertTo-Json) $json
Check 'users/create' ($cu.status -eq 200 -or $cu.status -eq 201) "status=$($cu.status)"

# ---- Create user validation (missing fields -> 400) ----
$cuBad = Req 'POST' "$base/users/create" @{} (@{ email='not-an-email' } | ConvertTo-Json) $json
Check 'users/create-validation-400' ($cuBad.status -eq 400) "status=$($cuBad.status)"

# ---- Login ----
$li = Req 'POST' "$base/users/login" @{} (@{ email=$email; password=$password } | ConvertTo-Json) $json
$token = $li.body.data.accessToken
Check 'users/login' ($li.status -eq 200 -and $token) "status=$($li.status) hasToken=$([bool]$token)"
$auth = @{ Authorization = "Bearer $token" }

# ---- Login wrong password -> 401 ----
$liBad = Req 'POST' "$base/users/login" @{} (@{ email=$email; password='wrongpass' } | ConvertTo-Json) $json
Check 'users/login-wrong-401' ($liBad.status -eq 401) "status=$($liBad.status)"

# ---- me with token ----
$me = Req 'GET' "$base/users/me" $auth $null $null
Check 'users/me-authed' ($me.status -eq 200) "status=$($me.status)"

# ---- Invalid token -> 401 ----
$meBad = Req 'GET' "$base/users/me" @{ Authorization = 'Bearer garbage.token.here' } $null $null
Check 'users/me-bad-token-401' ($meBad.status -eq 401) "status=$($meBad.status)"

# ---- Profile ----
$pm = Req 'GET' "$base/profiles/me" $auth $null $null
Check 'profiles/me' ($pm.status -eq 200) "status=$($pm.status)"
$pu = Req 'POST' "$base/profiles/update" $auth (@{ phone='9876543210'; pancardNumber='ABCDE1234F'; dateOfBirth='1990-01-01' } | ConvertTo-Json) $json
Check 'profiles/update' ($pu.status -eq 200) "status=$($pu.status)"

# ---- Applications ----
$ac = Req 'POST' "$base/applications/create" $auth (@{ vehicle='MH12AB1234'; engineNumber='ENG123456'; chasisNumber='CHS123456' } | ConvertTo-Json) $json
$appId = $ac.body.data._id
Check 'applications/create' (($ac.status -eq 200 -or $ac.status -eq 201) -and $appId) "status=$($ac.status) id=$appId"

$acBad = Req 'POST' "$base/applications/create" $auth (@{ vehicle='' } | ConvertTo-Json) $json
Check 'applications/create-validation-400' ($acBad.status -eq 400) "status=$($acBad.status)"

$amy = Req 'GET' "$base/applications/my-application" $auth $null $null
Check 'applications/my-application' ($amy.status -eq 200) "status=$($amy.status)"

$aget = Req 'GET' "$base/applications/$appId" $auth $null $null
Check 'applications/:id' ($aget.status -eq 200) "status=$($aget.status)"

$agetBad = Req 'GET' "$base/applications/000000000000000000000000" $auth $null $null
Check 'applications/:id-404' ($agetBad.status -eq 404) "status=$($agetBad.status)"

# ---- Upload with NO file -> expect 400 (our fixed status), not 500 ----
$upNoFile = Req 'POST' "$base/applications/upload-rc/$appId" $auth '' $null
Check 'applications/upload-no-file-not-500' ($upNoFile.status -ne 500) "status=$($upNoFile.status) (expect 400)"

# ---- USER hitting ADMIN-only route -> 401 ----
$adminOnly = Req 'GET' "$base/applications/" $auth $null $null
Check 'applications/list-admin-only-401' ($adminOnly.status -eq 401) "status=$($adminOnly.status)"

# ---- Delivery (the Bug 2 path) ----
$dc = Req 'POST' "$base/delivery/create" $auth (@{ orderId=$appId; deliveryAddress=@{ pincode='400001'; address='1 Test St'; houseNumber='A-1'; nearby='Landmark' }; trackingNumber='' } | ConvertTo-Json -Depth 5) $json
Check 'delivery/create' ($dc.status -eq 201 -and $dc.body.success -eq $true) "status=$($dc.status) success=$($dc.body.success)"
Check 'delivery/create-envelope' ($null -ne $dc.body.data) "has data envelope"

$dget = Req 'GET' "$base/delivery/get-delivery" $auth $null $null
$saved = $null
if ($dget.body.data) { $saved = $dget.body.data | Where-Object { $_.orderId -eq $appId } }
Check 'delivery/get-delivery' ($dget.status -eq 200 -and $dget.body.success -eq $true) "status=$($dget.status)"
Check 'delivery/address-persisted' ($null -ne $saved -and $saved.deliveryAddress.pincode -eq '400001') "pincode=$($saved.deliveryAddress.pincode)"

$dup = Req 'PUT' "$base/delivery/update-delivery" $auth (@{ orderId=$appId; deliveryAddress=@{ pincode='560002'; address='2 New St'; houseNumber='B-2' }; trackingNumber='TRK1' } | ConvertTo-Json -Depth 5) $json
Check 'delivery/update' ($dup.status -eq 200 -and $dup.body.data.deliveryAddress.pincode -eq '560002') "pincode=$($dup.body.data.deliveryAddress.pincode)"

$dcBad = Req 'POST' "$base/delivery/create" $auth (@{ trackingNumber='x' } | ConvertTo-Json) $json
Check 'delivery/create-validation-400' ($dcBad.status -eq 400) "status=$($dcBad.status)"

# ---- Payments ----
$ptc = Req 'GET' "$base/payments/test-config" $null $null $null
Check 'payments/test-config-public' ($ptc.status -eq 200 -or $ptc.status -eq 500) "status=$($ptc.status)"
$plist = Req 'GET' "$base/payments/list" $auth $null $null
Check 'payments/list' ($plist.status -eq 200) "status=$($plist.status)"
$pappAdmin = Req 'GET' "$base/payments/application/$appId" $auth $null $null
Check 'payments/application-admin-only-401' ($pappAdmin.status -eq 401) "status=$($pappAdmin.status)"

# ---- Webhook: bad signature -> 400 ----
$wh = Req 'POST' 'http://localhost:5000/api/payments/webhook' @{ 'x-razorpay-signature'='bad' } '{"event":"payment.captured"}' $json
Check 'payments/webhook-bad-sig-400' ($wh.status -eq 400) "status=$($wh.status)"

# ---- forgot-password (nonexistent) -> 404 (our fixed status) ----
$fp = Req 'POST' "$base/users/forgot-password" @{} (@{ email='nobody-xyz@example.com' } | ConvertTo-Json) $json
Check 'users/forgot-password-404' ($fp.status -eq 404) "status=$($fp.status)"

# ---- reset-password bad token -> 400 (our fixed status) ----
$rp = Req 'POST' "$base/users/reset-password" @{} (@{ token='bad.token'; newPassword='Whatever123!' } | ConvertTo-Json) $json
Check 'users/reset-password-400' ($rp.status -eq 400) "status=$($rp.status)"

# ---- Cleanup: delete the test application requires ADMIN; leave it, just report ----

# ---- Summary ----
Write-Host ''
$pass = ($results | Where-Object { $_.Pass }).Count
$fail = ($results | Where-Object { -not $_.Pass }).Count
Write-Host ("SUMMARY: {0} passed, {1} failed" -f $pass, $fail)
if ($fail -gt 0) { $results | Where-Object { -not $_.Pass } | Format-Table Name, Detail -AutoSize | Out-String | Write-Host }

# ---- Stop server ----
if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force; Write-Host "Stopped server pid=$($srv.Id)" }
