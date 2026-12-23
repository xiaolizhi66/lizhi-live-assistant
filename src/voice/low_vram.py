"""Keep the same Qwen weights and sampling, moving idle weights to system RAM."""
from queue import Empty, Queue
from threading import Thread

import torch
from faster_qwen3_tts import FasterQwen3TTS
from faster_qwen3_tts.predictor_graph import PredictorGraph
from faster_qwen3_tts.talker_graph import TalkerGraph
from qwen_tts import Qwen3TTSModel
from weight_store import WeightStore


class TextTable(torch.nn.Module):
    def __init__(self, embedding):
        super().__init__()
        # Deliberately not a parameter or buffer. Module.to() must leave this table on CPU.
        self.weight = embedding.weight.detach()

    def forward(self, ids):
        return self.weight[ids.cpu()].to(ids.device)


class ReusableTalker(TalkerGraph):
    def _build_attention_masks(self, attention_mask=None):
        # Recapture keeps the existing mask table. Changed padding still rebuilds it.
        if attention_mask is None and self.attn_mask_table is not None:
            return
        super()._build_attention_masks(attention_mask)


def load(path):
    # Stage on CPU so even the initial load skips the full GPU text table.
    base = Qwen3TTSModel.from_pretrained(
        path, device_map="cpu", dtype=torch.bfloat16, attn_implementation="sdpa", local_files_only=True,
    )
    core = base.model
    backbone = core.talker.model
    backbone.text_embedding = TextTable(backbone.text_embedding)
    options = dict(device="cuda:0", dtype=torch.bfloat16)
    try:
        weights = WeightStore([core, core.speech_tokenizer.model])
    except (AttributeError, OSError, RuntimeError) as error:
        # Older drivers may not support virtual mappings. Keep the recapture path.
        print("Using CUDA graph recapture:", error)
        weights = None
    core.to(options["device"])
    core.speech_tokenizer.model.to(options["device"])
    base.device = core.speech_tokenizer.device = core.device
    config = core.config.talker_config
    predictor = core.talker.code_predictor
    model = FasterQwen3TTS(
        base, PredictorGraph(predictor, predictor.model.config, config.hidden_size, **options),
        ReusableTalker(backbone, config, max_seq_len=1024, **options), max_seq_len=1024, **options,
    )
    model.weights = weights
    model.warmup()
    return model


def park(model):
    if model.weights is not None:
        model.weights.park()
        torch.cuda.empty_cache()
        return
    # Captured graphs point at device weights. Discard them before moving any storage.
    torch.cuda.synchronize()
    model.predictor_graph.graph = model.talker_graph.graph = None
    model._warmed_up = False
    model.model.model.cpu()
    model.speech_tokenizer.model.cpu()
    # The bundled PyTorch keeps a separate cuBLAS workspace for each capture stream.
    if hasattr(torch._C, "_cuda_clearCublasWorkspaces"):
        torch._C._cuda_clearCublasWorkspaces()
    torch.cuda.empty_cache()


def wake(model):
    if model.weights is not None:
        model.weights.wake()
        return
    model.model.model.to(model.device, non_blocking=True)
    model.speech_tokenizer.model.to(model.device, non_blocking=True)
    # Startup already ran the full warmup. Both capture methods still run one
    # pass on the capture stream before recording the new weight addresses.
    model.predictor_graph.capture(num_warmup=0)
    model.talker_graph.capture(num_warmup=0)
    model._warmed_up = True
    torch.cuda.empty_cache()


def requests(model, stream, idle_seconds=60):
    # Only the reader blocks on stdin. All CUDA work stays on the synthesis thread.
    pending = Queue()

    def read():
        for line in stream:
            pending.put(line)
        pending.put(None)

    Thread(target=read, daemon=True).start()
    while True:
        torch.cuda.empty_cache()
        try:
            line = pending.get(timeout=idle_seconds)
        except Empty:
            park(model)
            line = pending.get()
        if line is None:
            return
        if not model._warmed_up or (model.weights is not None and not model.weights.mapped):
            wake(model)
        yield line
