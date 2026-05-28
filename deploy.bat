@echo off
echo ================================
echo   SPINZ - Deploy to GitHub Pages
echo ================================

:: Install all dependencies
echo [1/4] Installing dependencies...
call npm install
if %errorlevel% neq 0 ( echo ERROR: npm install failed & pause & exit /b 1 )

:: Build
echo [2/4] Building...
set NEXT_PUBLIC_BASE_PATH=/Spinz
call npm run build
if %errorlevel% neq 0 ( echo ERROR: Build failed & pause & exit /b 1 )

:: Git add + commit + push
echo [3/4] Committing...
git add .
git commit -m "deploy: update build"
if %errorlevel% neq 0 ( echo Nothing new to commit, pushing existing... )

echo [4/4] Pushing to GitHub...
git push https://github.com/Landing749/Spinz.git master:main
if %errorlevel% neq 0 ( echo ERROR: Push failed & pause & exit /b 1 )

echo.
echo ================================
echo   Done! GitHub Actions will now
echo   build and deploy to Pages.
echo   https://landing749.github.io/Spinz
echo ================================
pause
