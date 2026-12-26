//! What Windows plays, as it goes to the loudspeaker. It follows the person from one device to another, and hears silence
//! too: Windows itself says nothing while nobody plays.
const std = @import("std");
const wasapi = @import("wasapi.zig");
const Hearer = @import("understanding.zig").Hearer;

const Com = wasapi.Com;

pub fn canHear() bool {
    return true;
}

// ---- Who plays something ----

extern "kernel32" fn GetCurrentProcessId() callconv(.winapi) u32;
extern "kernel32" fn CreateToolhelp32Snapshot(flags: u32, process: u32) callconv(.winapi) *anyopaque;
extern "kernel32" fn Process32FirstW(all: *anyopaque, one: *Process) callconv(.winapi) i32;
extern "kernel32" fn Process32NextW(all: *anyopaque, one: *Process) callconv(.winapi) i32;
extern "kernel32" fn CloseHandle(*anyopaque) callconv(.winapi) i32;

const Process = extern struct {
    size: u32 = @sizeOf(Process),
    usage: u32 = 0,
    id: u32 = 0,
    heap: usize = 0,
    module: u32 = 0,
    threads: u32 = 0,
    parent: u32 = 0,
    priority: i32 = 0,
    flags: u32 = 0,
    file: [260]u16 = undefined,

    fn isSameProgram(self: *const Process, other: *const Process) bool {
        return std.mem.eql(u16, std.mem.sliceTo(&self.file, 0), std.mem.sliceTo(&other.file, 0));
    }
};

const Running = struct {
    all: []Process,

    fn now(gpa: std.mem.Allocator) !Running {
        const PROCESSES = 2;
        const every = CreateToolhelp32Snapshot(PROCESSES, 0);
        if (@intFromPtr(every) == std.math.maxInt(usize)) return .{ .all = &.{} };
        defer _ = CloseHandle(every);
        var all: std.ArrayList(Process) = .empty;
        errdefer all.deinit(gpa);
        var one: Process = .{};
        var is_one = Process32FirstW(every, &one);
        while (is_one != 0) : (is_one = Process32NextW(every, &one)) try all.append(gpa, one);
        return .{ .all = try all.toOwnedSlice(gpa) };
    }

    fn find(self: Running, id: u32) ?*const Process {
        for (self.all) |*process| if (process.id == id) return process;
        return null;
    }

    /// A browser plays with a helper, which has no window. The one that started it has, and is the same program.
    fn appOf(self: Running, helper: u32) u32 {
        var app = self.find(helper) orelse return helper;
        // No further than there are processes: an old number may be somebody else's now, and lead in a circle.
        for (self.all) |_| {
            const parent = self.find(app.parent) orelse break;
            if (parent == app or !parent.isSameProgram(app)) break;
            app = parent;
        }
        return app.id;
    }
};

/// The process this is about, when it plays something right now. Listening counts as playing for Windows, so we are none ourselves.
fn playerOf(session: *wasapi.Session) ?u32 {
    if (!session.isActive()) return null;
    const process = session.process() orelse return null;
    return if (process == 0 or process == GetCurrentProcessId()) null else process;
}

pub fn players(gpa: std.mem.Allocator) ![]u32 {
    const com: Com = .init();
    defer com.deinit();
    const device = wasapi.loudspeaker() orelse return &.{};
    defer device.release();
    const sessions = device.sessions() orelse return &.{};
    defer sessions.release();
    var playing: std.ArrayList(u32) = .empty;
    errdefer playing.deinit(gpa);
    for (0..sessions.count()) |i| {
        const session = sessions.at(i) orelse continue;
        defer session.release();
        if (playerOf(session)) |player| try playing.append(gpa, player);
    }
    // Most of the time nobody plays, and then it need not know who runs.
    if (playing.items.len > 0) {
        const running: Running = try .now(gpa);
        defer gpa.free(running.all);
        for (playing.items) |*player| player.* = running.appOf(player.*);
    }
    return playing.toOwnedSlice(gpa);
}

// ---- Listening ----

extern "kernel32" fn Sleep(ms: u32) callconv(.winapi) void;
extern "kernel32" fn GetTickCount64() callconv(.winapi) u64;

/// All in milliseconds.
const READS_EVERY = 20;
/// Nothing has come for so long: then it is silence.
const SILENT_AFTER = 100;
/// So often it looks whether the person has put headphones on, and tries again when there was nothing to hear.
const LOOKS_EVERY = 1000;

var thread: ?std.Thread = null;
var is_over: std.atomic.Value(bool) = .init(false);

/// It never fails later: without a loudspeaker it goes on looking for one.
pub fn start(hearer: *const Hearer) bool {
    is_over.store(false, .release);
    thread = std.Thread.spawn(.{}, run, .{hearer}) catch return false;
    return true;
}

pub fn stop() void {
    is_over.store(true, .release);
    if (thread) |running| running.join();
    thread = null;
}

fn run(hearer: *const Hearer) void {
    const com: Com = .init();
    defer com.deinit();
    while (!is_over.load(.acquire)) {
        if (wasapi.loudspeaker()) |device| {
            defer device.release();
            follow(device, hearer);
        }
        rest();
    }
}

/// Before it tries again.
fn rest() void {
    var slept: u32 = 0;
    while (slept < LOOKS_EVERY and !is_over.load(.acquire)) : (slept += READS_EVERY) Sleep(READS_EVERY);
}

/// Until the device is gone, or is not the one any more.
fn follow(device: *wasapi.Device, hearer: *const Hearer) void {
    const recording = wasapi.Recording.open(device) orelse return;
    defer recording.close();
    var understanding = hearer.understand(recording.format.rate) orelse return;
    defer understanding.deinit();
    var heard_at = GetTickCount64();
    var looked_at = heard_at;
    while (!is_over.load(.acquire)) : (Sleep(READS_EVERY)) {
        const heard = recording.read(&understanding) catch return;
        const now = GetTickCount64();
        if (heard) heard_at = now;
        if (now - heard_at > SILENT_AFTER) {
            const missed = @as(f64, @floatFromInt(now - heard_at)) / 1000 * recording.format.rate;
            for (0..@intFromFloat(missed)) |_| understanding.hear(0, 0);
            heard_at = now;
        }
        if (now - looked_at > LOOKS_EVERY) {
            looked_at = now;
            if (!device.isLoudspeaker()) return;
        }
    }
}
