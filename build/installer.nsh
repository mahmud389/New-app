; ═══════════════════════════════════════════════════════════════════════════════
; Aircimpco Organizations IDE — NSIS Installer Customizations
; ═══════════════════════════════════════════════════════════════════════════════
;
; This file is included by electron-builder's NSIS installer.
; It customizes the installer UI with Aircimpco branding.

!define MUI_PRODUCT "Aircimpco IDE"
!define MUI_BRANDINGTEXT "Aircimpco Organizations"

; ── Welcome / Finish Pages ────────────────────────────────────────────────────

!macro customWelcomePage
  ; Brand the welcome page
  ${if} ${isUpdated}
    StrCpy $R0 "Updating Aircimpco IDE"
  ${else}
    StrCpy $R0 "Welcome to Aircimpco IDE Setup"
  ${endif}
!macroend

!macro customFinishPage
  ; Brand the finish page
  StrCpy $R0 "Aircimpco IDE has been installed successfully."
  StrCpy $R1 "Launch Aircimpco IDE"
!macroend

; ── Header ────────────────────────────────────────────────────────────────────

!macro customHeader
  ; Use Aircimpco-branded header image if available
  !ifdef HEADER_ICO
    !define MUI_HEADERIMAGE
    !define MUI_HEADERIMAGE_BITMAP "${HEADER_ICO}"
  !endif
!macroend

; ── Uninstaller ───────────────────────────────────────────────────────────────

!macro customUnInit
  MessageBox MB_YESNO|MB_ICONQUESTION \
    "Are you sure you want to remove Aircimpco IDE and all its components?" \
    IDYES proceed
  Quit
  proceed:
!macroend

!macro customUnInstall
  ; Clean up Aircimpco-specific directories
  RMDir /r "$APPDATA\Aircimpco IDE"
  RMDir /r "$LOCALAPPDATA\Aircimpco IDE"
  DeleteRegKey HKCU "Software\Aircimpco Organizations"
!macroend

; ── Install Success Message ───────────────────────────────────────────────────

!macro customInstall
  ; Post-install branding
  CreateShortCut "$DESKTOP\Aircimpco IDE.lnk" "$INSTDIR\Aircimpco IDE.exe"
!macroend
