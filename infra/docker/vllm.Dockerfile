# ── Stage 1: Base ────────────────────────────────────────
FROM vllm/vllm-openai:latest AS base

# ── Stage 2: Runtime ─────────────────────────────────────
FROM base

ENV MODEL_NAME=${MODEL_NAME:-"meta-llama/Llama-3.1-8B-Instruct"}
ENV QUANTIZATION=${MODEL_QUANTIZATION:-"mxfp4"}
ENV TENSOR_PARALLEL_SIZE=${TENSOR_PARALLEL_SIZE:-1}
ENV MAX_MODEL_LEN=${MAX_MODEL_LEN:-4096}

EXPOSE 8000

ENTRYPOINT ["python3", "-m", "vllm.entrypoints.openai.api_server", \
            "--model", "${MODEL_NAME}", \
            "--quantization", "${QUANTIZATION}", \
            "--tensor-parallel-size", "${TENSOR_PARALLEL_SIZE}", \
            "--max-model-len", "${MAX_MODEL_LEN}", \
            "--host", "0.0.0.0", \
            "--port", "8000"]
