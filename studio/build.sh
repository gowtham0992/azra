#!/bin/bash
cd "$(dirname "$0")/.." || exit 1
set -eu
test -f package.json
mkdir -p studio .cache/studio/{tmp,config,data,scripts,extensions,cache}
export TMPDIR="$PWD/.cache/studio/tmp/" TMP="$PWD/.cache/studio/tmp/" TEMP="$PWD/.cache/studio/tmp/"
export BLENDER_USER_RESOURCES="$PWD/.cache/studio" BLENDER_USER_CONFIG="$PWD/.cache/studio/config" BLENDER_USER_DATAFILES="$PWD/.cache/studio/data" BLENDER_USER_SCRIPTS="$PWD/.cache/studio/scripts" BLENDER_USER_EXTENSIONS="$PWD/.cache/studio/extensions"
export XDG_CACHE_HOME="$PWD/.cache/studio/cache" PYTHONDONTWRITEBYTECODE=1
cd studio
blender="${BLENDER_BIN:-blender}"
exec "$blender" -b --factory-startup --python-exit-code 1 -P studio.py -- "$@"
