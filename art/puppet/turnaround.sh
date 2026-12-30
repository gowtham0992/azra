#!/bin/bash
set -eu
cd "$(dirname "$0")"
test -f ../../package.json
mkdir -p .plate-cache/{tmp,config,data,scripts,extensions,cache}
export TMPDIR="$PWD/.plate-cache/tmp/" TMP="$PWD/.plate-cache/tmp/" TEMP="$PWD/.plate-cache/tmp/"
export BLENDER_USER_RESOURCES="$PWD/.plate-cache" BLENDER_USER_CONFIG="$PWD/.plate-cache/config" BLENDER_USER_DATAFILES="$PWD/.plate-cache/data" BLENDER_USER_SCRIPTS="$PWD/.plate-cache/scripts" BLENDER_USER_EXTENSIONS="$PWD/.plate-cache/extensions"
export XDG_CACHE_HOME="$PWD/.plate-cache/cache" PYTHONDONTWRITEBYTECODE=1
exec "${BLENDER_BIN:-blender}" -b --factory-startup --python-exit-code 1 -P turnaround.py -- "$@"
