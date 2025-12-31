# Embeddings and Semantic Search (guide)

Purpose: create embeddings for documentation and domain knowledge so the assistant can answer context-aware queries.

How-to (high level):
1) Choose an embeddings provider (OpenAI, Anthropic, Cohere, etc.).
2) Split docs and code-level READMEs into small chunks (200-1000 tokens).
3) Generate embeddings and store them in a vector DB (e.g., Pinecone, Milvus, Supabase, or a file-based fallback).
4) Add EMBEDDINGS_API_KEY or OPENAI_API_KEY as an environment variable/secret in CI and in your local .env.

Security: never commit API keys. Use repository secrets in GitHub Actions and environment variables in deployment.

Example env variables to set:
- OPENAI_API_KEY
- EMBEDDINGS_VECTOR_DB_URL
- TELEMETRY_WRITE_KEY (for logs)

If desired, assistant can add an embeddings script that slices files and uploads vectors; confirm and assistant will create it.