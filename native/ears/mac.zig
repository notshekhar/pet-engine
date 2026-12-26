//! What a Mac plays: a tap on all of it, in a device of its own that nobody else sees. The first time, macOS holds up whoever
//! starts one until the person has said whether we may. So starting and stopping have a queue of their own.
const std = @import("std");
const understanding_of = @import("understanding.zig");
const Understanding = understanding_of.Understanding;
const Hearer = understanding_of.Hearer;

// ---- macOS ----

const Object = ?*anyopaque;
const AudioObject = u32;
const Status = i32;

const Address = extern struct { selector: u32, scope: u32, element: u32 = 0 };
const Buffer = extern struct { channels: u32, bytes: u32, data: ?[*]const f32 };
const BufferList = extern struct { count: u32, first: Buffer };
const Format = extern struct {
    rate: f64 = 0,
    id: u32 = 0,
    flags: u32 = 0,
    bytes_per_packet: u32 = 0,
    frames_per_packet: u32 = 0,
    bytes_per_frame: u32 = 0,
    channels: u32 = 0,
    bits: u32 = 0,
    reserved: u32 = 0,

    fn isFloat(self: Format) bool {
        return self.id == code("lpcm") and self.flags & 1 != 0 and self.bits == 32;
    }
};

extern "c" fn AudioObjectGetPropertyDataSize(AudioObject, *const Address, u32, Object, *u32) Status;
extern "c" fn AudioObjectGetPropertyData(AudioObject, *const Address, u32, Object, *u32, *anyopaque) Status;
extern "c" fn AudioHardwareCreateAggregateDevice(Object, *AudioObject) Status;
extern "c" fn AudioHardwareDestroyAggregateDevice(AudioObject) Status;
extern "c" fn AudioDeviceCreateIOProcIDWithBlock(*Object, AudioObject, Object, *const Block) Status;
extern "c" fn AudioDeviceDestroyIOProcID(AudioObject, Object) Status;
extern "c" fn AudioDeviceStart(AudioObject, Object) Status;
extern "c" fn AudioDeviceStop(AudioObject, Object) Status;

extern "c" fn dispatch_queue_create([*:0]const u8, Object) Object;
extern "c" fn dispatch_async_f(Object, Object, *const fn (Object) callconv(.c) void) void;
extern "c" fn dispatch_sync_f(Object, Object, *const fn (Object) callconv(.c) void) void;
extern "c" fn dispatch_release(Object) void;
extern "c" fn dlsym(Object, [*:0]const u8) ?*const anyopaque;

extern "c" fn objc_getClass([*:0]const u8) Object;
extern "c" fn sel_registerName([*:0]const u8) Object;
extern "c" fn objc_msgSend() void;
extern "c" fn objc_autoreleasePoolPush() Object;
extern "c" fn objc_autoreleasePoolPop(Object) void;
extern "c" var _NSConcreteGlobalBlock: anyopaque;

/// A block of Objective-C, as the compiler there would write it down.
const Block = extern struct {
    isa: *anyopaque,
    /// It uses nothing from round it, so nobody copies it.
    flags: c_int = 1 << 28,
    reserved: c_int = 0,
    invoke: *const fn (*const Block, *const anyopaque, *const BufferList, *const anyopaque, *anyopaque, *const anyopaque) callconv(.c) void,
    descriptor: *const extern struct { reserved: c_ulong = 0, size: c_ulong = @sizeOf(Block) } = &.{},
};

fn code(comptime name: *const [4]u8) u32 {
    return std.mem.readInt(u32, name, .big);
}

/// What everything there is belongs to.
const SYSTEM: AudioObject = 1;

/// Everything an object says about one thing. Nothing when it does not know it.
fn readAll(comptime T: type, gpa: std.mem.Allocator, object: AudioObject, comptime selector: *const [4]u8) ![]T {
    const address: Address = .{ .selector = code(selector), .scope = code("glob") };
    var size: u32 = 0;
    if (AudioObjectGetPropertyDataSize(object, &address, 0, null, &size) != 0) return error.Unknown;
    const values = try gpa.alloc(T, size / @sizeOf(T));
    errdefer gpa.free(values);
    if (AudioObjectGetPropertyData(object, &address, 0, null, &size, values.ptr) != 0) return error.Unknown;
    return gpa.realloc(values, @min(values.len, size / @sizeOf(T)));
}

fn readOne(comptime T: type, object: AudioObject, comptime selector: *const [4]u8) ?T {
    const address: Address = .{ .selector = code(selector), .scope = code("glob") };
    var value: T = undefined;
    var size: u32 = @sizeOf(T);
    return if (AudioObjectGetPropertyData(object, &address, 0, null, &size, &value) == 0 and size == @sizeOf(T)) value else null;
}

/// Says something to an object of Objective-C. What comes back is an object too.
fn say(to: Object, name: [*:0]const u8, arguments: anytype) Object {
    const send = &objc_msgSend;
    const selector = sel_registerName(name);
    return switch (arguments.len) {
        0 => @as(*const fn (Object, Object) callconv(.c) Object, @ptrCast(send))(to, selector),
        1 => @as(*const fn (Object, Object, @TypeOf(arguments[0])) callconv(.c) Object, @ptrCast(send))(to, selector, arguments[0]),
        3 => @as(*const fn (Object, Object, [*]const Object, [*]const Object, usize) callconv(.c) Object, @ptrCast(send))(to, selector, arguments[0], arguments[1], arguments[2]),
        else => @compileError("nobody says so much"),
    };
}

fn text(of: [*:0]const u8) Object {
    return say(objc_getClass("NSString"), "stringWithUTF8String:", .{of});
}

fn listOf(one: Object) Object {
    return say(objc_getClass("NSArray"), "arrayWithObject:", .{one});
}

fn dictionary(comptime count: usize, names: [count][*:0]const u8, values: [count]Object) Object {
    var keys: [count]Object = undefined;
    for (&keys, names) |*key, name| key.* = text(name);
    return say(objc_getClass("NSDictionary"), "dictionaryWithObjects:forKeys:count:", .{ @as([*]const Object, &values), @as([*]const Object, &keys), count });
}

// ---- Who plays something ----

/// Since macOS 14.2. An older one can still load this.
const Taps = struct {
    create: *const fn (Object, *AudioObject) callconv(.c) Status,
    destroy: *const fn (AudioObject) callconv(.c) Status,

    fn find() ?Taps {
        return .{
            .create = @ptrCast(@alignCast(loaded("AudioHardwareCreateProcessTap") orelse return null)),
            .destroy = @ptrCast(@alignCast(loaded("AudioHardwareDestroyProcessTap") orelse return null)),
        };
    }
};

fn loaded(name: [*:0]const u8) ?*const anyopaque {
    const everywhere: Object = @ptrFromInt(@as(usize, @bitCast(@as(isize, -2))));
    return dlsym(everywhere, name);
}

pub fn canHear() bool {
    return Taps.find() != null;
}

/// A browser plays with a helper, which has no window. The app it works for has one. The call is in no header, so it may
/// be gone one day.
fn appOf(helper: i32) i32 {
    const find: *const fn (i32) callconv(.c) i32 = @ptrCast(@alignCast(loaded("responsibility_get_pid_responsible_for_pid") orelse return helper));
    const app = find(helper);
    return if (app > 0) app else helper;
}

pub fn players(gpa: std.mem.Allocator) ![]u32 {
    // While macOS asks the person, whoever asks it about sound may have to wait too.
    if (!canHear() or starting.load(.acquire) > 0) return &.{};
    const processes = try readAll(AudioObject, gpa, SYSTEM, "prs#");
    defer gpa.free(processes);
    var playing: std.ArrayList(u32) = .empty;
    errdefer playing.deinit(gpa);
    for (processes) |process| {
        if ((readOne(u32, process, "piro") orelse 0) == 0) continue;
        const app = appOf(readOne(i32, process, "ppid") orelse continue);
        if (app > 0) try playing.append(gpa, @intCast(app));
    }
    return playing.toOwnedSlice(gpa);
}

// ---- Listening ----

const Tap = struct {
    taps: Taps,
    tap: AudioObject = 0,
    device: AudioObject = 0,
    reader: Object = null,
    /// Of its own, not where sound is made: nobody's music stutters because a pet thinks about it.
    queue: Object = null,
    understanding: ?Understanding = null,

    fn start(self: *Tap, understand: *const fn (f64) ?Understanding) bool {
        const pool = objc_autoreleasePoolPush();
        defer objc_autoreleasePoolPop(pool);
        const everything = say(say(objc_getClass("CATapDescription"), "alloc", .{}), "initStereoGlobalTapButExcludeProcesses:", .{say(objc_getClass("NSArray"), "array", .{})});
        defer _ = say(everything, "release", .{});
        _ = say(everything, "setName:", .{text("Pet")});
        _ = say(everything, "setPrivate:", .{true});
        if (self.taps.create(everything, &self.tap) != 0) return false;
        const format = readOne(Format, self.tap, "tfmt") orelse return false;
        if (!format.isFloat()) return false;
        if (AudioHardwareCreateAggregateDevice(deviceWith(everything), &self.device) != 0) return false;
        self.understanding = understand(format.rate) orelse return false;
        self.queue = dispatch_queue_create("dev.notshekhar.pet.ears", null);
        return AudioDeviceCreateIOProcIDWithBlock(&self.reader, self.device, self.queue, &on_sound) == 0 and AudioDeviceStart(self.device, self.reader) == 0;
    }

    fn deviceWith(everything: Object) Object {
        const yes = say(objc_getClass("NSNumber"), "numberWithBool:", .{true});
        const part = dictionary(2, .{ "uid", "drift" }, .{ say(say(everything, "UUID", .{}), "UUIDString", .{}), yes });
        const own_name = say(say(objc_getClass("NSUUID"), "UUID", .{}), "UUIDString", .{});
        return dictionary(5, .{ "name", "uid", "private", "tapautostart", "taps" }, .{ text("Pet"), own_name, yes, yes, listOf(part) });
    }

    fn stop(self: *Tap) void {
        if (self.reader != null) {
            _ = AudioDeviceStop(self.device, self.reader);
            _ = AudioDeviceDestroyIOProcID(self.device, self.reader);
        }
        if (self.queue != null) {
            dispatch_sync_f(self.queue, null, nothing);
            dispatch_release(self.queue);
        }
        if (self.device != 0) _ = AudioHardwareDestroyAggregateDevice(self.device);
        if (self.tap != 0) _ = self.taps.destroy(self.tap);
        if (self.understanding) |understanding| understanding.deinit();
    }

    fn nothing(_: Object) callconv(.c) void {}
};

var listening: ?Tap = null;

const on_sound: Block = .{ .isa = &_NSConcreteGlobalBlock, .invoke = hear };

fn hear(_: *const Block, _: *const anyopaque, sound: *const BufferList, _: *const anyopaque, _: *anyopaque, _: *const anyopaque) callconv(.c) void {
    if (sound.count == 0) return;
    const buffers = @as([*]const Buffer, @ptrCast(&sound.first))[0..sound.count];
    // Left and right are in turns, or each has a buffer of its own.
    const left = buffers[0];
    const samples = left.data orelse return;
    const right = if (buffers.len > 1) buffers[1].data orelse samples else if (left.channels > 1) samples + 1 else samples;
    const understanding = if (listening) |*tap| &(tap.understanding orelse return) else return;
    var i: usize = 0;
    while (i < left.bytes / @sizeOf(f32)) : (i += left.channels) understanding.hear(samples[i], right[i]);
}

// ---- One after the other, and nobody waits ----

/// Where it starts and stops. `listening` is changed only there.
var switches: Object = null;
/// How many starts are not through yet.
var starting: std.atomic.Value(u32) = .init(0);
/// Whether the last thing asked for was to start.
var is_wanted = false;

pub fn start(hearer: *const Hearer) bool {
    if (switches == null) switches = dispatch_queue_create("dev.notshekhar.pet.ears.switches", null);
    if (switches == null) return false;
    is_wanted = true;
    _ = starting.fetchAdd(1, .acq_rel);
    dispatch_async_f(switches, @constCast(hearer), begin);
    return true;
}

pub fn stop() void {
    if (!is_wanted) return;
    is_wanted = false;
    dispatch_async_f(switches, null, end);
}

fn begin(context: Object) callconv(.c) void {
    defer _ = starting.fetchSub(1, .acq_rel);
    const hearer: *const Hearer = @ptrCast(@alignCast(context.?));
    listening = .{ .taps = Taps.find() orelse return hearer.failed() };
    if (listening.?.start(hearer.understand)) return;
    end(null);
    hearer.failed();
}

fn end(_: Object) callconv(.c) void {
    if (listening) |*tap| tap.stop();
    listening = null;
}
