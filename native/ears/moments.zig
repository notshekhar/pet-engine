//! How loud a sound is from moment to moment, from which side it comes, and which notes are in it.
const std = @import("std");
const Spectrum = @import("spectrum.zig").Spectrum;

/// From the lowest notes to the highest there are so many bands, each as wide to the ear as the others.
pub const BANDS = 40;
const LOWEST = 30.0;
const HIGHEST = 10500.0;

/// One moment of sound. Loudness is in dB: 0 is as loud as can be, -90 is silence.
pub const Moment = struct {
    loud: f64,
    /// From -1, all of it left, to 1, all of it right.
    side: f64,
    /// Only the low notes.
    low: f64,
    /// How loud each band is, the lowest first. Where a note begins some of them jump: that is how a beat is found.
    bands: [BANDS]f64,

    /// Quieter than this nobody would hear it, and there is nothing to understand.
    pub fn isHeard(self: Moment) bool {
        return self.loud > -60;
    }
};

pub const PER_SECOND = 50;
const SILENCE = -90.0;
/// In seconds: how much of the sound its waves are taken from. Shorter, and low notes are not told apart; longer, and a drum is smeared.
const WAVES = 0.046;
/// Low notes end here, in Hz.
const LOW_NOTES = 150.0;

fn decibels(power: f64) f64 {
    return if (power > 1e-9) 10 * @log10(power) else SILENCE;
}

pub const Moments = struct {
    length: u32,
    follows: f64,
    spectrum: Spectrum,
    left: f64 = 0,
    right: f64 = 0,
    low: f64 = 0,
    low_now: f64 = 0,
    count: u32 = 0,

    pub fn init(gpa: std.mem.Allocator, rate: f64) !Moments {
        return .{
            .length = @intFromFloat(rate / PER_SECOND),
            .follows = 1 - @exp(-2 * std.math.pi * LOW_NOTES / rate),
            .spectrum = try .init(gpa, rate, WAVES),
        };
    }

    pub fn deinit(self: Moments, gpa: std.mem.Allocator) void {
        self.spectrum.deinit(gpa);
    }

    /// The moment that is over with this sample, if one is.
    pub fn hear(self: *Moments, left: f64, right: f64) ?Moment {
        const both = (left + right) / 2;
        self.left += left * left;
        self.right += right * right;
        self.low_now += self.follows * (both - self.low_now);
        self.low += self.low_now * self.low_now;
        self.spectrum.memory.hear(@floatCast(both));
        self.count += 1;
        return if (self.count == self.length) self.finish() else null;
    }

    fn finish(self: *Moments) Moment {
        const both = self.left + self.right;
        const count: f64 = @floatFromInt(self.count);
        defer {
            self.left = 0;
            self.right = 0;
            self.low = 0;
            self.count = 0;
        }
        return .{
            .loud = decibels(both / 2 / count),
            .side = if (both > 0) (self.right - self.left) / both else 0,
            .low = decibels(self.low / count),
            .bands = self.loudBands(),
        };
    }

    fn loudBands(self: Moments) [BANDS]f64 {
        const waves = self.spectrum.waves();
        var bands: [BANDS]f64 = undefined;
        for (&bands, 0..) |*band, i| {
            // The lowest bands are narrower than what can be told apart: each has one wave at least.
            const from = @min(self.edge(i), waves.len - 1);
            const to = std.math.clamp(self.edge(i + 1), from + 1, waves.len);
            var power: f64 = 0;
            for (waves[from..to]) |wave| power += wave;
            band.* = decibels(power);
        }
        return bands;
    }

    fn edge(self: Moments, band: usize) usize {
        const part = @as(f64, @floatFromInt(band)) / BANDS;
        return @intFromFloat(@round(LOWEST * std.math.pow(f64, HIGHEST / LOWEST, part) / self.spectrum.step));
    }
};
