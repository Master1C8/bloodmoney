#!/bin/bash
export CX_GRAPHICS_BACKEND=dxvk

exec '/Applications/CrossOver.app/Contents/SharedSupport/CrossOver/bin/wine' \
    --bottle 'BLOODMONEY' \
    --workdir 'C:\Program Files\BLOODMONEY\Click Me' \
    --cx-app 'C:\Program Files\BLOODMONEY\Click Me\BLOODMONEY!.exe' \
    --disable-direct-composition --use-angle=d3d11 --in-process-gpu "$@"
