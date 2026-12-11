#! /bin/bash

if command -v dot_clean >/dev/null 2>&1; then
    dot_clean -m .
fi

rm -rf site/dist

set -euo pipefail
mkdir -p site/dist/lib

function buildts {
    bun run tsc
    bun run esbuild --format=iife --bundle --minify --target=es6 --outfile=site/dist/bundle.js site/dist/game.js
}

function buildcsshtml {
    for f in site/*.css; do
        bun run cleancss -O3 -b "$f" -o site/dist
    done

    for f in site/*.max.html; do
        bun run html-minifier "$f" --collapse-whitespace -o "${f/%.max.html/.html}";
    done
}

buildts
buildcsshtml
