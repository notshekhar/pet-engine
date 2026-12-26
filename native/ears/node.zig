//! Node-API, as much of it as the ears need: what they hear is told to JS, from whichever thread heard it.
const std = @import("std");
const builtin = @import("builtin");
const understanding = @import("understanding.zig");

const Moment = understanding.Moment;
const Label = understanding.Label;

pub const Env = *opaque {};
pub const Value = ?*opaque {};
pub const Info = *opaque {};
const Told = ?*opaque {};
const Status = c_int;
const OK: Status = 0;
/// A text ends where its zero is.
const WHOLE = std.math.maxInt(usize);

pub const Function = *const fn (Env, Info) callconv(.c) Value;
const TellsJs = *const fn (?Env, Value, ?*anyopaque, ?*anyopaque) callconv(.c) void;

/// Whichever app loads this has these. They are looked up by name: on Windows nothing can be linked to an app whose name
/// is not known, and electron.exe is called what each app likes.
const Api = struct {
    napi_create_function: *const fn (Env, [*:0]const u8, usize, Function, ?*anyopaque, *Value) callconv(.c) Status,
    napi_set_named_property: *const fn (Env, Value, [*:0]const u8, Value) callconv(.c) Status,
    napi_get_cb_info: *const fn (Env, Info, *usize, [*]Value, ?*Value, ?*?*anyopaque) callconv(.c) Status,
    napi_get_undefined: *const fn (Env, *Value) callconv(.c) Status,
    napi_get_boolean: *const fn (Env, bool, *Value) callconv(.c) Status,
    napi_create_double: *const fn (Env, f64, *Value) callconv(.c) Status,
    napi_create_string_utf8: *const fn (Env, [*]const u8, usize, *Value) callconv(.c) Status,
    napi_create_array_with_length: *const fn (Env, usize, *Value) callconv(.c) Status,
    napi_set_element: *const fn (Env, Value, u32, Value) callconv(.c) Status,
    napi_call_function: *const fn (Env, Value, Value, usize, [*]const Value, ?*Value) callconv(.c) Status,
    napi_add_env_cleanup_hook: *const fn (Env, *const fn (?*anyopaque) callconv(.c) void, ?*anyopaque) callconv(.c) Status,
    napi_create_threadsafe_function: *const fn (Env, Value, Value, Value, usize, usize, ?*anyopaque, ?*anyopaque, ?*anyopaque, TellsJs, *Told) callconv(.c) Status,
    napi_unref_threadsafe_function: *const fn (Env, Told) callconv(.c) Status,
    napi_call_threadsafe_function: *const fn (Told, ?*anyopaque, c_int) callconv(.c) Status,
    napi_release_threadsafe_function: *const fn (Told, c_int) callconv(.c) Status,
};
var api: Api = undefined;

const host = if (builtin.os.tag == .windows) struct {
    extern "kernel32" fn GetModuleHandleW(name: ?[*:0]const u16) callconv(.winapi) ?*anyopaque;
    extern "kernel32" fn GetProcAddress(module: ?*anyopaque, name: [*:0]const u8) callconv(.winapi) ?*const anyopaque;
    fn find(name: [*:0]const u8) ?*const anyopaque {
        return GetProcAddress(GetModuleHandleW(null), name);
    }
} else struct {
    extern "c" fn dlsym(library: ?*anyopaque, name: [*:0]const u8) ?*const anyopaque;
    fn find(name: [*:0]const u8) ?*const anyopaque {
        // Everything that is loaded already.
        const default: ?*anyopaque = @ptrFromInt(@as(usize, @bitCast(@as(isize, -2))));
        return dlsym(default, name);
    }
};

/// Before anything else here. False when this was not loaded by Node or Electron.
pub fn load() bool {
    inline for (comptime std.meta.fieldNames(Api)) |name| {
        @field(api, name) = @ptrCast(@alignCast(host.find(name) orelse return false));
    }
    return true;
}

pub fn addTo(env: Env, exports: Value, name: [*:0]const u8, function: Function) void {
    var value: Value = null;
    _ = api.napi_create_function(env, name, WHOLE, function, null, &value);
    _ = api.napi_set_named_property(env, exports, name, value);
}

/// Before the app is gone, or the page that loaded this.
pub fn atTheEnd(env: Env, do: *const fn (?*anyopaque) callconv(.c) void) void {
    _ = api.napi_add_env_cleanup_hook(env, do, null);
}

pub fn boolean(env: Env, is: bool) Value {
    var value: Value = null;
    _ = api.napi_get_boolean(env, is, &value);
    return value;
}

pub fn number(env: Env, of: f64) Value {
    var value: Value = null;
    _ = api.napi_create_double(env, of, &value);
    return value;
}

fn nothing(env: Env) Value {
    var value: Value = null;
    _ = api.napi_get_undefined(env, &value);
    return value;
}

fn text(env: Env, of: []const u8) Value {
    var value: Value = null;
    _ = api.napi_create_string_utf8(env, of.ptr, of.len, &value);
    return value;
}

/// `make` makes a value of each.
pub fn list(env: Env, each: anytype, make: fn (Env, @TypeOf(each[0])) Value) Value {
    var value: Value = null;
    _ = api.napi_create_array_with_length(env, each.len, &value);
    for (each, 0..) |one, i| _ = api.napi_set_element(env, value, @intCast(i), make(env, one));
    return value;
}

fn itself(_: Env, value: Value) Value {
    return value;
}

// ---- What is heard, on its way to JS ----

const News = union(enum) {
    moment: Moment,
    /// Their names stay for as long as this is loaded.
    labels: []const Label,
    failed,

    fn value(self: News, env: Env) Value {
        switch (self) {
            .moment => |moment| {
                const parts = [_]Value{ number(env, moment.loud), number(env, moment.side), number(env, moment.low), list(env, &moment.bands, number) };
                return list(env, &parts, itself);
            },
            .labels => |labels| return list(env, labels, labelled),
            .failed => return nothing(env),
        }
    }

    fn labelled(env: Env, label: Label) Value {
        const parts = [_]Value{ text(env, label.name), number(env, label.sure) };
        return list(env, &parts, itself);
    }
};

const gpa = std.heap.smp_allocator;
var listener: Told = null;
/// It tells from one thread and is let go of on another, and must not be told once it is gone.
var listener_lock: std.atomic.Mutex = .unlocked;

/// Nobody has it for longer than it takes to put something in a queue.
fn lockListener() void {
    while (!listener_lock.tryLock()) std.atomic.spinLoopHint();
}

/// Whoever is given as the first argument is told from now on.
pub fn listen(env: Env, info: Info) void {
    var count: usize = 1;
    var arguments: [1]Value = .{null};
    _ = api.napi_get_cb_info(env, info, &count, &arguments, null, null);
    var told: Told = null;
    _ = api.napi_create_threadsafe_function(env, arguments[0], null, text(env, "pet-ears"), 0, 1, null, null, null, tellJs, &told);
    // Nobody has to stay awake for it.
    _ = api.napi_unref_threadsafe_function(env, told);
    lockListener();
    defer listener_lock.unlock();
    listener = told;
}

/// Nothing is told any more, whoever still listens.
pub fn unlisten() void {
    const ABORT = 1;
    lockListener();
    defer listener_lock.unlock();
    if (listener != null) _ = api.napi_release_threadsafe_function(listener, ABORT);
    listener = null;
}

pub const tells: understanding.Tells = .{ .moment = tellMoment, .labels = tellLabels };

fn tellMoment(moment: Moment) void {
    tell(.{ .moment = moment });
}

fn tellLabels(labels: []const Label) void {
    tell(.{ .labels = gpa.dupe(Label, labels) catch return });
}

pub fn tellFailed() void {
    tell(.failed);
}

fn tell(news: News) void {
    const NOT_WAITING = 0;
    lockListener();
    defer listener_lock.unlock();
    if (listener == null) return forget(news);
    const kept = gpa.create(News) catch return forget(news);
    kept.* = news;
    if (api.napi_call_threadsafe_function(listener, kept, NOT_WAITING) == OK) return;
    forget(news);
    gpa.destroy(kept);
}

fn forget(news: News) void {
    if (news == .labels) gpa.free(news.labels);
}

fn tellJs(maybe_env: ?Env, callback: Value, _: ?*anyopaque, data: ?*anyopaque) callconv(.c) void {
    const kept: *News = @ptrCast(@alignCast(data.?));
    defer {
        forget(kept.*);
        gpa.destroy(kept);
    }
    const env = maybe_env orelse return;
    if (callback == null) return;
    const nobody = nothing(env);
    const arguments = [_]Value{ text(env, @tagName(kept.*)), kept.value(env) };
    _ = api.napi_call_function(env, nobody, callback, arguments.len, &arguments, null);
}
