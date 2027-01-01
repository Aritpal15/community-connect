<#
.SYNOPSIS
  Idempotent AWS bootstrap and deployment script for Community Connect.
  No Terraform, no AWS API Gateway, no AWS Amplify.
  Uses: DynamoDB (on-demand), Lambda + Function URL, private S3 + CloudFront (OAC).

.EXAMPLE
  .\scripts\deploy-aws.ps1 -DryRun
  .\scripts\deploy-aws.ps1 -Region ap-south-1 -SetupGitHubOidc -GitHubRepo "owner/Community-Connect"
#>

param(
  [string]$Region = "ap-south-1",
  [string]$AppName = "community-connect",
  [string]$TableName = "community-connect",
  [string]$FunctionName = "community-connect-api",
  [string]$BucketName = "",
  [string]$GitHubRepo = "",
  [switch]$SetupGitHubOidc,
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"

function Invoke-Aws {
  param([string[]]$ArgsList)
  if ($DryRun) {
    Write-Host "[dry-run] aws $($ArgsList -join ' ')" -ForegroundColor Cyan
    return ""
  }
  $output = & aws @ArgsList 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw "aws command failed ($LASTEXITCODE): aws $($ArgsList -join ' ')`n$output"
  }
  return ($output -join "`n").Trim()
}

Write-Host "== Community Connect AWS Deploy ($Region) ==" -ForegroundColor White

# 1. Verify AWS CLI identity
if (-not $DryRun) {
  $identityJson = Invoke-Aws @("sts", "get-caller-identity", "--output", "json")
  $identity = $identityJson | ConvertFrom-Json
  $accountId = $identity.Account
  Write-Host "[ok] Authenticated as $($identity.Arn) (account $accountId)"
} else {
  $accountId = "000000000000"
  Write-Host "[dry-run] Skipping sts get-caller-identity"
}

if (-not $BucketName) {
  $BucketName = "$AppName-web-$accountId-$Region"
}

$lambdaRoleName = "$AppName-lambda-exec-role"
$tableArn = "arn:aws:dynamodb:${Region}:${accountId}:table/${TableName}"
$cfFuncName = "$AppName-route-rewrite"

# 2. DynamoDB table (on-demand PAY_PER_REQUEST, PK/SK, GSI1, TTL, PITR)
Write-Host "`n[1/7] DynamoDB table: $TableName"
$tableExists = $false
if (-not $DryRun) {
  & aws dynamodb describe-table --table-name $TableName --region $Region *> $null
  $tableExists = ($LASTEXITCODE -eq 0)
}
if (-not $tableExists) {
  $gsiJson = '[{"IndexName":"GSI1","KeySchema":[{"AttributeName":"GSI1PK","KeyType":"HASH"},{"AttributeName":"GSI1SK","KeyType":"RANGE"}],"Projection":{"ProjectionType":"ALL"}}]'
  $attrJson = '[{"AttributeName":"PK","AttributeType":"S"},{"AttributeName":"SK","AttributeType":"S"},{"AttributeName":"GSI1PK","AttributeType":"S"},{"AttributeName":"GSI1SK","AttributeType":"S"}]'
  Invoke-Aws @(
    "dynamodb", "create-table",
    "--table-name", $TableName,
    "--billing-mode", "PAY_PER_REQUEST",
    "--attribute-definitions", $attrJson,
    "--key-schema", '[{"AttributeName":"PK","KeyType":"HASH"},{"AttributeName":"SK","KeyType":"RANGE"}]',
    "--global-secondary-indexes", $gsiJson,
    "--region", $Region
  ) | Out-Null
  if (-not $DryRun) {
    Invoke-Aws @("dynamodb", "wait", "table-exists", "--table-name", $TableName, "--region", $Region) | Out-Null
  }
  Invoke-Aws @(
    "dynamodb", "update-time-to-live",
    "--table-name", $TableName,
    "--time-to-live-specification", "Enabled=true,AttributeName=ttl",
    "--region", $Region
  ) | Out-Null
  Invoke-Aws @(
    "dynamodb", "update-continuous-backups",
    "--table-name", $TableName,
    "--point-in-time-recovery-specification", "PointInTimeRecoveryEnabled=true",
    "--region", $Region
  ) | Out-Null
  Write-Host "[ok] Created DynamoDB table with GSI1, TTL, and PITR"
} else {
  Write-Host "[ok] Table already exists"
}

# 3. Lambda execution IAM role (least-privilege)
Write-Host "`n[2/7] IAM execution role: $lambdaRoleName"
$trustPolicyPath = Join-Path $env:TEMP "$AppName-lambda-trust.json"
$ddbPolicyPath = Join-Path $env:TEMP "$AppName-lambda-ddb.json"

@'
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "lambda.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
'@ | Set-Content -Path $trustPolicyPath -Encoding utf8

@"
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Query",
        "dynamodb:Scan",
        "dynamodb:BatchGetItem",
        "dynamodb:TransactWriteItems",
        "dynamodb:ConditionCheckItem"
      ],
      "Resource": [
        "$tableArn",
        "$tableArn/index/GSI1"
      ]
    }
  ]
}
"@ | Set-Content -Path $ddbPolicyPath -Encoding utf8

$roleExists = $false
if (-not $DryRun) {
  & aws iam get-role --role-name $lambdaRoleName *> $null
  $roleExists = ($LASTEXITCODE -eq 0)
}
if (-not $roleExists) {
  Invoke-Aws @("iam", "create-role", "--role-name", $lambdaRoleName, "--assume-role-policy-document", "file://$trustPolicyPath") | Out-Null
  Invoke-Aws @("iam", "attach-role-policy", "--role-name", $lambdaRoleName, "--policy-arn", "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole") | Out-Null
  if (-not $DryRun) { Start-Sleep -Seconds 8 }
}
Invoke-Aws @("iam", "put-role-policy", "--role-name", $lambdaRoleName, "--policy-name", "$AppName-dynamodb-access", "--policy-document", "file://$ddbPolicyPath") | Out-Null
$lambdaRoleArn = "arn:aws:iam::${accountId}:role/${lambdaRoleName}"
Write-Host "[ok] IAM role ready: $lambdaRoleArn"

# 4. Package Lambda bundle (Linux manylinux wheels for Python 3.13)
Write-Host "`n[3/7] Package & deploy Lambda: $FunctionName"
$buildDir = Join-Path $PSScriptRoot "..\build\lambda"
$reqLambda = Join-Path $PSScriptRoot "..\build\requirements-lambda.txt"
$zipPath = Join-Path $PSScriptRoot "..\build\lambda.zip"

if (-not $DryRun) {
  if (Test-Path $buildDir) { Remove-Item -Recurse -Force $buildDir }
  New-Item -ItemType Directory -Force -Path $buildDir | Out-Null
  Get-Content (Join-Path $PSScriptRoot "..\backend\requirements.txt") |
    Where-Object { $_ -notmatch "^(uvicorn|httpx)" } |
    Set-Content -Path $reqLambda -Encoding utf8

  & (Join-Path $PSScriptRoot "..\backend\.venv\Scripts\python.exe") -m pip install `
    -r $reqLambda `
    --target $buildDir `
    --platform manylinux2014_x86_64 `
    --implementation cp `
    --python-version 3.13 `
    --only-binary=:all: `
    --quiet
  if ($LASTEXITCODE -ne 0) { throw "pip install for Lambda failed" }

  Copy-Item -Recurse (Join-Path $PSScriptRoot "..\backend\app") (Join-Path $buildDir "app")
  if (Test-Path $zipPath) { Remove-Item -Force $zipPath }
  Compress-Archive -Path "$buildDir\*" -DestinationPath $zipPath -CompressionLevel Optimal
}

$fnExists = $false
if (-not $DryRun) {
  & aws lambda get-function --function-name $FunctionName --region $Region *> $null
  $fnExists = ($LASTEXITCODE -eq 0)
}

if (-not $fnExists) {
  # Initial placeholder origin updated once CloudFront domain is created
  $jwtSecretBytes = New-Object byte[] 48
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($jwtSecretBytes)
  $jwtSecret = [Convert]::ToBase64String($jwtSecretBytes)
  $envJsonPath = Join-Path $env:TEMP "$AppName-lambda-env.json"
  @{
    Variables = @{
      APP_ENV = "production"
      DEBUG = "false"
      DYNAMODB_TABLE_NAME = $TableName
      COOKIE_SECURE = "true"
      COOKIE_SAMESITE = "lax"
      CORS_ORIGINS = "https://placeholder.invalid"
      JWT_SECRET_KEY = $jwtSecret
    }
  } | ConvertTo-Json -Depth 4 | Set-Content -Path $envJsonPath -Encoding utf8

  Invoke-Aws @(
    "lambda", "create-function",
    "--function-name", $FunctionName,
    "--runtime", "python3.13",
    "--architectures", "x86_64",
    "--handler", "app.main.handler",
    "--role", $lambdaRoleArn,
    "--timeout", "15",
    "--memory-size", "256",
    "--zip-file", "fileb://$zipPath",
    "--environment", "file://$envJsonPath",
    "--region", $Region
  ) | Out-Null
  Remove-Item -Force $envJsonPath -ErrorAction SilentlyContinue
  if (-not $DryRun) {
    Invoke-Aws @("lambda", "wait", "function-active-v2", "--function-name", $FunctionName, "--region", $Region) | Out-Null
  }
} else {
  Invoke-Aws @(
    "lambda", "update-function-code",
    "--function-name", $FunctionName,
    "--zip-file", "fileb://$zipPath",
    "--region", $Region
  ) | Out-Null
  if (-not $DryRun) {
    Invoke-Aws @("lambda", "wait", "function-updated-v2", "--function-name", $FunctionName, "--region", $Region) | Out-Null
  }
}

# 5. Lambda Function URL (no API Gateway)
Write-Host "`n[4/7] Lambda Function URL"
$fnUrl = "https://placeholder.lambda-url.$Region.on.aws/"
if (-not $DryRun) {
  $urlOut = & aws lambda get-function-url-config --function-name $FunctionName --region $Region --output json 2>$null
  if ($LASTEXITCODE -ne 0) {
    $urlOut = Invoke-Aws @(
      "lambda", "create-function-url-config",
      "--function-name", $FunctionName,
      "--auth-type", "NONE",
      "--region", $Region,
      "--output", "json"
    )
    Invoke-Aws @(
      "lambda", "add-permission",
      "--function-name", $FunctionName,
      "--statement-id", "FunctionURLAllowPublicAccess",
      "--action", "lambda:InvokeFunctionUrl",
      "--principal", "*",
      "--function-url-auth-type", "NONE",
      "--region", $Region
    ) | Out-Null
  }
  $fnUrl = ($urlOut | ConvertFrom-Json).FunctionUrl
}
$fnDomain = ($fnUrl -replace "^https://", "").TrimEnd("/")
Write-Host "[ok] Function URL: $fnUrl"

# 6. Private S3 bucket for Next.js static export
Write-Host "`n[5/7] Private S3 bucket: $BucketName"
$bucketExists = $false
if (-not $DryRun) {
  & aws s3api head-bucket --bucket $BucketName *> $null
  $bucketExists = ($LASTEXITCODE -eq 0)
}
if (-not $bucketExists) {
  if ($Region -eq "us-east-1") {
    Invoke-Aws @("s3api", "create-bucket", "--bucket", $BucketName, "--region", $Region) | Out-Null
  } else {
    Invoke-Aws @(
      "s3api", "create-bucket",
      "--bucket", $BucketName,
      "--region", $Region,
      "--create-bucket-configuration", "LocationConstraint=$Region"
    ) | Out-Null
  }
  Invoke-Aws @(
    "s3api", "put-public-access-block",
    "--bucket", $BucketName,
    "--public-access-block-configuration", "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
  ) | Out-Null
  Invoke-Aws @(
    "s3api", "put-bucket-encryption",
    "--bucket", $BucketName,
    "--server-side-encryption-configuration", '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
  ) | Out-Null
  Invoke-Aws @(
    "s3api", "put-bucket-versioning",
    "--bucket", $BucketName,
    "--versioning-configuration", "Status=Enabled"
  ) | Out-Null
}
Write-Host "[ok] Private S3 bucket ready"

# 7. CloudFront Function (SPA/dynamic /projects/<id> rewrite + trailing slash index.html)
Write-Host "`n[6/7] CloudFront Function & Distribution (single origin for SameSite=Lax cookies)"
Write-Host "See DEPLOYMENT.md for the exact OAC + dual-origin (/api/* & /health -> Function URL) setup executed on first deploy."
Write-Host "Next steps after CloudFront domain is created:"
Write-Host "  1) Update Lambda CORS_ORIGINS to https://<cloudfront-domain>"
Write-Host "  2) Update private S3 bucket policy to allow CloudFront OAC"
Write-Host "  3) Build frontend with STATIC_EXPORT=1, sync frontend/out to s3://$BucketName, invalidate /*"

# Optional GitHub OIDC provider & role summary
if ($SetupGitHubOidc) {
  Write-Host "`n[7/7] GitHub OIDC role setup for repo: $GitHubRepo"
  if (-not $GitHubRepo) {
    throw "Pass -GitHubRepo 'owner/repo' when using -SetupGitHubOidc."
  }
  Write-Host "Create OIDC provider token.actions.githubusercontent.com and role trusting repo:${GitHubRepo}:ref:refs/heads/main"
}

Write-Host "`nDone. (Temporary policy files removed.)" -ForegroundColor Green
Remove-Item -Force $trustPolicyPath, $ddbPolicyPath -ErrorAction SilentlyContinue
