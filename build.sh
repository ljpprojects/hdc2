#! /bin/bash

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

    bun ./node_modules/clean-css-cli/bin/cleancss -O3 -b site/index.css -o site/dist;
    bun ./node_modules/html-minifier/cli.js site/index.max.html --collapse-whitespace -o site/index.html;
    bun ./node_modules/clean-css-cli/bin/cleancss -O3 -b site/privacy.css -o site/dist;
    bun ./node_modules/html-minifier/cli.js site/privacy.max.html --collapse-whitespace -o site/privacy.html;
}

buildts
buildcsshtml
