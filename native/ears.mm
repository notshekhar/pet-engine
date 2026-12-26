// What a pet hears: the sound the Mac plays, never the microphone.
//
// A Node-API addon. JS side: src/desktop/ears.ts.
//
//   canHear(): boolean                 macOS 14.2 and newer
//   players(): number[]                the apps that play something right now, by process id
//   listen(onHeard: (what: "moment" | "labels", value) => void): boolean
//     moment: [loud, side, low]        50 times a second (hearing.h)
//     labels: [name, howSure][]        about every 0.75 s, while there is anything to hear
//   unlisten(): void
//
// `players` needs no permission. For `listen` macOS asks the person once, and
// plays silence to whoever may not hear.

#import <CoreAudio/AudioHardwareTapping.h>
#import <CoreAudio/CATapDescription.h>
#import <CoreAudio/CoreAudio.h>
#import <Foundation/Foundation.h>
#include <dlfcn.h>
#include <node_api.h>

#include "hearing.h"

// ---- Who plays something ----

template <typename T>
static std::vector<T> ReadAll(AudioObjectID object, AudioObjectPropertySelector selector) {
  const AudioObjectPropertyAddress address = {selector, kAudioObjectPropertyScopeGlobal, kAudioObjectPropertyElementMain};
  UInt32 size = 0;
  if (AudioObjectGetPropertyDataSize(object, &address, 0, nullptr, &size) != noErr) return {};
  std::vector<T> values(size / sizeof(T));
  if (AudioObjectGetPropertyData(object, &address, 0, nullptr, &size, values.data()) != noErr) return {};
  values.resize(size / sizeof(T));
  return values;
}

template <typename T>
static T ReadOne(AudioObjectID object, AudioObjectPropertySelector selector, T otherwise) {
  const auto values = ReadAll<T>(object, selector);
  return values.empty() ? otherwise : values.front();
}

/** A browser plays with a helper, which has no window. The app it works for has one. The call is in no header, so it may be gone one day. */
static pid_t AppOf(pid_t helper) {
  static auto find = reinterpret_cast<pid_t (*)(pid_t)>(dlsym(RTLD_DEFAULT, "responsibility_get_pid_responsible_for_pid"));
  const pid_t app = find ? find(helper) : helper;
  return app > 0 ? app : helper;
}

static bool HasTaps() {
  if (@available(macOS 14.2, *)) return true;
  return false;
}

static napi_value Players(napi_env env, napi_callback_info) {
  napi_value list;
  napi_create_array(env, &list);
  if (!HasTaps()) return list;
  uint32_t count = 0;
  for (const AudioObjectID process : ReadAll<AudioObjectID>(kAudioObjectSystemObject, kAudioHardwarePropertyProcessObjectList)) {
    if (!ReadOne<UInt32>(process, kAudioProcessPropertyIsRunningOutput, 0)) continue;
    napi_value pid;
    napi_create_int32(env, AppOf(ReadOne<pid_t>(process, kAudioProcessPropertyPID, 0)), &pid);
    napi_set_element(env, list, count++, pid);
  }
  return list;
}

// ---- What is told to JS ----

/** Labels when there are any names in it, or else a moment. */
struct Heard {
  bool isMoment;
  Moment moment;
  std::vector<std::pair<std::string, double>> labels;
};

static napi_value Number(napi_env env, double value) {
  napi_value number;
  napi_create_double(env, value, &number);
  return number;
}

static napi_value Text(napi_env env, const char* text) {
  napi_value value;
  napi_create_string_utf8(env, text, NAPI_AUTO_LENGTH, &value);
  return value;
}

static napi_value List(napi_env env, const std::vector<napi_value>& values) {
  napi_value list;
  napi_create_array_with_length(env, values.size(), &list);
  for (uint32_t i = 0; i < values.size(); i++) napi_set_element(env, list, i, values[i]);
  return list;
}

static napi_value Told(napi_env env, const Heard& heard) {
  if (heard.isMoment) return List(env, {Number(env, heard.moment.loud), Number(env, heard.moment.side), Number(env, heard.moment.low)});
  std::vector<napi_value> labels;
  for (const auto& [name, sure] : heard.labels) labels.push_back(List(env, {Text(env, name.c_str()), Number(env, sure)}));
  return List(env, labels);
}

static void CallHeard(napi_env env, napi_value callback, void*, void* data) {
  const std::unique_ptr<Heard> heard(static_cast<Heard*>(data));
  if (!env || !callback) return;
  napi_value undefined;
  napi_get_undefined(env, &undefined);
  const napi_value arguments[] = {Text(env, heard->isMoment ? "moment" : "labels"), Told(env, *heard)};
  napi_call_function(env, undefined, callback, 2, arguments, nullptr);
}

static napi_threadsafe_function KeepCallback(napi_env env, napi_value callback) {
  napi_threadsafe_function kept;
  napi_create_threadsafe_function(env, callback, nullptr, Text(env, "pet-ears"), 0, 1, nullptr, nullptr, nullptr, CallHeard, &kept);
  napi_unref_threadsafe_function(env, kept);
  return kept;
}

static void Tell(napi_threadsafe_function callback, Heard* heard) {
  if (napi_call_threadsafe_function(callback, heard, napi_tsfn_nonblocking) != napi_ok) delete heard;
}

// ---- Listening ----

/** A tap on everything the Mac plays, in a device of its own that nobody else sees. */
API_AVAILABLE(macos(14.2))
@interface Tap : NSObject
- (bool)startTelling:(napi_threadsafe_function)callback;
- (void)stop;
@end

@implementation Tap {
  AudioObjectID _tap;
  AudioObjectID _device;
  AudioDeviceIOProcID _reader;
  dispatch_queue_t _queue;
}

- (bool)startTelling:(napi_threadsafe_function)callback {
  CATapDescription* everything = [[CATapDescription alloc] initStereoGlobalTapButExcludeProcesses:@[]];
  everything.name = @"Pet";
  everything.privateTap = YES;
  if (AudioHardwareCreateProcessTap(everything, &_tap) != noErr) return false;
  NSDictionary* device = @{
    @kAudioAggregateDeviceNameKey : @"Pet",
    @kAudioAggregateDeviceUIDKey : NSUUID.UUID.UUIDString,
    @kAudioAggregateDeviceIsPrivateKey : @YES,
    @kAudioAggregateDeviceTapAutoStartKey : @YES,
    @kAudioAggregateDeviceTapListKey : @[ @{@kAudioSubTapUIDKey : everything.UUID.UUIDString, @kAudioSubTapDriftCompensationKey : @YES} ],
  };
  if (AudioHardwareCreateAggregateDevice((__bridge CFDictionaryRef)device, &_device) != noErr) return false;
  Understanding* understanding = [self understandingFor:callback];
  if (!understanding) return false;
  return [self read:understanding];
}

- (Understanding*)understandingFor:(napi_threadsafe_function)callback {
  AVAudioFormat* format = [self format];
  if (!format || format.commonFormat != AVAudioPCMFormatFloat32) return nil;
  Understanding* understanding = [[Understanding alloc] initWithFormat:format];
  understanding.onMoment = ^(Moment moment) { Tell(callback, new Heard{true, moment, {}}); };
  understanding.onLabels = ^(NSArray<SNClassification*>* labels) {
    auto* heard = new Heard{false, {}, {}};
    for (SNClassification* one in labels) heard->labels.emplace_back(one.identifier.UTF8String, one.confidence);
    Tell(callback, heard);
  };
  return understanding;
}

- (AVAudioFormat*)format {
  auto description = ReadOne<AudioStreamBasicDescription>(_tap, kAudioTapPropertyFormat, {});
  return description.mSampleRate ? [[AVAudioFormat alloc] initWithStreamDescription:&description] : nil;
}

- (bool)read:(Understanding*)understanding {
  AVAudioFormat* format = [self format];
  _queue = dispatch_queue_create("dev.notshekhar.pet.ears", DISPATCH_QUEUE_SERIAL);
  // On a queue of its own, not where sound is made: nobody's music stutters because a pet thinks about it.
  const OSStatus made = AudioDeviceCreateIOProcIDWithBlock(&_reader, _device, _queue, ^(const AudioTimeStamp*, const AudioBufferList* sound, const AudioTimeStamp*, AudioBufferList*, const AudioTimeStamp*) {
    AVAudioPCMBuffer* buffer = [[AVAudioPCMBuffer alloc] initWithPCMFormat:format bufferListNoCopy:sound deallocator:nil];
    if (buffer.frameLength) [understanding hear:buffer];
  });
  return made == noErr && AudioDeviceStart(_device, _reader) == noErr;
}

- (void)stop {
  if (_reader) {
    AudioDeviceStop(_device, _reader);
    AudioDeviceDestroyIOProcID(_device, _reader);
    // Whatever it is thinking about, it still tells. After that nothing more comes.
    dispatch_sync(_queue, ^{});
  }
  if (_device) AudioHardwareDestroyAggregateDevice(_device);
  if (_tap) AudioHardwareDestroyProcessTap(_tap);
  _reader = nullptr;
  _device = _tap = kAudioObjectUnknown;
}
@end

static id tap = nil;
static napi_threadsafe_function onHeard = nullptr;

static napi_value Unlisten(napi_env, napi_callback_info) {
  if (@available(macOS 14.2, *)) [(Tap*)tap stop];
  tap = nil;
  if (onHeard) napi_release_threadsafe_function(onHeard, napi_tsfn_abort);
  onHeard = nullptr;
  return nullptr;
}

static napi_value Bool(napi_env env, bool value) {
  napi_value result;
  napi_get_boolean(env, value, &result);
  return result;
}

static napi_value Listen(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value argv[1];
  napi_get_cb_info(env, info, &argc, argv, nullptr, nullptr);
  Unlisten(env, info);
  bool isListening = false;
  if (@available(macOS 14.2, *)) {
    onHeard = KeepCallback(env, argv[0]);
    tap = [[Tap alloc] init];
    isListening = [(Tap*)tap startTelling:onHeard];
  }
  if (!isListening) Unlisten(env, info);
  return Bool(env, isListening);
}

static napi_value CanHear(napi_env env, napi_callback_info) { return Bool(env, HasTaps()); }

static void Export(napi_env env, napi_value exports, const char* name, napi_callback fn) {
  napi_value value;
  napi_create_function(env, name, NAPI_AUTO_LENGTH, fn, nullptr, &value);
  napi_set_named_property(env, exports, name, value);
}

NAPI_MODULE_INIT() {
  Export(env, exports, "canHear", CanHear);
  Export(env, exports, "players", Players);
  Export(env, exports, "listen", Listen);
  Export(env, exports, "unlisten", Unlisten);
  return exports;
}
