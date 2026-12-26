//! For understanding.test.ts: native/ears/understanding.zig in WebAssembly, so that a test can give it any sound.
const std = @import("std");
const understanding = @import("understanding");

extern fn onMoment(loud: f64) void;
extern fn onLabel(name: [*]const u8, length: usize, sure: f64) void;
/// Before each lot of labels.
extern fn onLabels() void;

fn moment(heard: understanding.Moment) void {
    onMoment(heard.loud);
}

fn labels(heard: []const understanding.Label) void {
    onLabels();
    for (heard) |label| onLabel(label.name.ptr, label.name.len, label.sure);
}

const gpa = std.heap.wasm_allocator;
var it: understanding.Understanding = undefined;

export fn keep(length: usize) [*]u8 {
    return (gpa.alloc(u8, length) catch unreachable).ptr;
}

export fn begin(rate: f64, learned: [*]const u8, length: usize) void {
    it = understanding.Understanding.init(gpa, rate, learned[0..length], .{ .moment = moment, .labels = labels }) catch unreachable;
}

export fn hear(sample: f32) void {
    it.hear(sample, sample);
}
