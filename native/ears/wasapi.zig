//! The sound of Windows, as much of it as windows.zig needs. Its objects are COM's: each begins with a pointer to a table
//! of functions, in an order that never changes.
const std = @import("std");
const Understanding = @import("understanding.zig").Understanding;

const Guid = extern struct {
    a: u32,
    b: u16,
    c: u16,
    d: [8]u8,

    /// As it is written everywhere: "a95664d2-9614-4f35-a746-de8db63617e6".
    fn of(comptime name: *const [36]u8) Guid {
        const digits = name[0..8] ++ name[9..13] ++ name[14..18] ++ name[19..23] ++ name[24..36];
        var bytes: [16]u8 = undefined;
        _ = std.fmt.hexToBytes(&bytes, digits) catch unreachable;
        return .{ .a = std.mem.readInt(u32, bytes[0..4], .big), .b = std.mem.readInt(u16, bytes[4..6], .big), .c = std.mem.readInt(u16, bytes[6..8], .big), .d = bytes[8..16].* };
    }
};

const Result = i32;
const Any = ?*anyopaque;
/// One that nobody here calls. It only has its place in the table.
const Unused = *const anyopaque;

extern "ole32" fn CoInitializeEx(Any, u32) callconv(.winapi) Result;
extern "ole32" fn CoUninitialize() callconv(.winapi) void;
extern "ole32" fn CoCreateInstance(*const Guid, Any, u32, *const Guid, *Any) callconv(.winapi) Result;
extern "ole32" fn CoTaskMemFree(Any) callconv(.winapi) void;

/// Everything that can be made, in this process or another.
const ANYWHERE = 0x17;

/// COM, for as long as a thread uses it. One that has it in another way already may use that.
pub const Com = struct {
    is_ours: bool,

    pub fn init() Com {
        const FROM_ANY_THREAD = 0;
        return .{ .is_ours = CoInitializeEx(null, FROM_ANY_THREAD) >= 0 };
    }

    pub fn deinit(self: Com) void {
        if (self.is_ours) CoUninitialize();
    }
};

/// What every object can do.
const Basics = extern struct {
    query: *const fn (*anyopaque, *const Guid, *Any) callconv(.winapi) Result,
    keep: Unused,
    release: *const fn (*anyopaque) callconv(.winapi) u32,
};

/// What came of a call that gives an object, or null when it went wrong.
fn given(comptime T: type, result: Result, object: Any) ?*T {
    return if (result >= 0) @ptrCast(@alignCast(object)) else null;
}

const Devices = extern struct {
    table: *const extern struct {
        basics: Basics,
        all: Unused,
        default: *const fn (*Devices, flow: u32, role: u32, *Any) callconv(.winapi) Result,
    },
};

/// Where Windows plays what has no place of its own. None on a computer without any sound.
pub fn loudspeaker() ?*Device {
    const PLAYS = 0;
    const FOR_EVERYTHING = 0;
    const kind = comptime Guid.of("bcde0395-e52f-467c-8e3d-c4579291692e");
    const wanted = comptime Guid.of("a95664d2-9614-4f35-a746-de8db63617e6");
    var object: Any = null;
    const devices = given(Devices, CoCreateInstance(&kind, null, ANYWHERE, &wanted, &object), object) orelse return null;
    defer _ = devices.table.basics.release(devices);
    var found: Any = null;
    return given(Device, devices.table.default(devices, PLAYS, FOR_EVERYTHING, &found), found);
}

pub const Device = extern struct {
    table: *const extern struct {
        basics: Basics,
        activate: *const fn (*Device, *const Guid, u32, Any, *Any) callconv(.winapi) Result,
        properties: Unused,
        id: *const fn (*Device, *?[*:0]u16) callconv(.winapi) Result,
    },

    pub fn release(self: *Device) void {
        _ = self.table.basics.release(self);
    }

    fn activate(self: *Device, comptime T: type, comptime name: *const [36]u8) ?*T {
        const wanted = comptime Guid.of(name);
        var object: Any = null;
        return given(T, self.table.activate(self, &wanted, ANYWHERE, null, &object), object);
    }

    /// Who plays on it, or did.
    pub fn sessions(self: *Device) ?*Sessions {
        const manager = self.activate(Manager, "77aa99a0-1bd6-484f-8bc7-2c654c9a9b6f") orelse return null;
        defer _ = manager.table.basics.release(manager);
        var object: Any = null;
        return given(Sessions, manager.table.sessions(manager, &object), object);
    }

    pub fn isLoudspeaker(self: *Device) bool {
        const now = loudspeaker() orelse return false;
        defer now.release();
        var ours: ?[*:0]u16 = null;
        var its: ?[*:0]u16 = null;
        defer CoTaskMemFree(ours);
        defer CoTaskMemFree(its);
        if (self.table.id(self, &ours) < 0 or now.table.id(now, &its) < 0) return false;
        return std.mem.eql(u16, std.mem.span(ours.?), std.mem.span(its.?));
    }
};

const Manager = extern struct {
    table: *const extern struct {
        basics: Basics,
        control: Unused,
        volume: Unused,
        sessions: *const fn (*Manager, *Any) callconv(.winapi) Result,
    },
};

pub const Sessions = extern struct {
    table: *const extern struct {
        basics: Basics,
        count: *const fn (*Sessions, *i32) callconv(.winapi) Result,
        at: *const fn (*Sessions, i32, *Any) callconv(.winapi) Result,
    },

    pub fn release(self: *Sessions) void {
        _ = self.table.basics.release(self);
    }

    pub fn count(self: *Sessions) usize {
        var number: i32 = 0;
        return if (self.table.count(self, &number) >= 0) @intCast(number) else 0;
    }

    pub fn at(self: *Sessions, i: usize) ?*Session {
        const wanted = comptime Guid.of("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d");
        var object: Any = null;
        const plain = given(Plain, self.table.at(self, @intCast(i), &object), object) orelse return null;
        defer _ = plain.table.release(plain);
        var session: Any = null;
        return given(Session, plain.table.query(plain, &wanted, &session), session);
    }

    const Plain = extern struct { table: *const Basics };
};

/// What one process plays.
pub const Session = extern struct {
    table: *const extern struct {
        basics: Basics,
        state: *const fn (*Session, *i32) callconv(.winapi) Result,
        names: [8]Unused,
        id: Unused,
        own_id: Unused,
        process: *const fn (*Session, *u32) callconv(.winapi) Result,
    },

    pub fn release(self: *Session) void {
        _ = self.table.basics.release(self);
    }

    pub fn isActive(self: *Session) bool {
        const ACTIVE = 1;
        var state: i32 = 0;
        return self.table.state(self, &state) >= 0 and state == ACTIVE;
    }

    pub fn process(self: *Session) ?u32 {
        var id: u32 = 0;
        return if (self.table.process(self, &id) >= 0) id else null;
    }
};

/// How Windows mixes everything, before it goes to the loudspeaker.
const Format = struct {
    channels: usize,
    rate: f64,

    const FLOAT = 3;
    const EXTENDED = 0xfffe;

    /// Null when it is none of 32-bit floats. Windows always mixes those, and anything else would be taken for noise.
    fn read(bytes: [*]const u8) ?Format {
        const kind = std.mem.readInt(u16, bytes[0..2], .little);
        // The extended kind says it again, in the first part of a name.
        const is_float = kind == FLOAT or (kind == EXTENDED and std.mem.readInt(u32, bytes[24..28], .little) == FLOAT);
        const channels = std.mem.readInt(u16, bytes[2..4], .little);
        const bits = std.mem.readInt(u16, bytes[14..16], .little);
        if (!is_float or bits != 32 or channels == 0) return null;
        return .{ .channels = channels, .rate = @floatFromInt(std.mem.readInt(u32, bytes[4..8], .little)) };
    }
};

const Client = extern struct {
    table: *const extern struct {
        basics: Basics,
        initialize: *const fn (*Client, sharing: u32, flags: u32, keeps: i64, period: i64, format: [*]const u8, session: ?*const Guid) callconv(.winapi) Result,
        size: Unused,
        latency: Unused,
        padding: Unused,
        supports: Unused,
        format: *const fn (*Client, *?[*]u8) callconv(.winapi) Result,
        periods: Unused,
        start: *const fn (*Client) callconv(.winapi) Result,
        stop: *const fn (*Client) callconv(.winapi) Result,
        reset: Unused,
        event: Unused,
        service: *const fn (*Client, *const Guid, *Any) callconv(.winapi) Result,
    },

    /// Asks for all that is played, and begins.
    fn begin(self: *Client) ?Format {
        const SHARED = 0;
        const WHAT_IS_PLAYED = 0x20000;
        // In 100 ns: it keeps a fifth of a second for us, much more than passes between two looks.
        const KEEPS = 2_000_000;
        var bytes: ?[*]u8 = null;
        if (self.table.format(self, &bytes) < 0) return null;
        defer CoTaskMemFree(bytes);
        const format = Format.read(bytes.?) orelse return null;
        return if (self.table.initialize(self, SHARED, WHAT_IS_PLAYED, KEEPS, 0, bytes.?, null) >= 0) format else null;
    }
};

const Packets = extern struct {
    table: *const extern struct {
        basics: Basics,
        get: *const fn (*Packets, *?[*]const f32, count: *u32, flags: *u32, position: ?*u64, time: ?*u64) callconv(.winapi) Result,
        done: *const fn (*Packets, count: u32) callconv(.winapi) Result,
        next: *const fn (*Packets, *u32) callconv(.winapi) Result,
    },
};

/// What one device plays, from now on.
pub const Recording = struct {
    client: *Client,
    packets: *Packets,
    format: Format,

    pub fn open(device: *Device) ?Recording {
        const client = device.activate(Client, "1cb9ad4c-dbfa-4c32-b178-c2f568a703b2") orelse return null;
        return begun(client) orelse {
            _ = client.table.basics.release(client);
            return null;
        };
    }

    fn begun(client: *Client) ?Recording {
        const format = client.begin() orelse return null;
        const wanted = comptime Guid.of("c8adbd64-e71e-48a0-a4de-185c395cd317");
        var object: Any = null;
        const packets = given(Packets, client.table.service(client, &wanted, &object), object) orelse return null;
        if (client.table.start(client) >= 0) return .{ .client = client, .packets = packets, .format = format };
        _ = packets.table.basics.release(packets);
        return null;
    }

    pub fn close(self: Recording) void {
        _ = self.client.table.stop(self.client);
        _ = self.packets.table.basics.release(self.packets);
        _ = self.client.table.basics.release(self.client);
    }

    /// Hears what has come since the last time. False when nothing has.
    pub fn read(self: Recording, understanding: *Understanding) error{DeviceIsGone}!bool {
        const SILENT = 2;
        var heard = false;
        while (true) {
            var waiting: u32 = 0;
            if (self.packets.table.next(self.packets, &waiting) < 0) return error.DeviceIsGone;
            if (waiting == 0) return heard;
            var data: ?[*]const f32 = null;
            var count: u32 = 0;
            var flags: u32 = 0;
            if (self.packets.table.get(self.packets, &data, &count, &flags, null, null) < 0) return error.DeviceIsGone;
            self.mix(if (flags & SILENT != 0) null else data, count, understanding);
            _ = self.packets.table.done(self.packets, count);
            heard = true;
        }
    }

    /// All of the loudspeakers in two. Null is silence.
    fn mix(self: Recording, data: ?[*]const f32, count: u32, understanding: *Understanding) void {
        const channels = self.format.channels;
        const samples = data orelse {
            for (0..count) |_| understanding.hear(0, 0);
            return;
        };
        for (0..count) |i| {
            const at = samples + i * channels;
            // In a film with more loudspeakers than two, the third one stands in the middle, and is where they talk.
            const middle = if (channels >= 6) at[2] * 0.7 else 0;
            understanding.hear(at[0] + middle, at[if (channels > 1) 1 else 0] + middle);
        }
    }
};
