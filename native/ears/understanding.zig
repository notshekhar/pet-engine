//! Understands a sound: how loud it is (moments.zig), and what it is (recogniser.zig). It is given what the computer plays.
//! Everything here is plain arithmetic, and the same on every computer.
//!
//! Nothing is kept or sent anywhere: a second of sound is looked at and forgotten.
const std = @import("std");
const moments = @import("moments.zig");
const recogniser = @import("recogniser.zig");
const Memory = @import("spectrum.zig").Memory;
const Resampler = @import("resampler.zig").Resampler;

pub const Moment = moments.Moment;

pub const Label = struct {
    name: []const u8,
    /// From 0 to 1.
    sure: f32,

    fn isSurer(_: void, one: Label, other: Label) bool {
        return one.sure > other.sure;
    }
};

/// Who wants to know. The labels are only there while they are told, the surest first.
pub const Tells = struct {
    moment: *const fn (Moment) void,
    labels: *const fn ([]const Label) void,
};

/// Whoever listens for the computer needs these.
pub const Hearer = struct {
    /// Makes sense of sound with so many samples a second.
    understand: *const fn (f64) ?Understanding,
    /// It has started, and then it could not listen.
    failed: *const fn () void,
};

/// It is asked twice each time, about the older and the newer half of so many samples: 1.4 s.
const LATER = recogniser.RATE * 45 / 100;
const REMEMBERS = recogniser.LOOKS_AT + LATER;
const ASKS_EVERY = recogniser.RATE * 3 / 4;
/// Less sure than this is a guess.
const LEAST_SURE = 0.15;

pub const Understanding = struct {
    gpa: std.mem.Allocator,
    tells: Tells,
    moments: moments.Moments,
    resampler: Resampler,
    recogniser: recogniser.Recogniser,
    memory: Memory,
    /// Until it asks again, and until what was heard is over, in samples.
    asks_in: usize = ASKS_EVERY,
    heard_for: usize = 0,

    /// `rate`: samples a second. `learned`: recogniser.bin.
    pub fn init(gpa: std.mem.Allocator, rate: f64, learned: []const u8, tells: Tells) !Understanding {
        return .{
            .gpa = gpa,
            .tells = tells,
            .moments = try .init(gpa, rate),
            .resampler = try .init(gpa, rate, recogniser.RATE),
            .recogniser = try .init(gpa, learned),
            .memory = try .init(gpa, REMEMBERS),
        };
    }

    pub fn deinit(self: Understanding) void {
        self.moments.deinit(self.gpa);
        self.resampler.deinit(self.gpa);
        self.recogniser.deinit();
        self.memory.deinit(self.gpa);
    }

    pub fn hear(self: *Understanding, left: f32, right: f32) void {
        if (self.moments.hear(left, right)) |moment| {
            // What follows a sound still belongs to it.
            if (moment.isHeard()) self.heard_for = REMEMBERS;
            self.tells.moment(moment);
        }
        self.resampler.hear((left + right) / 2);
        while (self.resampler.next()) |sample| self.remember(sample);
    }

    fn remember(self: *Understanding, sample: f32) void {
        self.memory.hear(sample);
        self.heard_for -|= 1;
        self.asks_in -= 1;
        if (self.asks_in > 0) return;
        self.asks_in = ASKS_EVERY;
        // Silence costs nothing. Without the memory to think about it, it does not.
        if (self.heard_for > 0) self.ask() catch {};
    }

    fn ask(self: *Understanding) !void {
        const names = self.recogniser.names;
        const sound = try self.gpa.alloc(f32, REMEMBERS + 2 * names.len);
        defer self.gpa.free(sound);
        const older = sound[REMEMBERS..][0..names.len];
        const newer = sound[REMEMBERS + names.len ..];
        self.memory.copy(sound[0..REMEMBERS]);
        try self.recogniser.hear(sound[0..recogniser.LOOKS_AT], older);
        try self.recogniser.hear(sound[LATER..REMEMBERS], newer);

        const labels = try self.gpa.alloc(Label, names.len);
        defer self.gpa.free(labels);
        var count: usize = 0;
        for (names, older, newer) |name, one, other| {
            if (@max(one, other) < LEAST_SURE) continue;
            labels[count] = .{ .name = name, .sure = @max(one, other) };
            count += 1;
        }
        std.mem.sort(Label, labels[0..count], {}, Label.isSurer);
        self.tells.labels(labels[0..count]);
    }
};
