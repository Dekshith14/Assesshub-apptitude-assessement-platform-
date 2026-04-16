Write-Host "🚀 Starting XeSkillz Platform Setup..." -ForegroundColor Cyan

# 1. Environment Check
if (!(Test-Path .env)) {
    Write-Host "⚠️ .env file not found. Creating from template..." -ForegroundColor Yellow
    Copy-Item .env.example .env -ErrorAction SilentlyContinue
}

# 2. Database Migration & Setup
Write-Host "📦 Setting up database schema..." -ForegroundColor Green
node src/scripts/setup_all.js

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Database setup failed. Please check your DB credentials in .env" -ForegroundColor Red
    exit 1
}

# 3. RBAC Seeding (if setup_all didn't do it)
Write-Host "🔑 Ensuring RBAC permissions are populated..." -ForegroundColor Green
node src/scripts/seed_rbac.js

Write-Host "`n🎉 Setup complete! You can now start the server with 'npm run dev'" -ForegroundColor Cyan
Write-Host "Admin Login: madhu@xevyte.com / Admin@123" -ForegroundColor Gray
