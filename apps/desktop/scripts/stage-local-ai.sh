#!/bin/bash
set -euo pipefail

archive="${1:?Pass the official llama.cpp b12847 macOS arm64 archive}"
destination="${2:?Pass the target runtime AI directory}"
checksum=98d01b2e0b675989ca05da49c861ea42f5f9c1d17c89f76bf62e88a605eb3b98

actual="$(shasum -a 256 "$archive")"
if [[ "${actual%% *}" != "$checksum" ]]; then
  echo "llama.cpp archive failed SHA-256 verification." >&2
  exit 1
fi

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
tar -xzf "$archive" -C "$scratch"
engine="$scratch/llama-b12847"
mkdir -p "$destination"
cp -P "$engine"/llama-completion "$engine"/lib*.dylib "$engine"/LICENSE "$destination/"
