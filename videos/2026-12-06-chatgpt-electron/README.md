# How ChatGPT Works, Down to the Electron

▶️ Video coming soon on [the channel](https://www.youtube.com/@aleksgornik).

One prompt followed 7 levels down: real tokenizer IDs and next-token probabilities, the Attention paper, neural nets and matrix maths, CPU vs GPU, a systolic array, gates to a CMOS NAND, nMOS electrons, and ~10^19 electrons per token.

Full-quality 1080p renders: [Releases → `chatgpt-electron`](../../releases/tag/chatgpt-electron)

| Preview | Animation |
|---|---|
| <img src="gpu/gpu.gif" width="320"> | **[gpu](gpu)** — why GPUs run AI: CPU vs GPU, parallel tiles, frames are matrices, same maths, ASIC systolic array |
| <img src="levels/levels.gif" width="320"> | **[levels](levels)** — Powers-of-Ten dive from a ChatGPT prompt down to electrons (and back), plus the electrons-per-token closing stat |
| <img src="lm/lm.gif" width="320"> | **[lm](lm)** — how a language model writes: chat stream, real tokens + IDs, real next-token probabilities, the Transformer & AlexNet papers, iambic scansion |
| <img src="logic/logic.gif" width="320"> | **[logic](logic)** — from one GPU core down to gates, adders, CMOS NAND and the electrons in an nMOS channel |
| <img src="nets/nets.gif" width="320"> | **[nets](nets)** — how a neural network computes: layers, y = σ(Wx + b), real embeddings, training, the hidden-layer chaos |

Each folder has its own README with the beat sheet (what appears when, and which spoken word it lands on) and the exact re-render command.
