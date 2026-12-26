//! Tells what a sound is: YAMNet, a small network that Google trained on two million clips and gave away (Apache License
//! 2.0, https://ai.google.dev/edge/mediapipe/solutions/audio/audio_classifier). What it has learned is in recogniser.bin,
//! which scripts/pack-recogniser.ts made. Here is only the arithmetic: no library is needed for so little.
const std = @import("std");
const Fourier = @import("spectrum.zig").Fourier;

const Allocator = std.mem.Allocator;

/// Samples a second that it was trained on.
pub const RATE = 16000;
/// It looks at so many short pieces of a sound at once: 96 of them are 0.96 s. Each is taken from 25 ms, 10 ms after the last.
const PIECES = 96;
const PIECE = 400;
const PIECE_EVERY = 160;
/// So many samples it is given.
pub const LOOKS_AT = (PIECES - 1) * PIECE_EVERY + PIECE;
/// And at so many heights in each, evenly spaced to the ear.
const HEIGHTS = 64;
const LOWEST = heightOf(125);
const HIGHEST = heightOf(7500);
const WAVES = 512;

/// What each layer of it looks for: `step` 2 halves the picture. The first one looks at everything at once, the others at
/// each thing by itself and then at how these go together.
const Layer = struct { step: usize = 1, finds: usize };
const FIRST_FINDS = 32;
const LAYERS = [_]Layer{
    .{ .finds = 64 },             .{ .step = 2, .finds = 128 }, .{ .finds = 128 },
    .{ .step = 2, .finds = 256 }, .{ .finds = 256 },            .{ .step = 2, .finds = 512 },
    .{ .finds = 512 },            .{ .finds = 512 },            .{ .finds = 512 },
    .{ .finds = 512 },            .{ .finds = 512 },            .{ .step = 2, .finds = 1024 },
    .{ .finds = 1024 },
};

fn heightOf(hz: f64) f64 {
    return 1127 * @log(1 + hz / 700);
}

/// `finds` numbers for each point of a picture.
const Picture = struct {
    high: usize,
    wide: usize,
    finds: usize,
    at: []f32,

    fn init(gpa: Allocator, high: usize, wide: usize, finds: usize) !Picture {
        return .{ .high = high, .wide = wide, .finds = finds, .at = try gpa.alloc(f32, high * wide * finds) };
    }

    /// Every point has what each thing begins with.
    fn begun(gpa: Allocator, high: usize, wide: usize, begins: []const f32) !Picture {
        const picture = try init(gpa, high, wide, begins.len);
        for (0..high * wide) |i| @memcpy(picture.at[i * begins.len ..][0..begins.len], begins);
        return picture;
    }

    fn point(self: Picture, y: usize, x: usize) []f32 {
        return self.at[(y * self.wide + x) * self.finds ..][0..self.finds];
    }

    /// It was trained with nothing under 0 or over 6.
    fn bounded(self: Picture) Picture {
        for (self.at) |*value| value.* = std.math.clamp(value.*, 0, 6);
        return self;
    }
};

/// The 9 points round each point of a picture that are in it.
const Round = struct {
    in: Picture,
    step: usize,
    up: usize,
    left: usize,

    fn init(in: Picture, step: usize) Round {
        return .{ .in = in, .step = step, .up = over(in.high, step), .left = over(in.wide, step) };
    }

    /// So far over the edge of a picture a look at 3 points begins.
    fn over(size: usize, step: usize) usize {
        return (((size + step - 1) / step - 1) * step + 3 -| size) / 2;
    }

    fn at(self: Round, y: usize, x: usize, k: usize) ?[]const f32 {
        const from_y = y * self.step + k / 3;
        const from_x = x * self.step + k % 3;
        if (from_y < self.up or from_x < self.left or from_y - self.up >= self.in.high or from_x - self.left >= self.in.wide) return null;
        return self.in.point(from_y - self.up, from_x - self.left);
    }
};

/// One step of the network: for each thing it finds, how much each number counts, and where it begins.
const Weights = struct {
    counts: []f32,
    begins: []f32,

    fn deinit(self: Weights, gpa: Allocator) void {
        gpa.free(self.counts);
        gpa.free(self.begins);
    }

    /// The first step: how the picture itself goes together round each point.
    fn convolved(self: Weights, gpa: Allocator, in: Picture) !Picture {
        const out: Picture = try .begun(gpa, (in.high + 1) / 2, (in.wide + 1) / 2, self.begins);
        const round: Round = .init(in, 2);
        for (0..out.high) |y| for (0..out.wide) |x| for (0..9) |k| {
            const from = round.at(y, x, k) orelse continue;
            add(out.point(y, x), self.counts[k * out.finds ..][0..out.finds], from[0]);
        };
        return out.bounded();
    }

    fn eachByItself(self: Weights, gpa: Allocator, in: Picture, step: usize) !Picture {
        const out: Picture = try .begun(gpa, (in.high + step - 1) / step, (in.wide + step - 1) / step, self.begins);
        const round: Round = .init(in, step);
        for (0..out.high) |y| for (0..out.wide) |x| for (0..9) |k| {
            const from = round.at(y, x, k) orelse continue;
            addEach(out.point(y, x), self.counts[k * out.finds ..][0..out.finds], from);
        };
        return out.bounded();
    }

    fn together(self: Weights, gpa: Allocator, in: Picture) !Picture {
        const out: Picture = try .begun(gpa, in.high, in.wide, self.begins);
        for (0..in.high) |y| for (0..in.wide) |x| self.combine(out.point(y, x), in.point(y, x));
        return out.bounded();
    }

    fn combine(self: Weights, to: []f32, from: []const f32) void {
        // About half of them are nothing.
        for (from, 0..) |value, i| if (value != 0) add(to, self.counts[i * to.len ..][0..to.len], value);
    }
};

/// So many numbers at once.
const Lane = @Vector(16, f32);
const LANE = @typeInfo(Lane).vector.len;

// Nearly all of the time is spent in these two.
fn add(to: []f32, counts: []const f32, by: f32) void {
    const all: Lane = @splat(by);
    var i: usize = 0;
    while (i + LANE <= to.len) : (i += LANE) addLane(to[i..][0..LANE], counts[i..][0..LANE].*, all);
    for (to[i..], counts[i..]) |*sum, count| sum.* += count * by;
}
fn addEach(to: []f32, counts: []const f32, by: []const f32) void {
    var i: usize = 0;
    while (i + LANE <= to.len) : (i += LANE) addLane(to[i..][0..LANE], counts[i..][0..LANE].*, by[i..][0..LANE].*);
    for (to[i..], counts[i..], by[i..]) |*sum, count, value| sum.* += count * value;
}
inline fn addLane(to: *[LANE]f32, counts: Lane, by: Lane) void {
    // A chip that can multiply and add in one step may do so.
    @setFloatMode(.optimized);
    to.* = @as(Lane, to.*) + counts * by;
}

/// Reads recogniser.bin from its beginning to its end.
const Reader = struct {
    rest: []const u8,

    fn take(self: *Reader, length: usize) []const u8 {
        defer self.rest = self.rest[length..];
        return self.rest[0..length];
    }

    fn floats(self: *Reader, gpa: Allocator, count: usize) ![]f32 {
        const numbers = try gpa.alloc(f32, count);
        for (numbers) |*number| number.* = @bitCast(std.mem.readInt(u32, self.take(4)[0..4], .little));
        return numbers;
    }

    fn names(self: *Reader, gpa: Allocator) ![]const []const u8 {
        const text = self.take(std.mem.readInt(u32, self.take(4)[0..4], .little));
        var found: std.ArrayList([]const u8) = .empty;
        var words = std.mem.tokenizeScalar(u8, text, ' ');
        while (words.next()) |name| try found.append(gpa, name);
        return found.toOwnedSlice(gpa);
    }

    /// They are kept as whole numbers from -127 to 127, with one scale for each thing it finds. That is a quarter of the
    /// size, and no worse.
    fn weights(self: *Reader, gpa: Allocator, from: usize, finds: usize) !Weights {
        const scales = try self.floats(gpa, finds);
        defer gpa.free(scales);
        const begins = try self.floats(gpa, finds);
        const counts = try gpa.alloc(f32, from * finds);
        // The next numbers begin at a multiple of 4.
        const whole = self.take(std.mem.alignForward(usize, counts.len, 4));
        for (counts, whole[0..counts.len], 0..) |*count, byte, i| count.* = @as(f32, @floatFromInt(@as(i8, @bitCast(byte)))) * scales[i % finds];
        return .{ .counts = counts, .begins = begins };
    }
};

pub const Recogniser = struct {
    gpa: Allocator,
    /// For the pictures of one look, which are as big each time.
    scratch: std.heap.ArenaAllocator,
    fourier: Fourier,
    /// What it can tell apart.
    names: []const []const u8,
    first: Weights,
    each: [LAYERS.len]Weights,
    together: [LAYERS.len]Weights,
    last: Weights,

    /// `learned` is recogniser.bin, and has to stay.
    pub fn init(gpa: Allocator, learned: []const u8) !Recogniser {
        var reader: Reader = .{ .rest = learned };
        var self: Recogniser = undefined;
        self.gpa = gpa;
        self.scratch = .init(gpa);
        self.fourier = try .init(gpa, WAVES);
        self.names = try reader.names(gpa);
        self.first = try reader.weights(gpa, 9, FIRST_FINDS);
        var before: usize = FIRST_FINDS;
        for (LAYERS, &self.each, &self.together) |layer, *each, *together| {
            each.* = try reader.weights(gpa, 9, before);
            together.* = try reader.weights(gpa, before, layer.finds);
            before = layer.finds;
        }
        self.last = try reader.weights(gpa, before, self.names.len);
        return self;
    }

    pub fn deinit(self: Recogniser) void {
        self.scratch.deinit();
        self.fourier.deinit(self.gpa);
        self.gpa.free(self.names);
        for ([_]Weights{ self.first, self.last } ++ self.each ++ self.together) |weights| weights.deinit(self.gpa);
    }

    /// How sure it is of each of `names`, from 0 to 1. `sound` has `LOOKS_AT` samples, `RATE` of them a second.
    pub fn hear(self: *Recogniser, sound: []const f32, sure: []f32) !void {
        _ = self.scratch.reset(.retain_capacity);
        const gpa = self.scratch.allocator();
        var picture = try self.first.convolved(gpa, try self.drawn(gpa, sound));
        for (LAYERS, self.each, self.together) |layer, each, together| picture = try together.together(gpa, try each.eachByItself(gpa, picture, layer.step));
        const all = try gpa.alloc(f32, picture.finds);
        @memset(all, 0);
        const points = picture.high * picture.wide;
        for (0..points) |i| add(all, picture.at[i * picture.finds ..][0..picture.finds], 1 / @as(f32, @floatFromInt(points)));
        @memcpy(sure, self.last.begins);
        self.last.combine(sure, all);
        for (sure) |*one| one.* = 1 / (1 + @exp(-one.*));
    }

    /// What it looks at: when goes down, how high goes to the right, and how strong is a logarithm, as it is to the ear.
    fn drawn(self: Recogniser, gpa: Allocator, sound: []const f32) !Picture {
        const picture: Picture = try .init(gpa, PIECES, HEIGHTS, 1);
        for (0..PIECES) |piece| {
            var part: [WAVES]f32 = @splat(0);
            for (part[0..PIECE], sound[piece * PIECE_EVERY ..][0..PIECE], WINDOW) |*to, sample, counts| to.* = sample * counts;
            const waves = self.fourier.apart(&part);
            var heights: [HEIGHTS]f64 = @splat(0.001);
            for (waves[1..], 1..) |wave, i| spread(wave.magnitude(), heightOf(@as(f64, @floatFromInt(i)) * RATE / WAVES), &heights);
            for (heights, 0..) |strong, i| picture.point(piece, i)[0] = @floatCast(@log(strong));
        }
        return picture;
    }

    /// A wave counts for the two heights that it is between.
    fn spread(strong: f64, height: f64, heights: *[HEIGHTS]f64) void {
        const place = (height - LOWEST) / (HIGHEST - LOWEST) * (HEIGHTS + 1);
        if (place <= 0 or place >= HEIGHTS + 1) return;
        const below: usize = @intFromFloat(place);
        const part = place - @floor(place);
        if (below > 0) heights[below - 1] += strong * (1 - part);
        if (below < HEIGHTS) heights[below] += strong * part;
    }
};

/// Each piece fades in and out.
const WINDOW: [PIECE]f32 = window: {
    @setEvalBranchQuota(10 * PIECE);
    var counts: [PIECE]f32 = undefined;
    for (&counts, 0..) |*count, i| count.* = @floatCast(0.5 - 0.5 * @cos(2 * std.math.pi * @as(f64, i) / PIECE));
    break :window counts;
};
