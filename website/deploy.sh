#!/bin/zsh
# Fingerprints styles.css and script.js in index.html (?v=<hash>) so browsers
# always load the version that matches the page, then deploys to Vercel.
#   ./deploy.sh          production
#   ./deploy.sh preview  preview URL only
set -euo pipefail
cd "${0:A:h}"

for f in styles.css script.js; do
  v=$(shasum -a 256 "$f" | cut -c1-10)
  sed -i '' -E "s#(href|src)=\"${f}(\\?v=[0-9a-f]+)?\"#\\1=\"${f}?v=${v}\"#" index.html
  echo "$f -> ?v=$v"
done

if [[ "${1:-}" == "preview" ]]; then
  vercel deploy --yes
else
  vercel deploy --prod --yes
fi
