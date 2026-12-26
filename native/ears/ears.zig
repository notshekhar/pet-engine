//! What a pet hears: the sound the computer plays, never the microphone.
//!
//! A Node-API addon. JS side: src/desktop/ears.ts.
//!
//!   canHear(): boolean                 macOS 14.2 and newer, and Windows
//!   players(): number[]                the apps that play something right now, by process id
//!   listen(onHeard: (what: "moment" | "labels" | "failed", value) => void): boolean
//!     moment: [loud, side, low, bands] 50 times a second (moments.zig)
//!     labels: [name, howSure][]        every 0.75 s, while there is anything to hear (understanding.zig)
//!     failed: nothing                  it could not listen after all
//!   unlisten(): void
//!
//! `players` needs no permission. For `listen` macOS asks the person once, and plays silence to whoever may not hear.
//! Nobody waits for the answer: `listen` is back at once.
//! Windows asks nobody.
const std = @import("std");
const builtin = @import("builtin");
const node = @import("node.zig");
const understanding = @import("understanding.zig");
const Understanding = understanding.Understanding;

/// Where the sound comes from. Each has `canHear`, `players`, `start` and `stop`.
const system = switch (builtin.os.tag) {
    .macos => @import("mac.zig"),
    .windows => @import("windows.zig"),
    else => @compileError("nobody knows how to listen here"),
};

const gpa = std.heap.smp_allocator;
const LEARNED = @embedFile("recogniser.bin");

const hearer: understanding.Hearer = .{ .understand = understand, .failed = node.tellFailed };

fn understand(rate: f64) ?Understanding {
    return Understanding.init(gpa, rate, LEARNED, node.tells) catch null;
}

fn canHear(env: node.Env, _: node.Info) callconv(.c) node.Value {
    return node.boolean(env, system.canHear());
}

fn players(env: node.Env, _: node.Info) callconv(.c) node.Value {
    const playing: []const u32 = system.players(gpa) catch &.{};
    defer gpa.free(playing);
    return node.list(env, playing, processNumber);
}

fn processNumber(env: node.Env, process: u32) node.Value {
    return node.number(env, @floatFromInt(process));
}

fn listen(env: node.Env, info: node.Info) callconv(.c) node.Value {
    stop(null);
    if (!system.canHear()) return node.boolean(env, false);
    node.listen(env, info);
    const is_listening = system.start(&hearer);
    if (!is_listening) stop(null);
    return node.boolean(env, is_listening);
}

fn unlisten(_: node.Env, _: node.Info) callconv(.c) node.Value {
    stop(null);
    return null;
}

fn stop(_: ?*anyopaque) callconv(.c) void {
    node.unlisten();
    system.stop();
}

export fn napi_register_module_v1(env: node.Env, exports: node.Value) node.Value {
    if (!node.load()) return exports;
    node.addTo(env, exports, "canHear", canHear);
    node.addTo(env, exports, "players", players);
    node.addTo(env, exports, "listen", listen);
    node.addTo(env, exports, "unlisten", unlisten);
    node.atTheEnd(env, stop);
    return exports;
}
