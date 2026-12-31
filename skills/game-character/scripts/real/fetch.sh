#!/bin/bash
# Downloads only the needed parts of Microsoft Rocketbox (MIT). bash fetch.sh previews | people <name>... | clips <name>... | list [pattern]
set -e; R=${ROCKETBOX:-rocketbox}
if [ ! -d "$R/.git" ]; then GIT_LFS_SKIP_SMUDGE=1 git clone --filter=blob:none --no-checkout --depth 1 https://github.com/microsoft/Microsoft-Rocketbox "$R"; git -C "$R" sparse-checkout init --no-cone; echo '/LICENSE.md' > "$R/.git/info/sparse-checkout"; fi
F="$R/.git/info/sparse-checkout"; k=$1; shift
case $k in
 previews) echo '/Assets/Avatars/*/*/*.png' >> $F;;
 people) for n in "$@"; do echo "/Assets/Avatars/*/$n/Export/$n.fbx" >> $F; echo "/Assets/Avatars/*/$n/Textures/*" >> $F; done;;
 clips) for n in "$@"; do echo "/Assets/Animations/*/$n.max.fbx" >> $F; done;;
 list) git -C "$R" ls-tree -r --name-only HEAD | grep Animations | sed 's/.*\///;s/.max.fbx//' | grep "${1:-}"; exit;;
esac
git -C "$R" checkout HEAD 2>&1 | tail -1
