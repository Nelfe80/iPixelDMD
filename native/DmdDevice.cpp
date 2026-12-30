// Narrow DmdDevice interface used by RetroBat MarqueeManager. No BLE on its render thread.
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <cstring>
#include <cwchar>
#include <cstdint>

namespace {
constexpr wchar_t Bus[] = L"Local\\iPixelDMD.Rgb.1";
constexpr wchar_t LockName[] = L"Local\\iPixelDMD.Write.1";
constexpr wchar_t Live[] = L"Local\\iPixelDMD.Engine.1";
constexpr size_t MaxBytes = 1024*256*3;
struct Mailbox {
    DWORD sequence;
    DWORD width;
    DWORD height;
    DWORD source;   // 1 = MarqueeManager, 2 = video, 3 = stdin
    unsigned char rgb[MaxBytes];
};
static_assert(sizeof(Mailbox)==MaxBytes+16);
SRWLOCK guard = SRWLOCK_INIT;
HANDLE mapping=nullptr, gate=nullptr;
Mailbox *box=nullptr;
extern "C" IMAGE_DOS_HEADER __ImageBase;

void Reset() {
    if(box) UnmapViewOfFile(box);
    if(mapping) CloseHandle(mapping);
    if(gate) CloseHandle(gate);
    box=nullptr; mapping=nullptr; gate=nullptr;
}
bool EnsureEngine() {
    HANDLE alive=OpenEventW(SYNCHRONIZE,FALSE,Live);
    if(alive) { CloseHandle(alive); return true; }
    wchar_t file[2048]{};
    DWORD n=GetModuleFileNameW(reinterpret_cast<HMODULE>(&__ImageBase),file,2048);
    if(!n || n>=2048) return false;
    auto last=std::wcsrchr(file,L'\\');
    if(!last || wcscpy_s(last+1,2048-(last+1-file),L"iPixelDMD.exe")) return false;
    wchar_t command[2100]{};
    if(swprintf_s(command,L"\"%s\" serve --background",file)<0) return false;
    STARTUPINFOW si{};
    si.cb=sizeof(si);
    PROCESS_INFORMATION process{};
    if(!CreateProcessW(file,command,nullptr,nullptr,FALSE,CREATE_NO_WINDOW,nullptr,nullptr,&si,&process)) return false;
    CloseHandle(process.hThread);
    CloseHandle(process.hProcess);
    return true;
}
}
extern "C" int __cdecl Open() {
    AcquireSRWLockExclusive(&guard);
    if(!box) {
        gate=CreateMutexW(nullptr,FALSE,LockName);
        mapping=CreateFileMappingW(INVALID_HANDLE_VALUE,nullptr,PAGE_READWRITE,0,sizeof(Mailbox),Bus);
        if(mapping && gate)
            box=static_cast<Mailbox*>(MapViewOfFile(mapping,FILE_MAP_ALL_ACCESS,0,0,sizeof(Mailbox)));
        if(!box || !EnsureEngine()) Reset();
    }
    int result=box ? 1 : -1;
    ReleaseSRWLockExclusive(&guard);
    return result;
}
extern "C" BOOL __cdecl Close() {
    AcquireSRWLockExclusive(&guard);
    Reset();
    ReleaseSRWLockExclusive(&guard);
    return TRUE;
}
extern "C" void __cdecl Render_RGB24(uint16_t width, uint16_t height, const uint8_t* pixels) {
    if(!pixels || !width || width>1024 || !height || height>256) return;
    AcquireSRWLockShared(&guard);
    if(box) {
        DWORD rc=WaitForSingleObject(gate,5);
        if(rc==WAIT_OBJECT_0 || rc==WAIT_ABANDONED) {
            box->width=width;
            box->height=height;
            box->source=1;
            std::memcpy(box->rgb,pixels,3u*width*height);
            if(++box->sequence==0) box->sequence=1;
            ReleaseMutex(gate);
        }
    }
    ReleaseSRWLockShared(&guard);
}
