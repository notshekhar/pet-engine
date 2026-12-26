// Understands sound: how loud it is and from which side, and what it is. ears.mm gives it what the Mac plays.
//
// Nothing is kept or sent anywhere: every buffer is looked at once and forgotten.
#pragma once

#import <AVFAudio/AVFAudio.h>
#import <SoundAnalysis/SoundAnalysis.h>
#include <algorithm>
#include <cmath>
#include <vector>

/** One moment of sound. Loudness is in dB: 0 is as loud as can be, -90 is silence. */
struct Moment {
  double loud;
  /** From -1, all of it left, to 1, all of it right. */
  double side;
  /** Only the low notes, for the beat. */
  double low;
};

static const double kSilence = -90;
/** Below this nobody would hear it, and there is nothing to understand. */
static const double kFaint = -60;
/** Moments in a second. */
static const double kMomentsPerSecond = 50;
/** What it says about a sound it is less sure of than this is a guess. */
static const double kLeastSure = 0.15;
/** In seconds: how much of a sound it needs to tell what it is, and so much later it looks again. */
static const double kWindow = 1.5;
/** Low notes end here, in Hz. */
static const double kLowNotes = 150;

static double Decibels(double power) { return power > 1e-9 ? 10 * std::log10(power) : kSilence; }

@interface Understanding : NSObject <SNResultsObserving>
@property(nonatomic, copy) void (^onMoment)(Moment);
@property(nonatomic, copy) void (^onLabels)(NSArray<SNClassification*>*);
- (instancetype)initWithFormat:(AVAudioFormat*)format;
- (void)hear:(AVAudioPCMBuffer*)buffer;
@end

@implementation Understanding {
  AVAudioFormat* _format;
  SNAudioStreamAnalyzer* _analyzer;
  AVAudioFramePosition _at;
  AVAudioFramePosition _heardUntil;
  double _left, _right, _low, _lowNow;
  uint32_t _count;
}

- (instancetype)initWithFormat:(AVAudioFormat*)format {
  if (!(self = [super init])) return nil;
  _format = format;
  SNClassifySoundRequest* request = [[SNClassifySoundRequest alloc] initWithClassifierIdentifier:SNClassifierIdentifierVersion1 error:nil];
  request.windowDuration = CMTimeMakeWithSeconds(kWindow, 48000);
  request.overlapFactor = 0.5;
  _analyzer = [[SNAudioStreamAnalyzer alloc] initWithFormat:format];
  if (request) [_analyzer addRequest:request withObserver:self error:nil];
  return self;
}

- (void)hear:(AVAudioPCMBuffer*)buffer {
  const bool isHeard = [self measure:buffer];
  if (isHeard) _heardUntil = _at + (AVAudioFramePosition)(_format.sampleRate * kWindow);
  // Silence costs nothing. What follows a sound still belongs to it.
  if (_at < _heardUntil) [_analyzer analyzeAudioBuffer:buffer atAudioFramePosition:_at];
  _at += buffer.frameLength;
}

/** Tells the moments in it. True when there was anything to hear. */
- (bool)measure:(AVAudioPCMBuffer*)buffer {
  const uint32_t channels = _format.channelCount;
  const uint32_t stride = _format.isInterleaved ? channels : 1;
  const float* left = buffer.floatChannelData[0];
  const float* right = channels < 2 ? left : _format.isInterleaved ? left + 1 : buffer.floatChannelData[1];
  const double rate = _format.sampleRate;
  const double follows = 1 - std::exp(-2 * M_PI * kLowNotes / rate);
  const uint32_t length = (uint32_t)(rate / kMomentsPerSecond);
  bool isHeard = false;
  for (uint32_t i = 0; i < buffer.frameLength; i++) {
    const double l = left[i * stride], r = right[i * stride];
    _left += l * l;
    _right += r * r;
    _lowNow += follows * ((l + r) / 2 - _lowNow);
    _low += _lowNow * _lowNow;
    if (++_count < length) continue;
    const double both = _left + _right;
    const Moment moment = {Decibels(both / 2 / _count), both > 0 ? (_right - _left) / both : 0, Decibels(_low / _count)};
    isHeard = isHeard || moment.loud > kFaint;
    if (self.onMoment) self.onMoment(moment);
    _left = _right = _low = 0;
    _count = 0;
  }
  return isHeard;
}

- (void)request:(id<SNRequest>)request didProduceResult:(id<SNResult>)result {
  if (![(id)result isKindOfClass:[SNClassificationResult class]]) return;
  NSMutableArray<SNClassification*>* sure = [NSMutableArray array];
  // The most likely one comes first.
  for (SNClassification* one in ((SNClassificationResult*)result).classifications) {
    if (one.confidence < kLeastSure) break;
    [sure addObject:one];
  }
  if (self.onLabels) self.onLabels(sure);
}
@end
