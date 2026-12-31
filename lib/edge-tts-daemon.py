"""Persistent async Microsoft Neural edge-tts daemon (v7.4.2+ TCPConnector reuse).

Protocol (UTF-8 JSON lines over stdin/stdout):
  Request:  {"id": 1, "t": "Khmer text", "v": "km-KH-SreymomNeural", "maxRetries": 5}
  Response: {"id": 1, "ok": true, "b64": "<base64 mp3>", "attempts": 1}
       or:  {"id": 1, "ok": false, "err": "..."}

Runs up to EDGE_CONCURRENCY (default 12) requests concurrently over one reusable aiohttp TCPConnector.
Retries sleep OUTSIDE the semaphore so one slow/throttled sentence never stalls other sentences.
Synthesizes each sentence as one whole continuous audio clip (no word/midpoint breaking),
scaling timeout dynamically for longer sentences so they complete cleanly in a single call.
Exits cleanly when stdin closes (no orphan processes).
"""
import asyncio
import base64
import json
import os
import sys
import aiohttp
import edge_tts

CONCURRENCY = max(1, min(48, int(os.environ.get("EDGE_CONCURRENCY", "24"))))
ATTEMPT_TIMEOUT = float(os.environ.get("EDGE_ATTEMPT_TIMEOUT", "11.0"))


async def main():
    connector = aiohttp.TCPConnector(
        limit=CONCURRENCY * 3,
        limit_per_host=CONCURRENCY * 2,
        keepalive_timeout=120,
        ttl_dns_cache=300,
        force_close=False,
    )
    sem = asyncio.Semaphore(CONCURRENCY)
    write_lock = asyncio.Lock()
    tasks = set()

    async def emit(obj):
        line = (json.dumps(obj, ensure_ascii=False) + "\n").encode("utf-8")
        async with write_lock:
            sys.stdout.buffer.write(line)
            sys.stdout.buffer.flush()

    async def handle(req):
        rid = req.get("id")
        raw_text = str(req.get("t") or "").strip()
        voice = str(req.get("v") or "km-KH-SreymomNeural")
        rate = str(req.get("rate") or "+0%").strip() or "+0%"
        pitch = str(req.get("pitch") or "+0Hz").strip() or "+0Hz"
        volume = str(req.get("volume") or "+0%").strip() or "+0%"
        want_words = bool(req.get("wantWords"))
        max_retries = max(1, min(8, int(req.get("maxRetries") or 4)))
        if not raw_text:
            await emit({"id": rid, "ok": False, "err": "empty_text"})
            return

        base_tmo = max(ATTEMPT_TIMEOUT, min(28.0, 8.0 + len(raw_text) * 0.08))
        last_err = ""
        timed_out = False
        for att in range(max_retries):
            txt = raw_text.rstrip("។").strip() if att >= 2 else raw_text
            if not txt:
                txt = raw_text
            use_conn = connector if att == 0 else None
            # Fall back to neutral prosody only on the very last retry if a provider rejects custom SSML prosody
            use_rate = "+0%" if att == max_retries - 1 and att >= 2 else rate
            use_pitch = "+0Hz" if att == max_retries - 1 and att >= 2 else pitch
            use_vol = "+0%" if att == max_retries - 1 and att >= 2 else volume
            tmo = base_tmo if att == 0 else min(32.0, base_tmo + 3.0 * att)
            try:
                async with sem:
                    async def fetch_once():
                        out = bytearray()
                        words = []
                        comm = edge_tts.Communicate(
                            txt,
                            voice,
                            rate=use_rate,
                            pitch=use_pitch,
                            volume=use_vol,
                            boundary="WordBoundary" if want_words else "SentenceBoundary",
                            connector=use_conn,
                        )
                        async for ch in comm.stream():
                            if ch["type"] == "audio":
                                out.extend(ch["data"])
                            elif want_words and ch["type"] == "WordBoundary":
                                words.append({
                                    "t": ch.get("text", ""),
                                    "offMs": round((ch.get("offset", 0) or 0) / 10000),
                                    "durMs": round((ch.get("duration", 0) or 0) / 10000),
                                })
                        return bytes(out), words

                    data, words = await asyncio.wait_for(fetch_once(), timeout=tmo)
                if len(data) > 200:
                    payload = {
                        "id": rid,
                        "ok": True,
                        "b64": base64.b64encode(data).decode("ascii"),
                        "attempts": att + 1,
                    }
                    if want_words:
                        payload["words"] = words
                    await emit(payload)
                    return
                last_err = f"short_audio_{len(data)}B"
            except Exception as exc:
                is_tmo = isinstance(exc, asyncio.TimeoutError)
                if is_tmo:
                    timed_out = True
                last_err = f"{type(exc).__name__}: {str(exc)[:140]}"

            if att < max_retries - 1:
                await asyncio.sleep(min(0.5, 0.12 * (att + 1)))

        await emit({"id": rid, "ok": False, "err": last_err or "edge_tts_failed", "timedOut": timed_out})

    loop = asyncio.get_running_loop()

    def read_line():
        return sys.stdin.buffer.readline()

    try:
        while True:
            raw = await loop.run_in_executor(None, read_line)
            if not raw:
                break
            raw = raw.strip()
            if not raw:
                continue
            try:
                req = json.loads(raw.decode("utf-8"))
            except Exception:
                continue
            task = asyncio.create_task(handle(req))
            tasks.add(task)
            task.add_done_callback(tasks.discard)

        if tasks:
            await asyncio.gather(*list(tasks), return_exceptions=True)
    finally:
        await connector.close()


if __name__ == "__main__":
    asyncio.run(main())
