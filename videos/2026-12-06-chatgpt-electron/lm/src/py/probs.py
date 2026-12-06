"""Real next-token probabilities from Qwen2.5-0.5B-Instruct-4bit (MLX) inside line 1 of the sonnet.
Writes ../data/probs.json. usage: python probs.py"""
import json, os, sys
import mlx.core as mx
from mlx_lm import load

HERE = os.path.dirname(os.path.abspath(__file__))
PROMPT = "Write a Shakespeare-style sonnet in iambic pentameter about whether AI will take over the world."
LINE1 = "Shall minds of silicon one day be king,"
# positions: prefix of line 1 after which we query the next token
PREFIXES = ["Shall minds of", "Shall minds of silicon", "Shall minds of silicon one", "Shall minds of silicon one day", "Shall minds of silicon one day be"]
MODEL = "mlx-community/Qwen2.5-0.5B-Instruct-4bit"

model, tok = load(MODEL)
base = tok.apply_chat_template([{"role": "user", "content": PROMPT}], tokenize=False, add_generation_prompt=True)
out = {"model": MODEL, "prompt": PROMPT, "template": "chat template, assistant turn = sonnet prefix", "positions": []}
for pre in PREFIXES:
    ids = tok.encode(base + pre, add_special_tokens=False)
    logits = model(mx.array([ids]))[0, -1].astype(mx.float32)
    p = mx.softmax(logits)
    top = mx.argsort(-p)[:5].tolist()
    rows = [{"id": int(i), "text": tok.decode([i]), "p": float(p[i])} for i in top]
    nxt = LINE1[len(pre):]
    word = " " + nxt.split(" ")[1].rstrip(",")
    wid = tok.encode(word, add_special_tokens=False)[0]
    rank = int((p > p[wid]).sum().item()) + 1
    out["positions"].append({"prefix": pre, "sonnet_next": {"text": tok.decode([wid]), "id": wid, "p": float(p[wid]), "rank": rank}, "top5": rows})
    print("   sonnet word", repr(tok.decode([wid])), round(float(p[wid]), 4), "rank", rank)
    print(repr(pre), [(r["text"], round(r["p"], 3)) for r in rows])
os.makedirs(os.path.join(HERE, "..", "data"), exist_ok=True)
json.dump(out, open(os.path.join(HERE, "..", "data", "probs.json"), "w"), indent=1, ensure_ascii=False)
