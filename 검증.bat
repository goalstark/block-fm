@echo off
cd /d "%~dp0"
node -e "require(require('path').join(process.cwd(),'_\uc791\uc5c5','\ub3c4\uad6c','verify.js'))" %*
