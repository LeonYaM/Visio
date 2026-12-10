$ErrorActionPreference = 'SilentlyContinue'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime

# Win32 C# helper for instant, low-CPU Core Audio Volume, Memory, Battery, Foreground App & Clipboard privacy formats
$csharpHelper = @"
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

namespace VisioNative {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Auto)]
    public class MEMORYSTATUSEX {
        public uint dwLength;
        public uint dwMemoryLoad;
        public ulong ullTotalPhys;
        public ulong ullAvailPhys;
        public ulong ullTotalPageFile;
        public ulong ullAvailPageFile;
        public ulong ullTotalVirtual;
        public ulong ullAvailVirtual;
        public ulong ullAvailExtendedVirtual;
        public MEMORYSTATUSEX() {
            this.dwLength = (uint)Marshal.SizeOf(typeof(MEMORYSTATUSEX));
        }
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct SYSTEM_POWER_STATUS {
        public byte ACLineStatus;
        public byte BatteryFlag;
        public byte BatteryLifePercent;
        public byte SystemStatusFlag;
        public int BatteryLifeTime;
        public int BatteryFullLifeTime;
    }

    [ComImport]
    [Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
    internal class MMDeviceEnumerator { }

    internal enum EDataFlow { eRender, eCapture, eAll }
    internal enum ERole { eConsole, eMultimedia, eCommunications }

    [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IMMDeviceEnumerator {
        int NotImpl1();
        [PreserveSig]
        int GetDefaultAudioEndpoint(EDataFlow dataFlow, ERole role, out IMMDevice ppDevice);
    }

    [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IMMDevice {
        [PreserveSig]
        int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
    }

    [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IAudioEndpointVolume {
        int RegisterControlChangeNotify(IntPtr pNotify);
        int UnregisterControlChangeNotify(IntPtr pNotify);
        int GetChannelCount(out uint pnChannelCount);
        int SetMasterVolumeLevel(float fLevelDB, Guid pguidEventContext);
        int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext);
        int GetMasterVolumeLevel(out float pfLevelDB);
        int GetMasterVolumeLevelScalar(out float pfLevel);
        int SetChannelVolumeLevel(uint nChannel, float fLevelDB, Guid pguidEventContext);
        int SetChannelVolumeLevelScalar(uint nChannel, float fLevel, Guid pguidEventContext);
        int GetChannelVolumeLevel(uint nChannel, out float pfLevelDB);
        int GetChannelVolumeLevelScalar(uint nChannel, out float pfLevel);
        int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, Guid pguidEventContext);
        int GetMute(out bool pbMute);
    }

    public static class WinApi {
        [DllImport("kernel32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        public static extern bool GlobalMemoryStatusEx([In, Out] MEMORYSTATUSEX lpBuffer);

        [DllImport("kernel32.dll")]
        public static extern bool GetSystemPowerStatus(out SYSTEM_POWER_STATUS lpSystemPowerStatus);

        [DllImport("user32.dll")]
        private static extern IntPtr GetForegroundWindow();

        [DllImport("user32.dll")]
        private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);

        [DllImport("user32.dll")]
        private static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern bool IsIconic(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern bool IsZoomed(IntPtr hWnd);

        [StructLayout(LayoutKind.Sequential)]
        public struct RECT {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct MONITORINFO {
            public int cbSize;
            public RECT rcMonitor;
            public RECT rcWork;
            public uint dwFlags;
        }

        [DllImport("user32.dll")]
        private static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

        [DllImport("user32.dll")]
        private static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint dwFlags);

        [DllImport("user32.dll")]
        private static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFO lpmi);

        [DllImport("shell32.dll")]
        private static extern int SHQueryUserNotificationState(out int pquns);

        [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")]
        private static extern IntPtr GetWindowLongPtr64(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")]
        private static extern IntPtr SetWindowLongPtr64(IntPtr hWnd, int nIndex, IntPtr dwNewLong);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern bool SetWindowText(IntPtr hWnd, string lpString);

        [DllImport("user32.dll")]
        private static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

        [DllImport("user32.dll")]
        private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        [DllImport("user32.dll")]
        private static extern bool SetForegroundWindow(IntPtr hWnd);

        public static bool FocusWindowHandle(long hwndVal) {
            try {
                IntPtr hwnd = new IntPtr(hwndVal);
                if (hwnd == IntPtr.Zero) return false;
                if (IsIconic(hwnd)) {
                    ShowWindow(hwnd, 9); // SW_RESTORE
                } else {
                    ShowWindow(hwnd, 5); // SW_SHOW
                }
                SetForegroundWindow(hwnd);
                return true;
            } catch {
                return false;
            }
        }

        [DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        public static bool ConfigureOverlayWindow(long hwndVal) {
            try {
                IntPtr hwnd = new IntPtr(hwndVal);
                if (hwnd == IntPtr.Zero) return false;

                // 1. Remove WS_EX_APPWINDOW and add WS_EX_TOOLWINDOW so Windows never shows a blank/ghost window in Alt+Tab or Task View
                const int GWL_EXSTYLE = -20;
                const long WS_EX_TOOLWINDOW = 0x00000080L;
                const long WS_EX_APPWINDOW = 0x00040000L;
                long exStyle = GetWindowLongPtr64(hwnd, GWL_EXSTYLE).ToInt64();
                exStyle = (exStyle | WS_EX_TOOLWINDOW) & ~WS_EX_APPWINDOW;
                SetWindowLongPtr64(hwnd, GWL_EXSTYLE, new IntPtr(exStyle));

                // 2. Disable Windows 11 DWM non-client shadow/border & rounded ghost frame around the transparent overlay
                int ncrpDisabled = 1; // DWMNCRP_DISABLED
                DwmSetWindowAttribute(hwnd, 2, ref ncrpDisabled, sizeof(int));

                int doNotRound = 1; // DWMWCP_DONOTROUND
                DwmSetWindowAttribute(hwnd, 33, ref doNotRound, sizeof(int));

                int borderNone = unchecked((int)0xFFFFFFFE); // DWMWA_COLOR_NONE
                DwmSetWindowAttribute(hwnd, 34, ref borderNone, sizeof(int));

                // 3. Clear Win32 window title and apply frame change without moving/activating
                SetWindowText(hwnd, "");
                SetWindowPos(hwnd, IntPtr.Zero, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0004 | 0x0010 | 0x0020);
                return true;
            } catch {
                return false;
            }
        }

        public static bool IsFullscreenAppActive(out string procName, out string reason, out bool isMaximized) {
            procName = "";
            reason = "";
            isMaximized = false;
            try {
                // 1. Check Windows Shell notification state (Direct3D exclusive fullscreen games & presentation mode)
                // Note: Intentionally exclude QUNS_BUSY (2) because Windows Focus Assist / Do Not Disturb triggers it on normal desktop.
                int quns = 0;
                if (SHQueryUserNotificationState(out quns) == 0) {
                    if (quns == 3 || quns == 4) {
                        var fgInfo = GetForegroundAppInfo();
                        procName = fgInfo[0];
                        reason = (quns == 3) ? "d3d_game" : "presentation";
                        return true;
                    }
                }

                // 2. Check foreground window bounds against its monitor (catches borderless games, fullscreen videos, and maximized windows)
                IntPtr hwnd = GetForegroundWindow();
                if (hwnd == IntPtr.Zero || !IsWindowVisible(hwnd) || IsIconic(hwnd)) {
                    return false;
                }

                var clsSb = new StringBuilder(128);
                GetClassName(hwnd, clsSb, clsSb.Capacity);
                string cls = clsSb.ToString();
                if (cls == "Progman" || cls == "WorkerW" || cls == "Shell_TrayWnd" || cls == "Shell_SecondaryTrayWnd" || cls == "Windows.UI.Core.CoreWindow") {
                    return false;
                }

                uint pid = 0;
                GetWindowThreadProcessId(hwnd, out pid);
                if (pid > 0) {
                    try {
                        using (var p = Process.GetProcessById((int)pid)) {
                            procName = p.ProcessName ?? "";
                            string low = procName.ToLowerInvariant();
                            if (low == "visio" || low == "electron" || low == "explorer" || low == "searchhost" || low == "startmenuexperiencehost" || low == "shellexperiencehost") {
                                return false;
                            }
                        }
                    } catch { }
                }

                RECT winRect;
                if (!GetWindowRect(hwnd, out winRect)) return false;

                IntPtr hMon = MonitorFromWindow(hwnd, 2); // MONITOR_DEFAULTTONEAREST
                if (hMon == IntPtr.Zero) return false;

                MONITORINFO mi = new MONITORINFO();
                mi.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
                if (!GetMonitorInfo(hMon, ref mi)) return false;

                bool coversMonitor =
                    winRect.Left <= mi.rcMonitor.Left + 2 &&
                    winRect.Top <= mi.rcMonitor.Top + 2 &&
                    winRect.Right >= mi.rcMonitor.Right - 2 &&
                    winRect.Bottom >= mi.rcMonitor.Bottom - 2;

                if (coversMonitor) {
                    reason = "borderless_or_video";
                    return true;
                }

                // Check if the foreground window is maximized (or snapped full-width at the top of the work area)
                bool zoomed = IsZoomed(hwnd);
                bool fillsWorkArea =
                    winRect.Top <= mi.rcWork.Top + 6 &&
                    (winRect.Right - winRect.Left) >= (mi.rcWork.Right - mi.rcWork.Left) - 24 &&
                    (winRect.Bottom - winRect.Top) >= (mi.rcWork.Bottom - mi.rcWork.Top) - 24;

                if (zoomed || fillsWorkArea) {
                    isMaximized = true;
                    reason = "maximized_window";
                }
                return false;
            } catch {
                return false;
            }
        }

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern uint RegisterClipboardFormat(string lpszFormat);

        [DllImport("user32.dll")]
        private static extern bool IsClipboardFormatAvailable(uint format);

        private static uint _fmtExcludeMonitor = 0;
        private static uint _fmtCanIncludeHistory = 0;

        public static bool IsClipboardPrivacyExcluded() {
            try {
                if (_fmtExcludeMonitor == 0) _fmtExcludeMonitor = RegisterClipboardFormat("ExcludeClipboardContentFromMonitorProcessing");
                if (_fmtCanIncludeHistory == 0) _fmtCanIncludeHistory = RegisterClipboardFormat("CanIncludeInClipboardHistory");
                if (_fmtExcludeMonitor != 0 && IsClipboardFormatAvailable(_fmtExcludeMonitor)) {
                    return true;
                }
                return false;
            } catch {
                return false;
            }
        }

        public static string[] GetForegroundAppInfo() {
            try {
                IntPtr hwnd = GetForegroundWindow();
                if (hwnd == IntPtr.Zero) return new string[] { "", "" };
                uint pid = 0;
                GetWindowThreadProcessId(hwnd, out pid);
                string procName = "";
                try {
                    if (pid > 0) {
                        using (var proc = Process.GetProcessById((int)pid)) {
                            procName = proc.ProcessName ?? "";
                        }
                    }
                } catch { }
                var sb = new StringBuilder(256);
                GetWindowText(hwnd, sb, sb.Capacity);
                return new string[] { procName, sb.ToString() };
            } catch {
                return new string[] { "", "" };
            }
        }

        private static IAudioEndpointVolume GetVolumeInterface() {
            try {
                var enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumerator());
                IMMDevice device;
                int hr = enumerator.GetDefaultAudioEndpoint(EDataFlow.eRender, ERole.eMultimedia, out device);
                if (hr != 0 || device == null) return null;
                Guid iid = typeof(IAudioEndpointVolume).GUID;
                object o;
                hr = device.Activate(ref iid, 23, IntPtr.Zero, out o);
                if (hr != 0 || o == null) return null;
                return (IAudioEndpointVolume)o;
            } catch {
                return null;
            }
        }

        public static int GetMasterVolumePercent() {
            try {
                var vol = GetVolumeInterface();
                if (vol == null) return -1;
                float level = 0;
                vol.GetMasterVolumeLevelScalar(out level);
                return (int)Math.Round(level * 100.0);
            } catch {
                return -1;
            }
        }

        public static bool GetMasterMute() {
            try {
                var vol = GetVolumeInterface();
                if (vol == null) return false;
                bool muted = false;
                vol.GetMute(out muted);
                return muted;
            } catch {
                return false;
            }
        }

        public static bool SetMasterVolumePercent(int percent) {
            try {
                var vol = GetVolumeInterface();
                if (vol == null) return false;
                float scalar = Math.Max(0f, Math.Min(1f, percent / 100.0f));
                vol.SetMasterVolumeLevelScalar(scalar, Guid.Empty);
                return true;
            } catch {
                return false;
            }
        }

        public static bool ToggleMasterMute() {
            try {
                var vol = GetVolumeInterface();
                if (vol == null) return false;
                bool muted = false;
                vol.GetMute(out muted);
                vol.SetMute(!muted, Guid.Empty);
                return !muted;
            } catch {
                return false;
            }
        }
    }
}
"@

Add-Type -TypeDefinition $csharpHelper -Language CSharp

# WinRT async await helper for PowerShell 5.1
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await-WinRT($WinRtTask, $ResultType) {
    if ($null -eq $WinRtTask) { return $null }
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(3000) | Out-Null
    if ($netTask.IsCompleted -and -not $netTask.IsFaulted) {
        return $netTask.Result
    }
    return $null
}

# Load WinRT Types
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime]
$null = [Windows.UI.Notifications.Management.UserNotificationListener, Windows.UI.Notifications.Management, ContentType=WindowsRuntime]
$null = [Windows.UI.Notifications.NotificationKinds, Windows.UI.Notifications, ContentType=WindowsRuntime]
$null = [Windows.Devices.Radios.Radio, Windows.Devices.Radios, ContentType=WindowsRuntime]
$null = [Windows.Devices.Radios.RadioKind, Windows.Devices.Radios, ContentType=WindowsRuntime]
$null = [Windows.Devices.Radios.RadioState, Windows.Devices.Radios, ContentType=WindowsRuntime]

# Persistent state for efficient polling
$script:MediaManager = $null
$script:LastThumbKey = ""
$script:LastThumbDataUrl = $null
$script:CpuCounter = $null
try {
    $script:CpuCounter = New-Object System.Diagnostics.PerformanceCounter("Processor", "% Processor Time", "_Total")
    $null = $script:CpuCounter.NextValue()
} catch {
    $script:CpuCounter = $null
}

$script:LastNetBytesRecv = 0L
$script:LastNetBytesSent = 0L
$script:LastNetTime = [DateTime]::UtcNow
$script:CachedWifi = @{ connected = $false; ssid = ""; signal = 0; type = "Desconectado" }
$script:LastWifiCheck = [DateTime]::MinValue
$script:CachedBluetooth = @{ available = $false; enabled = $false }
$script:LastBtCheck = [DateTime]::MinValue
$script:SeenNotifIds = New-Object 'System.Collections.Generic.HashSet[uint32]'
$script:NotifInitialized = $false
$script:NotifAccessStatus = "Unspecified"

function Get-FriendlyAppName([string]$appId) {
    if ([string]::IsNullOrWhiteSpace($appId)) { return "Multimedia" }
    $low = $appId.ToLowerInvariant()
    if ($low -match "spotify") { return "Spotify" }
    if ($low -match "chrome") { return "Google Chrome" }
    if ($low -match "msedge|edge") { return "Microsoft Edge" }
    if ($low -match "firefox") { return "Mozilla Firefox" }
    if ($low -match "brave") { return "Brave" }
    if ($low -match "opera") { return "Opera" }
    if ($low -match "vlc") { return "VLC Media Player" }
    if ($low -match "applemusic|itunes") { return "Apple Music" }
    if ($low -match "tidal") { return "TIDAL" }
    if ($low -match "zunemusic|mediaplayer") { return "Reproductor de Windows" }
    if ($low -match "youtube") { return "YouTube Music" }
    $clean = $appId -replace '\.exe$', ''
    if ($clean.Contains('!')) { $clean = $clean.Split('!')[0] }
    if ($clean.Contains('.')) {
        $parts = $clean.Split('.')
        $clean = $parts[$parts.Length - 1]
    }
    return $clean
}

function Ensure-MediaManager {
    if ($null -eq $script:MediaManager) {
        try {
            $op = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()
            $script:MediaManager = Await-WinRT $op ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
        } catch {
            $script:MediaManager = $null
        }
    }
    return $script:MediaManager
}

function Get-MediaStatus {
    $vol = [VisioNative.WinApi]::GetMasterVolumePercent()
    $muted = [VisioNative.WinApi]::GetMasterMute()
    $result = [ordered]@{
        hasSession = $false
        title = ""
        artist = ""
        album = ""
        appId = ""
        appName = ""
        isPlaying = $false
        playbackStatus = "Closed"
        positionSec = 0
        durationSec = 0
        canSeek = $false
        thumbnail = $null
        volume = if ($vol -ge 0) { $vol } else { 50 }
        isMuted = $muted
    }

    $mgr = Ensure-MediaManager
    if ($null -eq $mgr) { return $result }

    try {
        $session = $mgr.GetCurrentSession()
        if ($null -eq $session) {
            $sessions = $mgr.GetSessions()
            if ($null -ne $sessions -and $sessions.Count -gt 0) {
                $session = $sessions[0]
            }
        }
        if ($null -eq $session) { return $result }

        $pbInfo = $session.GetPlaybackInfo()
        $statusStr = if ($null -ne $pbInfo) { $pbInfo.PlaybackStatus.ToString() } else { "Stopped" }
        $isPlaying = ($statusStr -eq "Playing")

        $propsOp = $session.TryGetMediaPropertiesAsync()
        $props = Await-WinRT $propsOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
        if ($null -eq $props) { return $result }

        $title = if ($props.Title) { $props.Title } else { "" }
        $artist = if ($props.Artist) { $props.Artist } else { "" }
        $album = if ($props.AlbumTitle) { $props.AlbumTitle } else { "" }
        $appId = if ($session.SourceAppUserModelId) { $session.SourceAppUserModelId } else { "" }

        if ([string]::IsNullOrWhiteSpace($title) -and [string]::IsNullOrWhiteSpace($artist)) {
            return $result
        }

        $timeline = $session.GetTimelineProperties()
        $posSec = 0
        $durSec = 0
        if ($null -ne $timeline) {
            $posSec = [Math]::Max(0, [Math]::Round($timeline.Position.TotalSeconds))
            $durSec = [Math]::Max(0, [Math]::Round($timeline.EndTime.TotalSeconds))
        }

        $thumbKey = "$title|$artist|$appId"
        if ($thumbKey -ne $script:LastThumbKey) {
            $script:LastThumbKey = $thumbKey
            $script:LastThumbDataUrl = $null
            if ($null -ne $props.Thumbnail) {
                try {
                    $streamOp = $props.Thumbnail.OpenReadAsync()
                    $stream = Await-WinRT $streamOp ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
                    if ($null -ne $stream -and $stream.Size -gt 0 -and $stream.Size -lt 2500000) {
                        $size = [uint32]$stream.Size
                        $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
                        $loadOp = $reader.LoadAsync($size)
                        $loaded = Await-WinRT $loadOp ([uint32])
                        if ($loaded -gt 0) {
                            $bytes = New-Object byte[] $loaded
                            $reader.ReadBytes($bytes)
                            $mime = if ($stream.ContentType) { $stream.ContentType } else { "image/png" }
                            $b64 = [Convert]::ToBase64String($bytes)
                            $script:LastThumbDataUrl = "data:$mime;base64,$b64"
                        }
                        $reader.Dispose()
                        $stream.Dispose()
                    }
                } catch {
                    $script:LastThumbDataUrl = $null
                }
            }
        }

        $result.hasSession = $true
        $result.title = $title
        $result.artist = $artist
        $result.album = $album
        $result.appId = $appId
        $result.appName = Get-FriendlyAppName $appId
        $result.isPlaying = $isPlaying
        $result.playbackStatus = $statusStr
        $result.positionSec = $posSec
        $result.durationSec = $durSec
        $result.canSeek = ($durSec -gt 0)
        $result.thumbnail = $script:LastThumbDataUrl
    } catch { }

    return $result
}

function Invoke-MediaAction($action, $value) {
    if ($action -eq "set_volume") {
        $ok = [VisioNative.WinApi]::SetMasterVolumePercent([int]$value)
        return @{ ok = $ok }
    }
    if ($action -eq "toggle_mute") {
        $muted = [VisioNative.WinApi]::ToggleMasterMute()
        return @{ ok = $true; isMuted = $muted }
    }

    $mgr = Ensure-MediaManager
    if ($null -eq $mgr) { return @{ ok = $false } }
    try {
        $session = $mgr.GetCurrentSession()
        if ($null -eq $session) { return @{ ok = $false } }
        switch ($action) {
            "play_pause" {
                $op = $session.TryTogglePlayPauseAsync()
                $res = Await-WinRT $op ([bool])
                return @{ ok = [bool]$res }
            }
            "next" {
                $op = $session.TrySkipNextAsync()
                $res = Await-WinRT $op ([bool])
                return @{ ok = [bool]$res }
            }
            "previous" {
                $op = $session.TrySkipPreviousAsync()
                $res = Await-WinRT $op ([bool])
                return @{ ok = [bool]$res }
            }
            "seek" {
                $ticks = [long]([double]$value * 10000000)
                $op = $session.TryChangePlaybackPositionAsync($ticks)
                $res = Await-WinRT $op ([bool])
                return @{ ok = [bool]$res }
            }
        }
    } catch { }
    return @{ ok = $false }
}

function Update-WifiStatus {
    $now = [DateTime]::UtcNow
    if (($now - $script:LastWifiCheck).TotalSeconds -lt 15) {
        return $script:CachedWifi
    }
    $script:LastWifiCheck = $now
    $connected = $false
    $netType = "Desconectado"
    $ssid = ""
    $signal = 0

    try {
        $nics = [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() | Where-Object {
            $_.OperationalStatus -eq 'Up' -and
            $_.NetworkInterfaceType -ne 'Loopback' -and
            $_.NetworkInterfaceType -ne 'Tunnel' -and
            $_.Description -notmatch 'Virtual|Hyper-V|WSL|Bluetooth|Loopback'
        }
        $wifiNic = $nics | Where-Object { $_.NetworkInterfaceType -eq 'Wireless80211' } | Select-Object -First 1
        $ethNic = $nics | Where-Object { $_.NetworkInterfaceType -eq 'Ethernet' } | Select-Object -First 1

        if ($null -ne $wifiNic) {
            $connected = $true
            $netType = "Wi-Fi"
            $wlanOut = netsh wlan show interfaces 2>$null
            foreach ($line in $wlanOut) {
                if ($line -match '^\s*SSID\s*:\s*(.+)$' -and $line -notmatch 'BSSID') {
                    $ssid = $Matches[1].Trim()
                }
                if ($line -match '^\s*(?:Signal|Señal|Se.+al)\s*:\s*(\d+)%') {
                    $signal = [int]$Matches[1]
                }
            }
            if ([string]::IsNullOrWhiteSpace($ssid)) { $ssid = "Wi-Fi" }
        } elseif ($null -ne $ethNic) {
            $connected = $true
            $netType = "Ethernet"
            $ssid = "Cableado"
            $signal = 100
        }
    } catch { }

    $script:CachedWifi = @{
        connected = $connected
        ssid = $ssid
        signal = $signal
        type = $netType
    }
    return $script:CachedWifi
}

function Get-BluetoothStatus([bool]$force = $false) {
    $now = [DateTime]::UtcNow
    if (-not $force -and ($now - $script:LastBtCheck).TotalSeconds -lt 10) {
        return $script:CachedBluetooth
    }
    $script:LastBtCheck = $now
    $avail = $false
    $enabled = $false
    try {
        $radiosOp = [Windows.Devices.Radios.Radio]::GetRadiosAsync()
        $radios = Await-WinRT $radiosOp ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]])
        if ($null -ne $radios) {
            foreach ($r in $radios) {
                if ($r.Kind -eq [Windows.Devices.Radios.RadioKind]::Bluetooth) {
                    $avail = $true
                    $enabled = ($r.State -eq [Windows.Devices.Radios.RadioState]::On)
                    break
                }
            }
        }
    } catch { }
    $script:CachedBluetooth = @{ available = $avail; enabled = $enabled }
    return $script:CachedBluetooth
}

function Toggle-RadioKind([string]$kindName) {
    try {
        $reqOp = [Windows.Devices.Radios.Radio]::RequestAccessAsync()
        $null = Await-WinRT $reqOp ([Windows.Devices.Radios.RadioAccessStatus])
        $radiosOp = [Windows.Devices.Radios.Radio]::GetRadiosAsync()
        $radios = Await-WinRT $radiosOp ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]])
        if ($null -eq $radios) { return @{ ok = $false } }
        $targetKind = if ($kindName -eq "wifi") { [Windows.Devices.Radios.RadioKind]::WiFi } else { [Windows.Devices.Radios.RadioKind]::Bluetooth }
        foreach ($r in $radios) {
            if ($r.Kind -eq $targetKind) {
                $nextState = if ($r.State -eq [Windows.Devices.Radios.RadioState]::On) {
                    [Windows.Devices.Radios.RadioState]::Off
                } else {
                    [Windows.Devices.Radios.RadioState]::On
                }
                $setOp = $r.SetStateAsync($nextState)
                $res = Await-WinRT $setOp ([Windows.Devices.Radios.RadioAccessStatus])
                $script:LastWifiCheck = [DateTime]::MinValue
                $script:LastBtCheck = [DateTime]::MinValue
                return @{ ok = ($res -eq [Windows.Devices.Radios.RadioAccessStatus]::Allowed); enabled = ($nextState -eq [Windows.Devices.Radios.RadioState]::On) }
            }
        }
    } catch { }
    return @{ ok = $false }
}

function Get-SystemInfo {
    # CPU
    $cpuPct = 0
    try {
        if ($null -ne $script:CpuCounter) {
            $cpuPct = [Math]::Round($script:CpuCounter.NextValue(), 1)
        }
    } catch { }

    # RAM
    $mem = New-Object VisioNative.MEMORYSTATUSEX
    [VisioNative.WinApi]::GlobalMemoryStatusEx($mem) | Out-Null
    $ramTotalGb = [Math]::Round($mem.ullTotalPhys / 1GB, 1)
    $ramUsedGb = [Math]::Round(($mem.ullTotalPhys - $mem.ullAvailPhys) / 1GB, 1)
    $ramPct = [int]$mem.dwMemoryLoad

    # Battery
    $pwr = New-Object VisioNative.SYSTEM_POWER_STATUS
    [VisioNative.WinApi]::GetSystemPowerStatus([ref]$pwr) | Out-Null
    $hasBattery = ($pwr.BatteryFlag -ne 128 -and $pwr.BatteryLifePercent -le 100)
    $batPct = if ($hasBattery) { [int]$pwr.BatteryLifePercent } else { 100 }
    $isCharging = ($pwr.ACLineStatus -eq 1)

    # Disk (System drive C:)
    $diskFreeGb = 0
    $diskTotalGb = 0
    $diskUsedPct = 0
    $diskLetter = "C:"
    try {
        $sysDrive = [System.IO.DriveInfo]::GetDrives() | Where-Object { $_.IsReady -and $_.Name.StartsWith("C") } | Select-Object -First 1
        if ($null -eq $sysDrive) {
            $sysDrive = [System.IO.DriveInfo]::GetDrives() | Where-Object { $_.IsReady -and $_.DriveType -eq 'Fixed' } | Select-Object -First 1
        }
        if ($null -ne $sysDrive) {
            $diskLetter = $sysDrive.Name.TrimEnd('\')
            $diskTotalGb = [Math]::Round($sysDrive.TotalSize / 1GB, 1)
            $diskFreeGb = [Math]::Round($sysDrive.AvailableFreeSpace / 1GB, 1)
            if ($sysDrive.TotalSize -gt 0) {
                $diskUsedPct = [Math]::Round((($sysDrive.TotalSize - $sysDrive.AvailableFreeSpace) / $sysDrive.TotalSize) * 100, 1)
            }
        }
    } catch { }

    # Network speed
    $now = [DateTime]::UtcNow
    $totalRecv = 0L
    $totalSent = 0L
    try {
        $nics = [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() | Where-Object {
            $_.OperationalStatus -eq 'Up' -and $_.NetworkInterfaceType -ne 'Loopback'
        }
        foreach ($nic in $nics) {
            $stats = $nic.GetIPv4Statistics()
            $totalRecv += $stats.BytesReceived
            $totalSent += $stats.BytesSent
        }
    } catch { }

    $dt = ($now - $script:LastNetTime).TotalSeconds
    $downKbps = 0
    $upKbps = 0
    if ($dt -gt 0.2 -and $script:LastNetBytesRecv -gt 0) {
        $downKbps = [Math]::Max(0, [Math]::Round((($totalRecv - $script:LastNetBytesRecv) / 1024.0) / $dt, 1))
        $upKbps = [Math]::Max(0, [Math]::Round((($totalSent - $script:LastNetBytesSent) / 1024.0) / $dt, 1))
    }
    $script:LastNetBytesRecv = $totalRecv
    $script:LastNetBytesSent = $totalSent
    $script:LastNetTime = $now

    $wifi = Update-WifiStatus

    # CPU Temperature (ACPI WMI sensor if exposed by hardware/BIOS)
    $cpuTempC = $null
    try {
        $tz = Get-CimInstance -Namespace "root/WMI" -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction Stop | Select-Object -First 1
        if ($null -ne $tz -and $tz.CurrentTemperature -gt 0) {
            $tempVal = [Math]::Round(($tz.CurrentTemperature / 10.0) - 273.15, 1)
            if ($tempVal -gt 10 -and $tempVal -lt 125) {
                $cpuTempC = $tempVal
            }
        }
    } catch {
        $cpuTempC = $null
    }

    # GPU utilization (if available via Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine)
    $gpuPct = $null
    try {
        $gpuSamples = Get-CimInstance -ClassName Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction Stop | Where-Object { $_.Name -like "*engtype_3D*" }
        if ($null -ne $gpuSamples) {
            $sum = ($gpuSamples | Measure-Object -Property UtilizationPercentage -Sum).Sum
            if ($null -ne $sum) {
                $gpuPct = [Math]::Min(100, [Math]::Round([double]$sum, 1))
            }
        }
    } catch {
        $gpuPct = $null
    }

    return [ordered]@{
        cpuPercent = $cpuPct
        ramUsedGb = $ramUsedGb
        ramTotalGb = $ramTotalGb
        ramPercent = $ramPct
        cpuTempC = $cpuTempC
        gpuPercent = $gpuPct
        battery = [ordered]@{
            hasBattery = $hasBattery
            percent = $batPct
            isCharging = $isCharging
        }
        disk = [ordered]@{
            letter = $diskLetter
            freeGb = $diskFreeGb
            totalGb = $diskTotalGb
            usedPercent = $diskUsedPct
        }
        network = [ordered]@{
            connected = $wifi.connected
            type = $wifi.type
            ssid = $wifi.ssid
            signal = $wifi.signal
            downloadKbps = $downKbps
            uploadKbps = $upKbps
        }
        bluetooth = (Get-BluetoothStatus)
    }
}

function Poll-WindowsNotifications {
    $items = @()
    try {
        $listener = [Windows.UI.Notifications.Management.UserNotificationListener]::Current
        $status = $listener.GetAccessStatus().ToString()
        $script:NotifAccessStatus = $status

        if ($status -eq "Unspecified" -and -not $script:NotifInitialized) {
            $script:NotifInitialized = $true
            $reqOp = $listener.RequestAccessAsync()
            $reqRes = Await-WinRT $reqOp ([Windows.UI.Notifications.Management.UserNotificationListenerAccessStatus])
            if ($null -ne $reqRes) {
                $status = $reqRes.ToString()
                $script:NotifAccessStatus = $status
            }
        }

        if ($status -eq "Allowed") {
            $notifOp = $listener.GetNotificationsAsync([Windows.UI.Notifications.NotificationKinds]::Toast)
            $notifs = Await-WinRT $notifOp ([System.Collections.Generic.IReadOnlyList[Windows.UI.Notifications.UserNotification]])
            if ($null -ne $notifs) {
                foreach ($n in $notifs) {
                    $nid = [uint32]$n.Id
                    if (-not $script:SeenNotifIds.Contains($nid)) {
                        $null = $script:SeenNotifIds.Add($nid)
                        $appName = if ($n.AppInfo -and $n.AppInfo.DisplayInfo) { $n.AppInfo.DisplayInfo.DisplayName } else { "Windows" }
                        $aumid = if ($n.AppInfo -and $n.AppInfo.AppUserModelId) { $n.AppInfo.AppUserModelId } else { "" }
                        $title = ""
                        $body = ""
                        try {
                            $binding = $n.Notification.Visual.GetBinding([Windows.UI.Notifications.KnownNotificationBindings]::ToastGeneric)
                            if ($null -ne $binding) {
                                $texts = $binding.GetTextElements()
                                if ($texts.Count -ge 1) { $title = $texts[0].Text }
                                if ($texts.Count -ge 2) {
                                    $bodyParts = @()
                                    for ($i = 1; $i -lt $texts.Count; $i++) {
                                        if (-not [string]::IsNullOrWhiteSpace($texts[$i].Text)) {
                                            $bodyParts += $texts[$i].Text
                                        }
                                    }
                                    $body = $bodyParts -join " "
                                }
                            }
                        } catch { }
                        if (-not [string]::IsNullOrWhiteSpace($title) -or -not [string]::IsNullOrWhiteSpace($body)) {
                            $items += [ordered]@{
                                winId = $nid
                                appName = $appName
                                appUserModelId = $aumid
                                title = if ($title) { $title } else { $appName }
                                body = $body
                                timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                            }
                        }
                    }
                }
            }
        }
    } catch {
        $script:NotifAccessStatus = "Restricted"
    }

    return [ordered]@{
        accessStatus = $script:NotifAccessStatus
        notifications = $items
    }
}

function Focus-OrLaunchApp([string]$appName, [string]$aumid) {
    try {
        # 1. Try to bring an already running window of the app to the foreground
        if (-not [string]::IsNullOrWhiteSpace($appName)) {
            $needle = $appName.ToLowerInvariant()
            $procs = Get-Process | Where-Object { $_.MainWindowHandle -ne 0 }
            foreach ($p in $procs) {
                $pn = ($p.ProcessName + "").ToLowerInvariant()
                $wt = ($p.MainWindowTitle + "").ToLowerInvariant()
                if ($pn -like "*$needle*" -or $wt -like "*$needle*" -or $needle -like "*$pn*") {
                    if ([VisioNative.WinApi]::FocusWindowHandle([long]$p.MainWindowHandle)) {
                        return @{ ok = $true; method = "focus" }
                    }
                }
            }
        }

        # 2. Launch via Windows Shell AppsFolder using AppUserModelId (works for UWP/MSIX & registered desktop apps)
        if (-not [string]::IsNullOrWhiteSpace($aumid)) {
            Start-Process "explorer.exe" -ArgumentList "shell:AppsFolder\$aumid"
            return @{ ok = $true; method = "aumid" }
        }

        # 3. Fallback: resolve Start Menu AppId by friendly name
        if (-not [string]::IsNullOrWhiteSpace($appName)) {
            $startApp = Get-StartApps | Where-Object { $_.Name -like "*$appName*" } | Select-Object -First 1
            if ($null -ne $startApp -and $startApp.AppID) {
                Start-Process "explorer.exe" -ArgumentList "shell:AppsFolder\$($startApp.AppID)"
                return @{ ok = $true; method = "startapp" }
            }
        }
    } catch { }
    return @{ ok = $false }
}

# Signal ready
Write-Output (@{ type = "ready"; ok = $true } | ConvertTo-Json -Compress)

# Main command loop
while ($null -ne ($line = [Console]::In.ReadLine())) {
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    try {
        $req = $line | ConvertFrom-Json
        $id = $req.id
        $cmd = $req.cmd
        $payload = $null

        switch ($cmd) {
            "media_status" { $payload = Get-MediaStatus }
            "media_action" { $payload = Invoke-MediaAction $req.action $req.value }
            "system_info"  { $payload = Get-SystemInfo }
            "notifications_poll" { $payload = Poll-WindowsNotifications }
            "foreground_app" {
                $info = [VisioNative.WinApi]::GetForegroundAppInfo()
                $excluded = [VisioNative.WinApi]::IsClipboardPrivacyExcluded()
                $payload = [ordered]@{
                    processName = $info[0]
                    windowTitle = $info[1]
                    clipboardPrivacyExcluded = $excluded
                }
            }
            "fullscreen_state" {
                $fsProc = ""
                $fsReason = ""
                $isMax = $false
                $isFs = [VisioNative.WinApi]::IsFullscreenAppActive([ref]$fsProc, [ref]$fsReason, [ref]$isMax)
                $payload = [ordered]@{
                    isFullscreen = $isFs
                    isMaximized = $isMax
                    processName = $fsProc
                    reason = $fsReason
                }
            }
            "configure_overlay" {
                $ok = [VisioNative.WinApi]::ConfigureOverlayWindow([long]$req.hwnd)
                $payload = @{ ok = $ok }
            }
            "toggle_wifi" {
                $payload = Toggle-RadioKind "wifi"
            }
            "toggle_bluetooth" {
                $payload = Toggle-RadioKind "bluetooth"
            }
            "focus_app" {
                $payload = Focus-OrLaunchApp $req.appName $req.appUserModelId
            }
            "ping" { $payload = @{ pong = $true } }
            default { $payload = @{ error = "unknown_cmd" } }
        }

        $resp = [ordered]@{ id = $id; ok = $true; data = $payload }
        Write-Output ($resp | ConvertTo-Json -Compress -Depth 6)
    } catch {
        $errResp = [ordered]@{ id = $null; ok = $false; error = $_.Exception.Message }
        Write-Output ($errResp | ConvertTo-Json -Compress)
    }
}
