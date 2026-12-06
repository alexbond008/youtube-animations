"""Real o200k_base (GPT-4o tokenizer) boundaries + IDs for the texts shown on screen. Writes ../data/tokens.json.
usage: python tokens.py   (tiktoken downloads o200k_base once; set TIKTOKEN_CACHE_DIR to cache it)"""
import json, os
import tiktoken

HERE = os.path.dirname(os.path.abspath(__file__))
enc = tiktoken.get_encoding("o200k_base")
TEXTS = {
    "prompt": "Write a Shakespeare-style sonnet in iambic pentameter about whether AI will take over the world.",
    "hook_prompt": "How do you actually work?",
    "hook_reply": "Honestly? I predict the next token, one at a time, using patterns I learned from a huge amount of text.",
    "sonnet": open(os.path.join(HERE, "sonnet.txt")).read().strip(),
}
out = {"encoding": "o200k_base"}
for k, s in TEXTS.items():
    ids = enc.encode(s)
    pieces = [enc.decode_single_token_bytes(i).decode("utf-8", errors="replace") for i in ids]
    assert "".join(pieces) == s, k
    out[k] = {"text": s, "tokens": [{"id": i, "s": p} for i, p in zip(ids, pieces)]}
    print(k, len(ids), "tokens:", "|".join(pieces)[:200])
os.makedirs(os.path.join(HERE, "..", "data"), exist_ok=True)
json.dump(out, open(os.path.join(HERE, "..", "data", "tokens.json"), "w"), indent=1, ensure_ascii=False)
