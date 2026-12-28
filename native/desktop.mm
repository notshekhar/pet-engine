// What a pet that lives on the desktop has to know about it, on macOS: where the
// Dock is, which windows there are, and when the mouse is clicked or turned.
//
// None of it asks the person for a permission: windows are told without their
// titles, and only the mouse is listened to, never the keys.
//
// A Node-API addon. JS side: src/desktop/desktop.ts. Everything is
// in points, from the top left of the main screen, as Electron counts them.
//
//   dock(): Box | null                                 null too while a full-screen app hides it
//   windows(): { id, isOurs, app, floats, ...Box }[]   front to back; `app` is its process id,
//                                                      `floats`: it stays in front of ordinary ones
//   listen(onMouse: (kind: "tap" | "wheel", value: number) => void): void
//   unlisten(): void
//   stayShown(windowHandle: Buffer): void

#import <Cocoa/Cocoa.h>
#include <dlfcn.h>

#include "desktop.h"

static napi_value Told(napi_env env, CGRect box) {
  return BoxObject(env, box.origin.x, box.origin.y, box.size.width, box.size.height);
}

/** The kind of a space that an app has to itself, alone or beside another one. */
static const int kFullScreenSpace = 4;
/** What a display is called when all of them share their spaces: then a full-screen app has all of them. */
static NSString* const kEveryDisplay = @"Main";

/** Whether an app fills the display under this point. Its Dock is gone then, though it is still told where it was. The calls are in no header. */
static bool IsFullScreenAt(CGPoint point) {
  using Connection = int (*)();
  using CopySpaces = CFArrayRef (*)(int);
  static auto connection = reinterpret_cast<Connection>(dlsym(RTLD_DEFAULT, "CGSMainConnectionID"));
  static auto copySpaces = reinterpret_cast<CopySpaces>(dlsym(RTLD_DEFAULT, "CGSCopyManagedDisplaySpaces"));
  CGDirectDisplayID display = kCGNullDirectDisplay;
  uint32_t count = 0;
  if (!connection || !copySpaces || CGGetDisplaysWithPoint(point, 1, &display, &count) != kCGErrorSuccess || !count) return false;
  CFUUIDRef uuid = CGDisplayCreateUUIDFromDisplayID(display);
  if (!uuid) return false;
  NSString* name = CFBridgingRelease(CFUUIDCreateString(nullptr, uuid));
  CFRelease(uuid);
  NSArray<NSDictionary*>* displays = CFBridgingRelease(copySpaces(connection()));
  for (NSDictionary* one in displays) {
    NSString* identifier = one[@"Display Identifier"];
    if (![identifier isEqual:name] && ![identifier isEqual:kEveryDisplay]) continue;
    return [one[@"Current Space"][@"type"] intValue] == kFullScreenSpace;
  }
  return false;
}

/** An app in front can put the Dock away without filling a space: games and slide shows do. */
static bool IsPutAway() {
  return (NSApp.currentSystemPresentationOptions & NSApplicationPresentationHideDock) != 0;
}

/** The Dock itself, not the strip of the screen it keeps free. The call is not in any header, so it may be gone one day. */
static napi_value Dock(napi_env env, napi_callback_info) {
  using GetRect = void (*)(CGRect*);
  using GetAutoHide = Boolean (*)();
  static auto getRect = reinterpret_cast<GetRect>(dlsym(RTLD_DEFAULT, "CoreDockGetRect"));
  static auto getAutoHide = reinterpret_cast<GetAutoHide>(dlsym(RTLD_DEFAULT, "CoreDockGetAutoHideEnabled"));
  // One that hides itself is nothing to stand on.
  if (!getRect || (getAutoHide && getAutoHide()) || IsPutAway()) return Null(env);
  @autoreleasepool {
    CGRect box = CGRectZero;
    getRect(&box);
    const bool isGone = CGRectIsEmpty(box) || IsFullScreenAt(CGPointMake(CGRectGetMidX(box), CGRectGetMidY(box)));
    return isGone ? Null(env) : Told(env, box);
  }
}

/** Popped-out videos and palettes float over ordinary windows. The Dock is over those, then come menus, and the pet's own window. */
static bool IsWindowLayer(int layer) {
  return layer >= kCGNormalWindowLevel && layer < kCGDockWindowLevel;
}

static napi_value Windows(napi_env env, napi_callback_info) {
  napi_value list;
  napi_create_array(env, &list);
  @autoreleasepool {
    NSArray<NSDictionary*>* windows = CFBridgingRelease(CGWindowListCopyWindowInfo(
        kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements, kCGNullWindowID));
    uint32_t count = 0;
    for (NSDictionary* window in windows) {
      const int layer = [window[(id)kCGWindowLayer] intValue];
      if (!IsWindowLayer(layer) || [window[(id)kCGWindowAlpha] doubleValue] < 0.1) continue;
      CGRect box;
      if (!CGRectMakeWithDictionaryRepresentation((CFDictionaryRef)window[(id)kCGWindowBounds], &box)) continue;
      const pid_t owner = [window[(id)kCGWindowOwnerPID] intValue];
      napi_value told = Told(env, box);
      SetNumber(env, told, "app", owner);
      SetFlag(env, told, "floats", layer != kCGNormalWindowLevel);
      AddWindow(env, list, count++, told, [window[(id)kCGWindowNumber] doubleValue], owner == getpid());
    }
  }
  return list;
}

static NSMutableArray* monitors = nil;

/** Wheels with steps count lines, trackpads count points; this many points are about a line. */
static const double kPointsPerLine = 16;

static void TellEvent(NSEvent* event) {
  const bool isWheel = event.type == NSEventTypeScrollWheel;
  double value = event.buttonNumber;
  if (isWheel) value = -event.scrollingDeltaY * (event.hasPreciseScrollingDeltas ? 1 : kPointsPerLine);
  if (!isWheel || value != 0) TellMouse(isWheel, value);
}

static napi_value Unlisten(napi_env, napi_callback_info) {
  for (id monitor in monitors) [NSEvent removeMonitor:monitor];
  monitors = nil;
  DropMouseCallback();
  return nullptr;
}

static napi_value Listen(napi_env env, napi_callback_info info) {
  if (mouseCallback) Unlisten(env, info);
  KeepMouseCallback(env, info);
  const NSEventMask mask =
      NSEventMaskLeftMouseDown | NSEventMaskRightMouseDown | NSEventMaskOtherMouseDown | NSEventMaskScrollWheel;
  monitors = [NSMutableArray array];
  // The first hears what goes to other apps, the second what goes to the pet's own app. Neither can change or stop it.
  id others = [NSEvent addGlobalMonitorForEventsMatchingMask:mask handler:^(NSEvent* event) { TellEvent(event); }];
  id ours = [NSEvent addLocalMonitorForEventsMatchingMask:mask handler:^NSEvent*(NSEvent* event) {
    TellEvent(event);
    return event;
  }];
  if (others) [monitors addObject:others];
  if (ours) [monitors addObject:ours];
  return nullptr;
}

/** The pet stays when its app is hidden, or is not in front: that is when it has the desktop to itself. */
static napi_value StayShown(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value argv[1];
  void* handle = nullptr;
  size_t length = 0;
  napi_get_cb_info(env, info, &argc, argv, nullptr, nullptr);
  if (napi_get_buffer_info(env, argv[0], &handle, &length) != napi_ok || length != sizeof(void*)) return nullptr;
  NSWindow* window = [(__bridge NSView*)*static_cast<void**>(handle) window];
  window.canHide = NO;
  window.hidesOnDeactivate = NO;
  return nullptr;
}

NAPI_MODULE_INIT() {
  Export(env, exports, "dock", Dock);
  Export(env, exports, "windows", Windows);
  Export(env, exports, "listen", Listen);
  Export(env, exports, "unlisten", Unlisten);
  Export(env, exports, "stayShown", StayShown);
  return exports;
}
