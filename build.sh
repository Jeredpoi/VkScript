#!/bin/sh
# Собирает src/*.js в dist/verdict-vk.user.js; по шапке (.meta.js) Tampermonkey узнаёт о новой версии
set -e
cd "$(dirname "$0")"
V=$(sed -n 's/^\/\/ @version *//p' src/00-header.js)
mkdir -p dist
{ cat src/00-header.js; echo; echo "(function () {"; echo "'use strict';"; for f in src/[1-9]*.js; do cat "$f"; echo; done; echo "})();"; } | sed "s|__VERSION__|$V|g" > dist/verdict-vk.user.js
node --check dist/verdict-vk.user.js
sed -n '1,/==\/UserScript==/p' dist/verdict-vk.user.js > dist/verdict-vk.meta.js
echo "dist/verdict-vk.user.js $V: $(wc -c < dist/verdict-vk.user.js) байт"
