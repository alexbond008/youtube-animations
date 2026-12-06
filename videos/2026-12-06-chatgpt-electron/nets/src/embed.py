"""Compute REAL word embeddings with the open model BAAI/bge-small-en-v1.5 (from the local HF cache only)
and project them to 2D with PCA. Writes data/embeddings.json (read by clips/embeddings.js).
usage: HF_HUB_OFFLINE=1 python embed.py   (needs torch + transformers + numpy)"""
import json, os
import numpy as np
import torch
from transformers import AutoTokenizer, AutoModel

os.environ.setdefault("HF_HUB_OFFLINE", "1")
MODEL = "BAAI/bge-small-en-v1.5"
WORDS = {"king": "people", "queen": "people", "man": "people", "woman": "people",
         "Shakespeare": "poetry", "sonnet": "poetry", "poem": "poetry", "verse": "poetry",
         "GPU": "hardware", "chip": "hardware", "transistor": "hardware", "electron": "hardware", "silicon": "hardware"}
TOKENS = ["Shall", " minds", " of", " silicon"]

tok = AutoTokenizer.from_pretrained(MODEL, local_files_only=True)
model = AutoModel.from_pretrained(MODEL, local_files_only=True).eval()

def embed(texts):
    b = tok(texts, padding=True, return_tensors="pt")
    with torch.no_grad():
        out = model(**b).last_hidden_state[:, 0]          # CLS pooling (bge default)
    return torch.nn.functional.normalize(out, dim=-1).numpy()

words = list(WORDS)
E = embed(words)
T = embed([t.strip() for t in TOKENS])
mu = E.mean(0)
U, S, Vt = np.linalg.svd(E - mu, full_matrices=False)
P = Vt[:2]
var = (S ** 2) / (S ** 2).sum()
xy = (E - mu) @ P.T
txy = (T - mu) @ P.T
data = {
    "model": MODEL, "dims": int(E.shape[1]), "pooling": "CLS, L2-normalised", "projection": "PCA (fit on the 13 words)",
    "explained_variance_2d": [round(float(v), 4) for v in var[:2]],
    "words": [{"w": w, "group": WORDS[w], "x": round(float(a), 5), "y": round(float(b), 5)} for w, (a, b) in zip(words, xy)],
    "tokens": [{"t": t, "x": round(float(a), 5), "y": round(float(b), 5), "first": [round(float(v), 3) for v in T[i, :6]]}
               for i, (t, (a, b)) in enumerate(zip(TOKENS, txy))],
}
json.dump(data, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "embeddings.json"), "w"), indent=1)
print(json.dumps(data, indent=1))
