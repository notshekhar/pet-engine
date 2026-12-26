//! The same sound with fewer samples a second.
const std = @import("std");
const Memory = @import("spectrum.zig").Memory;

/// To each side it takes in so many swings of the highest note that is left.
const CROSSINGS = 12.0;
/// How many places there are between two samples.
const BETWEEN = 128;
/// Notes higher than this part of what can be told do not come through. Otherwise they would come back as low ones.
const KEEPS = 0.94;

pub const Resampler = struct {
    /// So many samples of the old sound are one of the new.
    every: f64,
    memory: Memory,
    weights: []f32,
    /// Until the next one, in samples of the old sound.
    until: f64 = 0,

    pub fn init(gpa: std.mem.Allocator, from: f64, to: f64) !Resampler {
        const every = from / to;
        const reach: usize = @intFromFloat(@ceil(CROSSINGS * @max(1, every)));
        const weights = try gpa.alloc(f32, BETWEEN * 2 * reach);
        for (0..BETWEEN) |place| weigh(weights[place * 2 * reach ..][0 .. 2 * reach], @as(f64, @floatFromInt(place)) / BETWEEN, @min(1, to / from) * KEEPS);
        return .{ .every = every, .memory = try .init(gpa, 2 * reach), .weights = weights };
    }

    pub fn deinit(self: Resampler, gpa: std.mem.Allocator) void {
        self.memory.deinit(gpa);
        gpa.free(self.weights);
    }

    /// After each one, ask `next` until it has no more.
    pub fn hear(self: *Resampler, sample: f32) void {
        self.memory.hear(sample);
        self.until -= 1;
    }

    pub fn next(self: *Resampler) ?f32 {
        if (self.until >= 0) return null;
        // It lies between two samples in the middle of what is remembered.
        const place: usize = @intFromFloat((1 + self.until) * BETWEEN);
        self.until += self.every;
        const length = self.memory.last.len;
        const weights = self.weights[@min(place, BETWEEN - 1) * length ..][0..length];
        const older, const newer = self.memory.halves();
        return sumOf(older, weights[0..older.len]) + sumOf(newer, weights[older.len..]);
    }

    fn weigh(weights: []f32, place: f64, highest: f64) void {
        const reach = @as(f64, @floatFromInt(weights.len)) / 2;
        var all: f64 = 0;
        for (weights, 0..) |*weight, i| {
            const away = @as(f64, @floatFromInt(i)) - reach + 1 - place;
            const turn = std.math.pi * away * highest;
            const wave = if (away == 0) 1 else @sin(turn) / turn;
            weight.* = @floatCast(wave * (0.5 + 0.5 * @cos(std.math.pi * @min(1, @abs(away) / reach))));
            all += weight.*;
        }
        for (weights) |*weight| weight.* = @floatCast(weight.* / all);
    }

    fn sumOf(samples: []const f32, weights: []const f32) f32 {
        var sum: f32 = 0;
        for (samples, weights) |sample, weight| sum += sample * weight;
        return sum;
    }
};
