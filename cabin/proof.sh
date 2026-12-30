#!/bin/bash
set -eu
cd "$(dirname "$0")"
test -f ../package.json
mkdir -p .cache/{tmp,config,data,scripts,extensions,cache}
export TMPDIR="$PWD/.cache/tmp/" TMP="$PWD/.cache/tmp/" TEMP="$PWD/.cache/tmp/"
export BLENDER_USER_RESOURCES="$PWD/.cache" BLENDER_USER_CONFIG="$PWD/.cache/config" BLENDER_USER_DATAFILES="$PWD/.cache/data" BLENDER_USER_SCRIPTS="$PWD/.cache/scripts" BLENDER_USER_EXTENSIONS="$PWD/.cache/extensions"
export XDG_CACHE_HOME="$PWD/.cache/cache" PYTHONDONTWRITEBYTECODE=1
exec "${BLENDER_BIN:-blender}" -b --factory-startup --python-exit-code 1 -P proof.py -- "$@"
