"""궁금해요(wonder/) 카드 낭독 mp3 만들기 — 무료 edge-tts 만 쓴다(유료 API 없음).

    python tools/wonder-audio.py            # 바뀐 카드만 다시 만든다
    python tools/wonder-audio.py --force    # 전부 다시 만든다

- 글은 wonder/data.js 에서 node 로 꺼낸다(제목 + 쉬운 부분 + 더 알아보기).
- 한국어 ko-KR-SunHiNeural, 영어 en-US-AnaNeural.
- edge-tts 결과(48kbps)를 imageio-ffmpeg 의 ffmpeg 로 32kbps 모노로 줄인다.
- wonder/audio/manifest.json 에 파일별 글 해시를 적는다. 테스트가 글과 소리가 맞는지 이 해시로 확인한다.
"""
import asyncio
import hashlib
import json
import os
import subprocess
import sys
import tempfile

import edge_tts
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WONDER = os.path.join(ROOT, "wonder")
AUDIO = os.path.join(WONDER, "audio")
VOICES = {"ko": ("ko-KR-SunHiNeural", "-5%"), "en": ("en-US-AnaNeural", "-8%")}
BITRATE = "32k"


def load_cards():
    script = (
        "const d=require(process.argv[1]);"
        "process.stdout.write(JSON.stringify(d.cards.map(c=>({id:c.id,"
        "ko:d.narration(c,'ko'),en:d.narration(c,'en')}))));"
    )
    out = subprocess.run(["node", "-e", script, os.path.join(WONDER, "data.js")],
                         capture_output=True, check=True)
    return json.loads(out.stdout.decode("utf-8"))


def text_hash(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


async def speak(text, voice, rate, target):
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    with tempfile.TemporaryDirectory() as tmp:
        raw = os.path.join(tmp, "raw.mp3")
        await edge_tts.Communicate(text, voice, rate=rate).save(raw)
        subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", raw, "-ac", "1", "-ar", "24000",
                        "-b:a", BITRATE, target], check=True)


async def main():
    force = "--force" in sys.argv
    os.makedirs(AUDIO, exist_ok=True)
    manifest_path = os.path.join(AUDIO, "manifest.json")
    try:
        with open(manifest_path, encoding="utf-8") as fh:
            manifest = json.load(fh)
    except (OSError, ValueError):
        manifest = {}
    made = 0
    for card in load_cards():
        for lang, (voice, rate) in VOICES.items():
            name = f"{card['id']}-{lang}.mp3"
            target = os.path.join(AUDIO, name)
            digest = text_hash(card[lang])
            if not force and manifest.get(name) == digest and os.path.exists(target):
                continue
            for attempt in range(3):
                try:
                    await speak(card[lang], voice, rate, target)
                    break
                except Exception as error:  # 네트워크가 잠깐 끊기면 다시 시도
                    if attempt == 2:
                        raise
                    print("retry", name, error)
                    await asyncio.sleep(2)
            manifest[name] = digest
            made += 1
            print("made", name, os.path.getsize(target))
    with open(manifest_path, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(dict(sorted(manifest.items())), fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print("done, new files:", made)


if __name__ == "__main__":
    asyncio.run(main())
