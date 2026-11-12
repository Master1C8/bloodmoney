// Layout and native controls adapted from the VN Revival Murder of Sonic installer.
#define WIN32_LEAN_AND_MEAN

#include <windows.h>
#include <commctrl.h>
#include <shellapi.h>
#include <shlobj.h>
#include <wchar.h>
#include <tlhelp32.h>

#define APP_TITLE L"BLOODMONEY! — VN Revival"
#define IDI_APP 101
#define IDB_SIDEBAR 102
#define ID_LANGUAGE 1001
#define ID_INSTALL 1002
#define ID_PROGRESS 1003
#define ID_CHOOSE_GAME 1004
#define WM_INSTALL_COMPLETE (WM_APP + 1)

enum InstallState { STATE_READY, STATE_WORKING, STATE_SUCCESS, STATE_ERROR };

typedef struct {
    HWND window;
    wchar_t runtimeCode[16];
    wchar_t gamePath[MAX_PATH];
} InstallRequest;

typedef struct {
    BOOL success;
    wchar_t gamePath[MAX_PATH];
    wchar_t message[1024];
} InstallResult;

static const COLORREF COLOR_SIDEBAR = RGB(52, 21, 34);
static const COLORREF COLOR_GOLD = RGB(247, 154, 176);
static const COLORREF COLOR_GOLD_DARK = RGB(222, 115, 147);
static const COLORREF COLOR_CREAM = RGB(251, 235, 242);
static const COLORREF COLOR_CARD = RGB(255, 248, 252);
static const COLORREF COLOR_TEXT = RGB(49, 42, 36);
static const COLORREF COLOR_MUTED = RGB(116, 105, 94);
static const COLORREF COLOR_SUCCESS = RGB(57, 120, 72);
static const COLORREF COLOR_ERROR = RGB(166, 54, 48);

static HFONT headingFont;
static HFONT bodyFont;
static HFONT smallFont;
static HFONT brandFont;
static HBITMAP sidebarArt;
static HWND languageCombo;
static HWND installButton;
static HWND chooseGameButton;
static HWND progressBar;
static enum InstallState installState = STATE_READY;
static wchar_t statusMessage[1024] = L"Choose the folder containing BLOODMONEY!.exe.";
static wchar_t selectedGamePath[MAX_PATH] = L"";

#include "languages.h"

static void setFont(HWND control, HFONT font) {
    SendMessageW(control, WM_SETFONT, (WPARAM)font, TRUE);
}

static void drawTextLine(HDC dc, HFONT font, COLORREF color, const wchar_t *text, RECT bounds, UINT format) {
    HFONT previous = (HFONT)SelectObject(dc, font);
    SetTextColor(dc, color);
    SetBkMode(dc, TRANSPARENT);
    DrawTextW(dc, text, -1, &bounds, format);
    SelectObject(dc, previous);
}

static const wchar_t *buttonLabel(void) {
    if (installState == STATE_WORKING) return L"Installing…";
    if (installState == STATE_SUCCESS) return L"Launch game";
    if (installState == STATE_ERROR) return L"Retry";
    int selected = (int)SendMessageW(languageCombo, CB_GETCURSEL, 0, 0);
    if (selected >= 0 && wcscmp(runtimeCodes[selected], L"en") == 0) return L"Restore English";
    return L"Install localization";
}

static void paintInterface(HWND window) {
    PAINTSTRUCT paint;
    HDC dc = BeginPaint(window, &paint);
    RECT client;
    GetClientRect(window, &client);
    HBRUSH cream = CreateSolidBrush(COLOR_CREAM);
    FillRect(dc, &client, cream);
    DeleteObject(cream);

    RECT sidebar = {0, 0, 244, client.bottom};
    HBRUSH sidebarBrush = CreateSolidBrush(COLOR_SIDEBAR);
    FillRect(dc, &sidebar, sidebarBrush);
    DeleteObject(sidebarBrush);
    RECT goldRule = {244, 0, 250, client.bottom};
    HBRUSH goldBrush = CreateSolidBrush(COLOR_GOLD);
    FillRect(dc, &goldRule, goldBrush);
    DeleteObject(goldBrush);

    RECT iconCard = {42, 42, 202, 202};
    HBRUSH iconBrush = CreateSolidBrush(RGB(255, 229, 241));
    HPEN iconPen = CreatePen(PS_SOLID, 2, COLOR_GOLD);
    HGDIOBJ oldBrush = SelectObject(dc, iconBrush);
    HGDIOBJ oldPen = SelectObject(dc, iconPen);
    RoundRect(dc, iconCard.left, iconCard.top, iconCard.right, iconCard.bottom, 26, 26);
    SelectObject(dc, oldBrush);
    SelectObject(dc, oldPen);
    DeleteObject(iconBrush);
    DeleteObject(iconPen);
    if (sidebarArt) {
        HDC artDC = CreateCompatibleDC(dc);
        if (artDC) {
            HGDIOBJ previous = SelectObject(artDC, sidebarArt);
            BitBlt(dc, 54, 54, 136, 136, artDC, 0, 0, SRCCOPY);
            SelectObject(artDC, previous);
            DeleteDC(artDC);
        }
    }

    RECT brand = {38, 224, 210, 256};
    drawTextLine(dc, brandFont, COLOR_GOLD, L"VN REVIVAL", brand, DT_CENTER | DT_SINGLELINE | DT_VCENTER);
    RECT gameTitle = {34, 267, 214, 352};
    drawTextLine(dc, bodyFont, RGB(255, 249, 230), L"BLOODMONEY!",
        gameTitle, DT_CENTER | DT_WORDBREAK | DT_NOPREFIX);
    RECT sideNote = {40, 414, 208, 460};
    drawTextLine(dc, smallFont, RGB(199, 185, 166), L"30 localizations",
        sideNote, DT_CENTER | DT_WORDBREAK | DT_NOPREFIX);

    RECT heading = {292, 42, 700, 84};
    drawTextLine(dc, headingFont, COLOR_TEXT, L"Choose a language", heading,
        DT_LEFT | DT_SINGLELINE | DT_VCENTER);
    RECT intro = {294, 86, 700, 140};
    drawTextLine(dc, bodyFont, COLOR_MUTED, L"Select the language you want to use in the game.",
        intro, DT_LEFT | DT_WORDBREAK | DT_NOPREFIX);

    RECT shadow = {291, 158, 707, 431};
    HBRUSH shadowBrush = CreateSolidBrush(RGB(233, 202, 219));
    oldBrush = SelectObject(dc, shadowBrush);
    oldPen = SelectObject(dc, GetStockObject(NULL_PEN));
    RoundRect(dc, shadow.left, shadow.top, shadow.right, shadow.bottom, 20, 20);
    SelectObject(dc, oldBrush);
    SelectObject(dc, oldPen);
    DeleteObject(shadowBrush);
    RECT card = {286, 152, 702, 425};
    HBRUSH cardBrush = CreateSolidBrush(COLOR_CARD);
    HPEN cardPen = CreatePen(PS_SOLID, 1, RGB(234, 202, 217));
    oldBrush = SelectObject(dc, cardBrush);
    oldPen = SelectObject(dc, cardPen);
    RoundRect(dc, card.left, card.top, card.right, card.bottom, 20, 20);
    SelectObject(dc, oldBrush);
    SelectObject(dc, oldPen);
    DeleteObject(cardBrush);
    DeleteObject(cardPen);

    RECT label = {320, 176, 660, 204};
    drawTextLine(dc, smallFont, COLOR_MUTED, L"GAME LANGUAGE", label,
        DT_LEFT | DT_SINGLELINE | DT_VCENTER);
    RECT helper = {320, 254, 674, 298};
    drawTextLine(dc, smallFont, COLOR_MUTED,
        L"Close the game before installing or switching languages.", helper,
        DT_LEFT | DT_WORDBREAK | DT_NOPREFIX);

    COLORREF statusColor = COLOR_MUTED;
    if (installState == STATE_SUCCESS) statusColor = COLOR_SUCCESS;
    if (installState == STATE_ERROR) statusColor = COLOR_ERROR;
    RECT status = {320, 370, 672, 414};
    drawTextLine(dc, smallFont, statusColor, statusMessage, status,
        DT_LEFT | DT_WORDBREAK | DT_NOPREFIX | DT_END_ELLIPSIS);
    RECT footer = {292, 460, 700, 490};
    drawTextLine(dc, smallFont, COLOR_MUTED,
        L"itch.io • Windows game version 1.0", footer,
        DT_LEFT | DT_SINGLELINE | DT_VCENTER);
    EndPaint(window, &paint);
}

static void drawInstallButton(const DRAWITEMSTRUCT *item) {
    COLORREF background = (item->itemState & ODS_SELECTED) ? COLOR_GOLD_DARK : COLOR_GOLD;
    if (installState == STATE_WORKING) background = RGB(212, 204, 183);
    HBRUSH brush = CreateSolidBrush(background);
    HPEN pen = CreatePen(PS_SOLID, 1,
        installState == STATE_WORKING ? RGB(183, 174, 153) : COLOR_GOLD_DARK);
    HGDIOBJ oldBrush = SelectObject(item->hDC, brush);
    HGDIOBJ oldPen = SelectObject(item->hDC, pen);
    RoundRect(item->hDC, item->rcItem.left, item->rcItem.top,
        item->rcItem.right, item->rcItem.bottom, 12, 12);
    SelectObject(item->hDC, oldBrush);
    SelectObject(item->hDC, oldPen);
    DeleteObject(brush);
    DeleteObject(pen);
    RECT textBounds = item->rcItem;
    if (item->itemState & ODS_SELECTED) OffsetRect(&textBounds, 0, 1);
    drawTextLine(item->hDC, bodyFont, RGB(39, 29, 20), buttonLabel(),
        textBounds, DT_CENTER | DT_SINGLELINE | DT_VCENTER);
    if (item->itemState & ODS_FOCUS) {
        RECT focus = item->rcItem;
        InflateRect(&focus, -4, -4);
        DrawFocusRect(item->hDC, &focus);
    }
}

static void drawSecondaryButton(const DRAWITEMSTRUCT *item) {
    COLORREF background = (item->itemState & ODS_SELECTED)
        ? RGB(237, 228, 207) : COLOR_CARD;
    HBRUSH brush = CreateSolidBrush(background);
    HPEN pen = CreatePen(PS_SOLID, 1, COLOR_GOLD_DARK);
    HGDIOBJ oldBrush = SelectObject(item->hDC, brush);
    HGDIOBJ oldPen = SelectObject(item->hDC, pen);
    RoundRect(item->hDC, item->rcItem.left, item->rcItem.top,
        item->rcItem.right, item->rcItem.bottom, 12, 12);
    SelectObject(item->hDC, oldBrush);
    SelectObject(item->hDC, oldPen);
    DeleteObject(brush);
    DeleteObject(pen);
    RECT textBounds = item->rcItem;
    if (item->itemState & ODS_SELECTED) OffsetRect(&textBounds, 0, 1);
    drawTextLine(item->hDC, smallFont, COLOR_TEXT, L"Game folder…",
        textBounds, DT_CENTER | DT_SINGLELINE | DT_VCENTER);
    if (item->itemState & ODS_FOCUS) {
        RECT focus = item->rcItem;
        InflateRect(&focus, -4, -4);
        DrawFocusRect(item->hDC, &focus);
    }
}

static BOOL gameExecutableExists(const wchar_t *folder) {
    if (!folder[0]) return FALSE;
    wchar_t executable[MAX_PATH];
    if (_snwprintf_s(executable, MAX_PATH, _TRUNCATE, L"%ls\\BLOODMONEY!.exe", folder) < 0) return FALSE;
    DWORD attributes = GetFileAttributesW(executable);
    return attributes != INVALID_FILE_ATTRIBUTES && !(attributes & FILE_ATTRIBUTE_DIRECTORY);
}

static BOOL resolveGameFolder(const wchar_t *folder, wchar_t *resolved) {
    if (gameExecutableExists(folder)) {
        return wcscpy_s(resolved, MAX_PATH, folder) == 0;
    }
    wchar_t child[MAX_PATH];
    if (_snwprintf_s(child, MAX_PATH, _TRUNCATE, L"%ls\\Click Me", folder) < 0
        || !gameExecutableExists(child)) return FALSE;
    return wcscpy_s(resolved, MAX_PATH, child) == 0;
}

static void showSelectedGame(HWND window) {
    installState = STATE_READY;
    _snwprintf_s(statusMessage, 1024, _TRUNCATE, L"Game folder: %ls", selectedGamePath);
    InvalidateRect(window, NULL, FALSE);
}

static BOOL chooseGameFolder(HWND window) {
    BROWSEINFOW browse = {0};
    browse.hwndOwner = window;
    browse.lpszTitle = L"Choose the extracted BLOODMONEY! folder (usually Click Me)";
    browse.ulFlags = BIF_RETURNONLYFSDIRS | BIF_NEWDIALOGSTYLE | BIF_EDITBOX;
    LPITEMIDLIST item = SHBrowseForFolderW(&browse);
    if (!item) return FALSE;
    wchar_t path[MAX_PATH];
    BOOL resolved = SHGetPathFromIDListW(item, path);
    CoTaskMemFree(item);
    if (!resolved || !resolveGameFolder(path, selectedGamePath)) {
        installState = STATE_ERROR;
        wcscpy_s(statusMessage, 1024, L"Choose the folder containing BLOODMONEY!.exe.");
        InvalidateRect(window, NULL, FALSE);
        return FALSE;
    }
    showSelectedGame(window);
    return TRUE;
}

static BOOL getModuleDirectory(wchar_t *buffer, DWORD count) {
    DWORD length = GetModuleFileNameW(NULL, buffer, count);
    if (length == 0 || length >= count) return FALSE;
    wchar_t *slash = wcsrchr(buffer, L'\\');
    if (!slash) return FALSE;
    *slash = L'\0';
    return TRUE;
}

static BOOL findGameFolder(wchar_t *resolved) {
    wchar_t directory[MAX_PATH];
    if (getModuleDirectory(directory, MAX_PATH) && resolveGameFolder(directory, resolved)) return TRUE;

    wchar_t programs[MAX_PATH];
    DWORD length = GetEnvironmentVariableW(L"ProgramFiles", programs, MAX_PATH);
    return length > 0 && length < MAX_PATH
        && _snwprintf_s(directory, MAX_PATH, _TRUNCATE, L"%ls\\BLOODMONEY", programs) >= 0
        && resolveGameFolder(directory, resolved);
}

static BOOL readUtf8File(const wchar_t *path, wchar_t *output, DWORD outputCount) {
    HANDLE file = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE,
        NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (file == INVALID_HANDLE_VALUE) return FALSE;
    DWORD size = GetFileSize(file, NULL);
    if (size == INVALID_FILE_SIZE || size == 0 || size > 64 * 1024) {
        CloseHandle(file);
        return FALSE;
    }
    char *bytes = (char *)HeapAlloc(GetProcessHeap(), 0, size + 1);
    if (!bytes) {
        CloseHandle(file);
        return FALSE;
    }
    DWORD read = 0;
    BOOL ok = ReadFile(file, bytes, size, &read, NULL);
    CloseHandle(file);
    if (!ok) {
        HeapFree(GetProcessHeap(), 0, bytes);
        return FALSE;
    }
    int converted = MultiByteToWideChar(CP_UTF8, 0, bytes, (int)read,
        output, (int)outputCount - 1);
    HeapFree(GetProcessHeap(), 0, bytes);
    if (converted <= 0) return FALSE;
    output[converted] = L'\0';
    return TRUE;
}

static BOOL directoryIdentity(const wchar_t *path, BY_HANDLE_FILE_INFORMATION *identity) {
    HANDLE directory = CreateFileW(path, FILE_READ_ATTRIBUTES,
        FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE,
        NULL, OPEN_EXISTING, FILE_FLAG_BACKUP_SEMANTICS, NULL);
    if (directory == INVALID_HANDLE_VALUE) return FALSE;
    BOOL found = GetFileInformationByHandle(directory, identity);
    CloseHandle(directory);
    return found;
}

static BOOL sameDirectory(const wchar_t *path, const wchar_t *target,
    const BY_HANDLE_FILE_INFORMATION *targetIdentity) {
    if (_wcsicmp(path, target) == 0) return TRUE;
    BY_HANDLE_FILE_INFORMATION identity;
    return targetIdentity && directoryIdentity(path, &identity)
        && identity.dwVolumeSerialNumber == targetIdentity->dwVolumeSerialNumber
        && identity.nFileIndexHigh == targetIdentity->nFileIndexHigh
        && identity.nFileIndexLow == targetIdentity->nFileIndexLow;
}

static BOOL gameIsRunning(const wchar_t *folder) {
    wchar_t target[MAX_PATH], executable[MAX_PATH];
    DWORD length = GetFullPathNameW(folder, MAX_PATH, target, NULL);
    if (!length || length >= MAX_PATH) return FALSE;
    if (_snwprintf_s(executable, MAX_PATH, _TRUNCATE, L"%ls\\BLOODMONEY!.exe", target) < 0) return FALSE;
    if (GetFileAttributesW(executable) == INVALID_FILE_ATTRIBUTES) {
        if (_snwprintf_s(executable, MAX_PATH, _TRUNCATE, L"%ls\\Click Me\\BLOODMONEY!.exe", target) < 0
            || GetFileAttributesW(executable) == INVALID_FILE_ATTRIBUTES) return FALSE;
        *wcsrchr(executable, L'\\') = L'\0';
        wcscpy_s(target, MAX_PATH, executable);
    }
    BY_HANDLE_FILE_INFORMATION identity;
    BOOL hasIdentity = directoryIdentity(target, &identity);

    HANDLE snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (snapshot == INVALID_HANDLE_VALUE) return FALSE;
    PROCESSENTRY32W entry = {0};
    entry.dwSize = sizeof(entry);
    BOOL running = FALSE;
    for (BOOL found = Process32FirstW(snapshot, &entry); found; found = Process32NextW(snapshot, &entry)) {
        if (_wcsicmp(entry.szExeFile, L"BLOODMONEY!.exe") != 0) continue;
        HANDLE process = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, entry.th32ProcessID);
        if (!process) continue;
        wchar_t image[MAX_PATH];
        DWORD size = MAX_PATH;
        BOOL queried = QueryFullProcessImageNameW(process, 0, image, &size);
        CloseHandle(process);
        wchar_t *separator = queried ? wcsrchr(image, L'\\') : NULL;
        if (!separator) continue;
        *separator = L'\0';
        if ((running = sameDirectory(image, target, hasIdentity ? &identity : NULL))) break;
    }
    CloseHandle(snapshot);
    return running;
}

static DWORD WINAPI installWorker(LPVOID parameter) {
    InstallRequest *request = parameter;
    InstallResult *result = HeapAlloc(GetProcessHeap(), HEAP_ZERO_MEMORY, sizeof(InstallResult));
    if (!result) {
        PostMessageW(request->window, WM_INSTALL_COMPLETE, 0, 0);
        HeapFree(GetProcessHeap(), 0, request);
        return 1;
    }
    wchar_t directory[MAX_PATH], temporary[MAX_PATH], statusPath[MAX_PATH];
    wchar_t engine[MAX_PATH], commandLine[4096];
    if (!getModuleDirectory(directory, MAX_PATH)) {
        wcscpy_s(result->message, 1024, L"Could not find the installer folder.");
        goto done;
    }
    const wchar_t *game = request->gamePath;
    if (gameIsRunning(game)) {
        wcscpy_s(result->message, 1024, L"Close BLOODMONEY! from the selected game folder before installing.");
        goto done;
    }
    DWORD tempLength = GetTempPathW(MAX_PATH, temporary);
    if (!tempLength || tempLength >= MAX_PATH
        || _snwprintf_s(engine, MAX_PATH, _TRUNCATE, L"%ls\\localization-engine.exe", directory) < 0
        || !GetTempFileNameW(temporary, L"vnr", 0, statusPath)) {
        wcscpy_s(result->message, 1024, L"Could not prepare the installation process.");
        goto done;
    }
    // A final separator needs doubling before the closing command-line quote.
    size_t length = wcslen(game);
    const wchar_t *escape = game[length - 1] == L'\\' ? L"\\" : L"";
    _snwprintf_s(commandLine, 4096, _TRUNCATE,
        L"\"%ls\" install \"%ls%ls\" %ls --status \"%ls\"",
        engine, game, escape, request->runtimeCode, statusPath);
    STARTUPINFOW startup = {0};
    PROCESS_INFORMATION process = {0};
    startup.cb = sizeof(startup);
    if (!CreateProcessW(engine, commandLine, NULL, NULL, FALSE, CREATE_NO_WINDOW,
                        NULL, directory, &startup, &process)) {
        wcscpy_s(result->message, 1024, L"Could not start the installation engine. Extract the entire ZIP first.");
    } else {
        WaitForSingleObject(process.hProcess, INFINITE);
        CloseHandle(process.hThread);
        CloseHandle(process.hProcess);
        wchar_t status[2048];
        if (!readUtf8File(statusPath, status, 2048)) {
            wcscpy_s(result->message, 1024, L"The installation engine ended without a status report.");
        } else if (wcsncmp(status, L"SUCCESS\n", 8) == 0 && wcslen(status + 8) < MAX_PATH) {
            result->success = TRUE;
            wcscpy_s(result->gamePath, MAX_PATH, status + 8);
            wcscpy_s(result->message, 1024, wcscmp(request->runtimeCode, L"en") == 0
                ? L"The original English text has been restored."
                : L"Localization installed. You can launch the game now.");
        } else if (wcsncmp(status, L"ERROR\n", 6) == 0) {
            wcsncpy_s(result->message, 1024, status + 6, _TRUNCATE);
        } else {
            wcscpy_s(result->message, 1024, L"The game path is too long for the installer.");
        }
    }
    DeleteFileW(statusPath);
done:
    PostMessageW(request->window, WM_INSTALL_COMPLETE, 0, (LPARAM)result);
    HeapFree(GetProcessHeap(), 0, request);
    return 0;
}

static void launchGame(HWND window) {
    wchar_t executable[MAX_PATH];
    HMODULE ntdll = GetModuleHandleW(L"ntdll.dll");
    const wchar_t *parameters = NULL;
    if (ntdll && GetProcAddress(ntdll, "wine_get_version")) {
        parameters = L"--disable-direct-composition --use-angle=d3d11 --in-process-gpu";
    }
    if (_snwprintf_s(executable, MAX_PATH, _TRUNCATE, L"%ls\\BLOODMONEY!.exe", selectedGamePath) < 0
        || (INT_PTR)ShellExecuteW(window, L"open", executable, parameters, selectedGamePath, SW_SHOWNORMAL) <= 32) {
        wcscpy_s(statusMessage, 1024, L"Could not launch BLOODMONEY! from the game folder.");
        InvalidateRect(window, NULL, FALSE);
    }
}

static void beginInstall(HWND window) {
    int selection = (int)SendMessageW(languageCombo, CB_GETCURSEL, 0, 0);
    if (selection < 0 || selection >= (int)(sizeof(runtimeCodes) / sizeof(runtimeCodes[0]))) return;
    if (!gameExecutableExists(selectedGamePath) && !chooseGameFolder(window)) return;
    InstallRequest *request = (InstallRequest *)HeapAlloc(GetProcessHeap(), HEAP_ZERO_MEMORY,
        sizeof(InstallRequest));
    if (!request) return;
    request->window = window;
    wcsncpy_s(request->runtimeCode, 16, runtimeCodes[selection], _TRUNCATE);
    wcsncpy_s(request->gamePath, MAX_PATH, selectedGamePath, _TRUNCATE);
    HANDLE thread = CreateThread(NULL, 0, installWorker, request, 0, NULL);
    if (!thread) {
        HeapFree(GetProcessHeap(), 0, request);
        installState = STATE_ERROR;
        wcscpy_s(statusMessage, 1024, L"Could not start the installation worker.");
        InvalidateRect(window, NULL, FALSE);
        return;
    }
    CloseHandle(thread);
    installState = STATE_WORKING;
    wcscpy_s(statusMessage, 1024,
        L"Verifying and installing the selected localization…");
    EnableWindow(languageCombo, FALSE);
    EnableWindow(chooseGameButton, FALSE);
    EnableWindow(installButton, FALSE);
    ShowWindow(progressBar, SW_SHOW);
    SendMessageW(progressBar, PBM_SETMARQUEE, TRUE, 30);
    InvalidateRect(window, NULL, FALSE);
}

static LRESULT CALLBACK windowProcedure(HWND window, UINT message, WPARAM wParam, LPARAM lParam) {
    switch (message) {
        case WM_CREATE: {
            headingFont = CreateFontW(-32, 0, 0, 0, FW_SEMIBOLD, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
                CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
            bodyFont = CreateFontW(-20, 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
                CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
            smallFont = CreateFontW(-15, 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
                CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
            brandFont = CreateFontW(-23, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
                CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
            languageCombo = CreateWindowW(WC_COMBOBOXW, NULL,
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | CBS_DROPDOWNLIST | WS_VSCROLL,
                320, 210, 348, 420, window, (HMENU)ID_LANGUAGE, NULL, NULL);
            setFont(languageCombo, bodyFont);
            for (size_t i = 0; i < sizeof(languages) / sizeof(languages[0]); ++i) {
                SendMessageW(languageCombo, CB_ADDSTRING, 0, (LPARAM)languages[i]);
            }
            SendMessageW(languageCombo, CB_SETCURSEL, 0, 0);
            installButton = CreateWindowW(L"BUTTON", L"Install localization",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | BS_OWNERDRAW,
                450, 310, 218, 44, window, (HMENU)ID_INSTALL, NULL, NULL);
            setFont(installButton, bodyFont);
            chooseGameButton = CreateWindowW(L"BUTTON", L"Game folder…",
                WS_CHILD | WS_VISIBLE | WS_TABSTOP | BS_OWNERDRAW,
                320, 310, 116, 44, window, (HMENU)ID_CHOOSE_GAME, NULL, NULL);
            setFont(chooseGameButton, smallFont);
            progressBar = CreateWindowExW(0, PROGRESS_CLASSW, NULL,
                WS_CHILD | PBS_MARQUEE | PBS_SMOOTH,
                320, 352, 348, 7, window, (HMENU)ID_PROGRESS, NULL, NULL);
            if (findGameFolder(selectedGamePath)) showSelectedGame(window);
            return 0;
        }
        case WM_PAINT:
            paintInterface(window);
            return 0;
        case WM_ERASEBKGND:
            return 1;
        case WM_DRAWITEM:
            if ((UINT)wParam == ID_INSTALL) {
                drawInstallButton((const DRAWITEMSTRUCT *)lParam);
                return TRUE;
            }
            if ((UINT)wParam == ID_CHOOSE_GAME) {
                drawSecondaryButton((const DRAWITEMSTRUCT *)lParam);
                return TRUE;
            }
            break;
        case WM_COMMAND:
            if (LOWORD(wParam) == ID_LANGUAGE && HIWORD(wParam) == CBN_SELCHANGE
                && installState != STATE_WORKING) {
                if (selectedGamePath[0]) {
                    showSelectedGame(window);
                } else {
                    installState = STATE_READY;
                    wcscpy_s(statusMessage, 1024, L"Choose the folder containing BLOODMONEY!.exe.");
                    InvalidateRect(window, NULL, FALSE);
                }
                return 0;
            }
            if (LOWORD(wParam) == ID_INSTALL) {
                if (installState == STATE_SUCCESS) {
                    launchGame(window);
                } else if (installState != STATE_WORKING) {
                    beginInstall(window);
                }
                return 0;
            }
            if (LOWORD(wParam) == ID_CHOOSE_GAME && installState != STATE_WORKING) {
                chooseGameFolder(window);
                return 0;
            }
            break;
        case WM_INSTALL_COMPLETE: {
            InstallResult *result = (InstallResult *)lParam;
            SendMessageW(progressBar, PBM_SETMARQUEE, FALSE, 0);
            ShowWindow(progressBar, SW_HIDE);
            EnableWindow(languageCombo, TRUE);
            EnableWindow(chooseGameButton, TRUE);
            EnableWindow(installButton, TRUE);
            installState = result && result->success ? STATE_SUCCESS : STATE_ERROR;
            if (result) {
                if (result->success) wcscpy_s(selectedGamePath, MAX_PATH, result->gamePath);
                wcsncpy_s(statusMessage, 1024, result->message, _TRUNCATE);
                HeapFree(GetProcessHeap(), 0, result);
            } else {
                wcscpy_s(statusMessage, 1024, L"Could not allocate installation state.");
            }
            InvalidateRect(window, NULL, FALSE);
            SetFocus(installButton);
            return 0;
        }
        case WM_CLOSE:
            if (installState == STATE_WORKING) {
                MessageBeep(MB_ICONINFORMATION);
                wcscpy_s(statusMessage, 1024,
                    L"Installation is in progress. Keep this window open until it finishes.");
                InvalidateRect(window, NULL, FALSE);
                return 0;
            }
            DestroyWindow(window);
            return 0;
        case WM_DESTROY:
            DeleteObject(headingFont);
            DeleteObject(bodyFont);
            DeleteObject(smallFont);
            DeleteObject(brandFont);
            if (sidebarArt) DeleteObject(sidebarArt);
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(window, message, wParam, lParam);
}

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE previous, PWSTR commandLine, int showCommand) {
    (void)previous;
    (void)commandLine;
    (void)showCommand;
    INITCOMMONCONTROLSEX controls = { sizeof(controls), ICC_STANDARD_CLASSES | ICC_PROGRESS_CLASS };
    InitCommonControlsEx(&controls);
    HRESULT oleResult = OleInitialize(NULL);
    HICON appIcon = LoadIconW(instance, MAKEINTRESOURCEW(IDI_APP));
    if (!appIcon) appIcon = LoadIconW(NULL, IDI_APPLICATION);
    HICON smallIcon = (HICON)LoadImageW(instance, MAKEINTRESOURCEW(IDI_APP), IMAGE_ICON,
        GetSystemMetrics(SM_CXSMICON), GetSystemMetrics(SM_CYSMICON), LR_SHARED);
    sidebarArt = LoadBitmapW(instance, MAKEINTRESOURCEW(IDB_SIDEBAR));

    WNDCLASSEXW windowClass = {0};
    windowClass.cbSize = sizeof(windowClass);
    windowClass.lpfnWndProc = windowProcedure;
    windowClass.hInstance = instance;
    windowClass.hCursor = LoadCursorW(NULL, IDC_ARROW);
    windowClass.hIcon = appIcon;
    windowClass.hIconSm = smallIcon ? smallIcon : appIcon;
    windowClass.hbrBackground = NULL;
    windowClass.lpszClassName = L"VNRevivalBloodmoneyInstaller";
    if (!RegisterClassExW(&windowClass)) return 1;
    HWND window = CreateWindowExW(0, windowClass.lpszClassName, APP_TITLE,
        WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX,
        CW_USEDEFAULT, CW_USEDEFAULT, 760, 555, NULL, NULL, instance, NULL);
    if (!window) return 2;
    ShowWindow(window, SW_SHOWNORMAL);
    UpdateWindow(window);
    MSG message;
    while (GetMessageW(&message, NULL, 0, 0) > 0) {
        TranslateMessage(&message);
        DispatchMessageW(&message);
    }
    if (SUCCEEDED(oleResult)) OleUninitialize();
    return (int)message.wParam;
}
