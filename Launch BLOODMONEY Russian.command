#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
exec './Launch BLOODMONEY Localized.command' ru "$@"
