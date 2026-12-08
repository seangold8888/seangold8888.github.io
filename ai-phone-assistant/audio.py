"""전화 음성(8kHz) <-> Gemini Live 음성(입력 16kHz / 출력 24kHz) 변환.

Python 3.13에서 audioop이 빠졌기 때문에 numpy로 직접 구현한다.
모든 PCM은 16비트 signed little-endian 모노.
"""
import numpy as np

PHONE_RATE = 8000
GEMINI_IN_RATE = 16000
GEMINI_OUT_RATE = 24000

_MULAW_BIAS = 0x84
_MULAW_CLIP = 32635


def mulaw_decode(data: bytes) -> bytes:
    """G.711 μ-law -> PCM16."""
    u = ~np.frombuffer(data, dtype=np.uint8)
    u = u.astype(np.int32)
    sign = u & 0x80
    exponent = (u >> 4) & 0x07
    mantissa = u & 0x0F
    sample = ((mantissa << 3) + _MULAW_BIAS) << exponent
    sample = sample - _MULAW_BIAS
    sample = np.where(sign != 0, -sample, sample)
    return sample.astype("<i2").tobytes()


def mulaw_encode(pcm: bytes) -> bytes:
    """PCM16 -> G.711 μ-law."""
    s = np.frombuffer(pcm, dtype="<i2").astype(np.int32)
    sign = np.where(s < 0, 0x80, 0)
    s = np.minimum(np.abs(s), _MULAW_CLIP) + _MULAW_BIAS
    exponent = np.floor(np.log2(s)).astype(np.int32) - 7
    exponent = np.clip(exponent, 0, 7)
    mantissa = (s >> (exponent + 3)) & 0x0F
    u = ~(sign | (exponent << 4) | mantissa) & 0xFF
    return u.astype(np.uint8).tobytes()


def resample(pcm: bytes, src_rate: int, dst_rate: int) -> bytes:
    """선형 보간 리샘플링. 다운샘플링 때는 이동평균으로 간단한 저역통과 필터를 먼저 건다."""
    if src_rate == dst_rate or not pcm:
        return pcm
    x = np.frombuffer(pcm, dtype="<i2").astype(np.float32)
    if dst_rate < src_rate:
        k = max(1, round(src_rate / dst_rate))
        if k > 1:
            x = np.convolve(x, np.ones(k, dtype=np.float32) / k, mode="same")
    n_out = int(round(len(x) * dst_rate / src_rate))
    if n_out <= 0:
        return b""
    src_pos = np.arange(n_out, dtype=np.float64) * (src_rate / dst_rate)
    y = np.interp(src_pos, np.arange(len(x)), x)
    return np.clip(y, -32768, 32767).astype("<i2").tobytes()


def phone_to_gemini(pcm8k: bytes) -> bytes:
    return resample(pcm8k, PHONE_RATE, GEMINI_IN_RATE)


def gemini_to_phone(pcm24k: bytes) -> bytes:
    return resample(pcm24k, GEMINI_OUT_RATE, PHONE_RATE)
