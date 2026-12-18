<#
.SYNOPSIS
  Builds the unsigned LDAPilot .msix for the Microsoft Store (run on Windows).

.DESCRIPTION
  Fills AppxManifest.xml.template with the identity values of the reserved Store
  product (identity.json, from Partner Center > Product identity), copies LDAPilot.exe and the logos
  next to it and runs makeappx.exe (Windows SDK). Upload the result in
  Partner Center > Packages. The Store signs it, so no certificate is needed.

.EXAMPLE
  wails build -platform windows/amd64
  .\build-msix.ps1
#>
[CmdletBinding()]
param(
  # Default: identity.json (the values of the reserved Store product).
  [string] $IdentityName,
  [string] $Publisher,
  [string] $PublisherDisplayName,
  # Default: wails.json info.productVersion + ".0" (the Store needs revision 0).
  [string] $Version,
  [string] $Exe = (Join-Path $PSScriptRoot '..\..\bin\LDAPilot.exe'),
  [string] $DisplayName = 'LDAPilot – LDAP Browser & Directory Admin',
  [string] $Out = (Join-Path $PSScriptRoot 'out')
)
$ErrorActionPreference = 'Stop'

$identity = Get-Content (Join-Path $PSScriptRoot 'identity.json') -Raw | ConvertFrom-Json
if (-not $IdentityName) { $IdentityName = $identity.identityName }
if (-not $Publisher) { $Publisher = $identity.publisher }
if (-not $PublisherDisplayName) { $PublisherDisplayName = $identity.publisherDisplayName }

if (-not $Version) {
  $wails = Get-Content (Join-Path $PSScriptRoot '..\..\..\wails.json') -Raw | ConvertFrom-Json
  $Version = "$($wails.info.productVersion).0"
}
if ($Version -notmatch '^\d+\.\d+\.\d+\.0$') { throw "Version '$Version' must be x.y.z.0 (the Store reserves the last number)." }
if (-not (Test-Path $Exe)) { throw "LDAPilot.exe not found at $Exe. Run: wails build -platform windows/amd64" }
if (-not (Test-Path (Join-Path $PSScriptRoot 'Assets\StoreLogo.png'))) { throw 'Assets are missing: run python make-assets.py first.' }

$makeappx = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\makeappx.exe" -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending | Select-Object -First 1
if (-not $makeappx) { throw 'makeappx.exe not found: install the Windows 10/11 SDK.' }

$stage = Join-Path $Out 'stage'
if (Test-Path $Out) { Remove-Item $Out -Recurse -Force }
New-Item -ItemType Directory -Path $stage | Out-Null
Copy-Item $Exe (Join-Path $stage 'LDAPilot.exe')
Copy-Item (Join-Path $PSScriptRoot 'Assets') (Join-Path $stage 'Assets') -Recurse

$xml = Get-Content (Join-Path $PSScriptRoot 'AppxManifest.xml.template') -Raw -Encoding UTF8
$esc = { param($s) [System.Security.SecurityElement]::Escape($s) }
$xml = $xml.Replace('__IDENTITY_NAME__', (& $esc $IdentityName)).Replace('__PUBLISHER__', (& $esc $Publisher)).
  Replace('__PUBLISHER_DISPLAY_NAME__', (& $esc $PublisherDisplayName)).Replace('__DISPLAY_NAME__', (& $esc $DisplayName)).
  Replace('__VERSION__', $Version)
[System.IO.File]::WriteAllText((Join-Path $stage 'AppxManifest.xml'), $xml, (New-Object System.Text.UTF8Encoding($false)))

$msix = Join-Path $Out "LDAPilot_$Version`_x64.msix"
& $makeappx.FullName pack /d $stage /p $msix /o
if ($LASTEXITCODE -ne 0) { throw "makeappx failed with exit code $LASTEXITCODE" }
Write-Host "Built $msix"
