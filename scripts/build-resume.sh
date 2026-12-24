#!/usr/bin/env bash
# Compile resume.tex -> public/resume.pdf with Tectonic (a self-contained
# LaTeX engine), downloading a pinned binary on first use. Runs as part of
# `npm run build`, so Vercel regenerates the PDF from the checked-in LaTeX
# on every deploy. The PDF itself is gitignored.
set -euo pipefail
cd "$(dirname "$0")/.."

TECTONIC_VERSION="0.15.0"
CACHE_DIR="node_modules/.cache/tectonic"
TECTONIC="$CACHE_DIR/tectonic"

if [ ! -x "$TECTONIC" ]; then
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64)  target="x86_64-unknown-linux-musl" ;;
    Linux-aarch64) target="aarch64-unknown-linux-musl" ;;
    Darwin-arm64)  target="aarch64-apple-darwin" ;;
    Darwin-x86_64) target="x86_64-apple-darwin" ;;
    *) echo "build-resume: unsupported platform $(uname -s)-$(uname -m)" >&2; exit 1 ;;
  esac
  url="https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%40${TECTONIC_VERSION}/tectonic-${TECTONIC_VERSION}-${target}.tar.gz"
  echo "build-resume: downloading Tectonic ${TECTONIC_VERSION} (${target})"
  mkdir -p "$CACHE_DIR"
  curl -fsSL "$url" | tar -xz -C "$CACHE_DIR"
fi

# Tectonic caches downloaded TeX packages under ~/.cache/Tectonic; point it
# inside node_modules so Vercel's build cache keeps it between deploys.
export XDG_CACHE_HOME="${XDG_CACHE_HOME:-$PWD/node_modules/.cache}"

"$TECTONIC" resume.tex --outdir public
echo "build-resume: wrote public/resume.pdf"
