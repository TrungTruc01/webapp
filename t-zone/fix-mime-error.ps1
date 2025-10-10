# Fix MIME type error for Vite
Write-Host "🔧 Fixing MIME type error..."

# Stop any running processes
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force

# Clean cache and build files
if (Test-Path "node_modules\.vite") {
    Remove-Item -Recurse -Force "node_modules\.vite"
    Write-Host "✅ Cleaned .vite cache"
}

if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist"
    Write-Host "✅ Cleaned dist folder"
}

# Reinstall dependencies
Write-Host "📦 Reinstalling dependencies..."
npm install

# Start dev server
Write-Host "🚀 Starting development server..."
npm run dev
