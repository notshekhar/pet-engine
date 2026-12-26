//! Which notes there are in a sound right now, and how loud each is.
const std = @import("std");

const Allocator = std.mem.Allocator;
const Wave = std.math.Complex(f32);

/// Takes a piece of sound apart into waves. Its length is a power of two.
pub const Fourier = struct {
    turns: []Wave,
    waves: []Wave,

    pub fn init(gpa: Allocator, size: usize) !Fourier {
        std.debug.assert(std.math.isPowerOfTwo(size));
        const turns = try gpa.alloc(Wave, size / 2);
        for (turns, 0..) |*turn, i| {
            const angle = -2 * std.math.pi * @as(f64, @floatFromInt(i)) / @as(f64, @floatFromInt(size));
            turn.* = .init(@floatCast(@cos(angle)), @floatCast(@sin(angle)));
        }
        return .{ .turns = turns, .waves = try gpa.alloc(Wave, size) };
    }

    pub fn deinit(self: Fourier, gpa: Allocator) void {
        gpa.free(self.turns);
        gpa.free(self.waves);
    }

    /// `part` is as long as this is. The first half of what comes back counts: wave i goes round i times in it.
    pub fn apart(self: Fourier, part: []const f32) []const Wave {
        const waves = self.waves;
        var mirrored: usize = 0;
        for (part) |sample| {
            waves[mirrored] = .init(sample, 0);
            var bit = waves.len >> 1;
            while (bit != 0) : (bit >>= 1) {
                mirrored ^= bit;
                if (mirrored & bit != 0) break;
            }
        }
        var half: usize = 1;
        while (half < waves.len) : (half *= 2) {
            const every = waves.len / 2 / half;
            var start: usize = 0;
            while (start < waves.len) : (start += 2 * half)
                for (waves[start..][0..half], waves[start + half ..][0..half], 0..) |*one, *other, i| cross(one, other, self.turns[i * every]);
        }
        return waves[0 .. waves.len / 2];
    }

    fn cross(one: *Wave, other: *Wave, turn: Wave) void {
        const turned = other.mul(turn);
        other.* = one.sub(turned);
        one.* = one.add(turned);
    }
};

/// Remembers the last so many samples, and gives them back with the oldest first.
pub const Memory = struct {
    last: []f32,
    at: usize = 0,

    pub fn init(gpa: Allocator, length: usize) !Memory {
        const last = try gpa.alloc(f32, length);
        @memset(last, 0);
        return .{ .last = last };
    }

    pub fn deinit(self: Memory, gpa: Allocator) void {
        gpa.free(self.last);
    }

    pub fn hear(self: *Memory, sample: f32) void {
        self.last[self.at] = sample;
        self.at = (self.at + 1) % self.last.len;
    }

    /// The oldest ones, and those after them.
    pub fn halves(self: Memory) [2][]const f32 {
        return .{ self.last[self.at..], self.last[0..self.at] };
    }

    pub fn copy(self: Memory, to: []f32) void {
        const older, const newer = self.halves();
        @memcpy(to[0..older.len], older);
        @memcpy(to[older.len..], newer);
    }
};

/// How strong each wave is in the last moments of a sound.
pub const Spectrum = struct {
    fourier: Fourier,
    memory: Memory,
    window: []f32,
    part: []f32,
    power: []f32,
    /// Wave i is one of i times this many Hz.
    step: f64,

    pub fn init(gpa: Allocator, rate: f64, seconds: f64) !Spectrum {
        const size = @as(usize, 1) << @intFromFloat(@round(@log2(rate * seconds)));
        const window = try gpa.alloc(f32, size);
        // As strong altogether as no window at all. Twice: a wave is in both halves, and only one of them is looked at.
        for (window, 0..) |*counts, i| counts.* = @floatCast(2 * @sqrt(2.0 / 3.0) * (1 - @cos(2 * std.math.pi * @as(f64, @floatFromInt(i)) / @as(f64, @floatFromInt(size)))));
        return .{
            .fourier = try .init(gpa, size),
            .memory = try .init(gpa, size),
            .window = window,
            .part = try gpa.alloc(f32, size),
            .power = try gpa.alloc(f32, size / 2),
            .step = rate / @as(f64, @floatFromInt(size)),
        };
    }

    pub fn deinit(self: Spectrum, gpa: Allocator) void {
        self.fourier.deinit(gpa);
        self.memory.deinit(gpa);
        for ([_][]f32{ self.window, self.part, self.power }) |numbers| gpa.free(numbers);
    }

    pub fn waves(self: Spectrum) []const f32 {
        self.memory.copy(self.part);
        for (self.part, self.window) |*sample, counts| sample.* *= counts;
        const size: f32 = @floatFromInt(self.part.len);
        for (self.power, self.fourier.apart(self.part)) |*power, wave| power.* = wave.squaredMagnitude() / (size * size);
        return self.power;
    }
};
