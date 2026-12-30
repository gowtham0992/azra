#!/bin/bash
cd "$(dirname "$0")/.." || exit 1
set -eu
test -f package.json
mkdir -p benchmark .cache/benchmark/{tmp,config,data,scripts,extensions,cache}
export TMPDIR="$PWD/.cache/benchmark/tmp/" TMP="$PWD/.cache/benchmark/tmp/" TEMP="$PWD/.cache/benchmark/tmp/"
export BLENDER_USER_RESOURCES="$PWD/.cache/benchmark" BLENDER_USER_CONFIG="$PWD/.cache/benchmark/config" BLENDER_USER_DATAFILES="$PWD/.cache/benchmark/data" BLENDER_USER_SCRIPTS="$PWD/.cache/benchmark/scripts" BLENDER_USER_EXTENSIONS="$PWD/.cache/benchmark/extensions"
export XDG_CACHE_HOME="$PWD/.cache/benchmark/cache" PYTHONDONTWRITEBYTECODE=1
cd benchmark
blender="${BLENDER_BIN:-blender}"
exec "$blender" -b --factory-startup --python-exit-code 1 -P instrument.py -- "$@"
