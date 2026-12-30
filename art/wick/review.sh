#!/bin/bash
set -eu
cd "$(dirname "$0")"
test -f ../../package.json
mkdir -p .render/{tmp,config,data,scripts,extensions,cache}
export TMPDIR="$PWD/.render/tmp/" TMP="$PWD/.render/tmp/" TEMP="$PWD/.render/tmp/"
export BLENDER_USER_RESOURCES="$PWD/.render" BLENDER_USER_CONFIG="$PWD/.render/config" BLENDER_USER_DATAFILES="$PWD/.render/data" BLENDER_USER_SCRIPTS="$PWD/.render/scripts" BLENDER_USER_EXTENSIONS="$PWD/.render/extensions"
export XDG_CACHE_HOME="$PWD/.render/cache" PYTHONDONTWRITEBYTECODE=1
exec "${BLENDER_BIN:-blender}" -b --factory-startup --python-exit-code 1 -P review.py -- "$@"
