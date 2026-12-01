@echo off
echo ============================================================
echo Mizan POS - Offline Windows EXE Builder (Win 7/8/10/11/12)
echo Supports both 32-bit (ia32 / x86) and 64-bit (x64)
echo Touch Screen + Dual-LED Scanner + Zero Internet
echo ============================================================
call npm run build:win-all
pause
