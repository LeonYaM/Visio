; VISIO Custom Dark-Themed NSIS Installer
; Paleta oficial VISIO: Fondo #090A0D, Superficie #17191F, Texto #FFFFFF, Azul #438AFF, Turquesa #35D6C5

!macro customHeader
  ; Colores oscuros para las páginas MUI2 (redefiniendo de forma segura)
  !ifdef MUI_BGCOLOR
    !undef MUI_BGCOLOR
  !endif
  !define MUI_BGCOLOR "090A0D"

  !ifdef MUI_TEXTCOLOR
    !undef MUI_TEXTCOLOR
  !endif
  !define MUI_TEXTCOLOR "FFFFFF"

  !ifndef MUI_HEADER_TRANSPARENT_TEXT
    !define MUI_HEADER_TRANSPARENT_TEXT
  !endif

  !ifdef MUI_INSTFILESPAGE_COLORS
    !undef MUI_INSTFILESPAGE_COLORS
  !endif
  !define MUI_INSTFILESPAGE_COLORS "35D6C5 090A0D"

  !ifdef MUI_INSTFILESPAGE_PROGRESSBAR
    !undef MUI_INSTFILESPAGE_PROGRESSBAR
  !endif
  !define MUI_INSTFILESPAGE_PROGRESSBAR "colored"

  ; Textos personalizados en español
  !ifdef MUI_WELCOMEPAGE_TITLE
    !undef MUI_WELCOMEPAGE_TITLE
  !endif
  !define MUI_WELCOMEPAGE_TITLE "Bienvenido a VISIO"

  !ifndef MUI_WELCOMEPAGE_TITLE_3LINES
    !define MUI_WELCOMEPAGE_TITLE_3LINES
  !endif

  !ifdef MUI_WELCOMEPAGE_TEXT
    !undef MUI_WELCOMEPAGE_TEXT
  !endif
  !define MUI_WELCOMEPAGE_TEXT "Este asistente instalará VISIO – Dynamic Island para Windows en tu equipo.$\r$\n$\r$\nIncluye pantalla Home con reloj digital, clima y batería, reproductor multimedia, notificaciones inteligentes, portapapeles protegido, temas personalizables y 10 estilos de ojos animados.$\r$\n$\r$\nHaz clic en Siguiente para comenzar."

  !ifdef MUI_FINISHPAGE_TITLE
    !undef MUI_FINISHPAGE_TITLE
  !endif
  !define MUI_FINISHPAGE_TITLE "VISIO instalado correctamente"

  !ifndef MUI_FINISHPAGE_TITLE_3LINES
    !define MUI_FINISHPAGE_TITLE_3LINES
  !endif

  !ifdef MUI_FINISHPAGE_TEXT
    !undef MUI_FINISHPAGE_TEXT
  !endif
  !define MUI_FINISHPAGE_TEXT "VISIO ya está listo en tu escritorio.$\r$\n$\r$\nHaz clic en Terminar para cerrar el asistente y empezar a disfrutar de tu isla dinámica."
!macroend

!ifndef BUILD_UNINSTALLER
Function VisioApplyDarkTheme
  ; Fondo principal oscuro (#090A0D) y texto blanco (#FFFFFF)
  SetCtlColors $HWNDPARENT 0xFFFFFF 0x090A0D

  ; Cabecera superior (#090A0D) y textos de cabecera
  GetDlgItem $0 $HWNDPARENT 1034
  SetCtlColors $0 0xFFFFFF 0x090A0D
  GetDlgItem $0 $HWNDPARENT 1037
  SetCtlColors $0 0xFFFFFF 0x090A0D
  GetDlgItem $0 $HWNDPARENT 1038
  SetCtlColors $0 0x35D6C5 0x090A0D
  GetDlgItem $0 $HWNDPARENT 1039
  SetCtlColors $0 0x090A0D 0x090A0D
  GetDlgItem $0 $HWNDPARENT 1028
  SetCtlColors $0 0x438AFF 0x090A0D
  GetDlgItem $0 $HWNDPARENT 1256
  SetCtlColors $0 0x438AFF 0x090A0D

  ; Contenedor interior de página (#17191F)
  FindWindow $1 "#32770" "" $HWNDPARENT
  IntCmp $1 0 visio_dark_done
    SetCtlColors $1 0xFFFFFF 0x17191F
    GetDlgItem $0 $1 1006
    SetCtlColors $0 0xFFFFFF 0x17191F
    GetDlgItem $0 $1 1019
    SetCtlColors $0 0xFFFFFF 0x090A0D
    GetDlgItem $0 $1 1020
    SetCtlColors $0 0x35D6C5 0x17191F
    GetDlgItem $0 $1 1023
    SetCtlColors $0 0xD1D5DB 0x17191F
    GetDlgItem $0 $1 1024
    SetCtlColors $0 0x35D6C5 0x17191F
    GetDlgItem $0 $1 1027
    SetCtlColors $0 0x35D6C5 0x090A0D
    GetDlgItem $0 $1 1016
    SetCtlColors $0 0x35D6C5 0x090A0D
  visio_dark_done:
FunctionEnd
!endif

!macro customInstall
  !ifndef BUILD_UNINSTALLER
    Call VisioApplyDarkTheme
  !endif
!macroend
