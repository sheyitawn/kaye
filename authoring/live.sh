#!/usr/bin/env bash
# Waits for the deploy of the current commit, then checks the live site.
#   bash authoring/live.sh m1 u2 [episode file name]
set -u
sha=$(git rev-parse HEAD); repo=sheyitawn/kaye; site=https://sheyitawn.github.io/kaye
for i in $(seq 1 40); do id=$(gh run list --repo $repo --commit "$sha" --json databaseId -q '.[0].databaseId'); [ -n "$id" ] && break; sleep 2; done
# Watching can break off when the connection drops, so the run itself is asked how it ended.
end=
for i in $(seq 1 20); do
  gh run watch "$id" --interval 3 --repo $repo >/dev/null 2>&1
  end=$(gh run view "$id" --repo $repo --json conclusion -q .conclusion 2>/dev/null)
  [ -n "$end" ] && break
  sleep 5
done
[ "$end" = success ] && echo "deploy ok" || { echo "deploy FAILED: run $id ended with '$end'"; exit 1; }
want=$(grep -oE "\"$1-$2-l[0-9]+\"" "content/modules/$1/$2.json" | sort -u | wc -l)
for i in $(seq 1 10); do
  main=$(curl -s "$site/?$(date +%s)" | grep -oE 'assets/index-[^"]+\.js' | head -1)
  for c in $(curl -s "$site/$main" | grep -oE "$2-[A-Za-z0-9_-]+\.js" | sort -u); do
    got=$(curl -s "$site/assets/$c" | grep -oE "$1-$2-l[0-9]+[^0-9s-]" | grep -oE "l[0-9]+" | sort -u | wc -l)
    [ "$got" = "$want" ] && { echo "lessons live: $got of $want"; break 2; }
  done
  sleep 5
done
[ "${got:-0}" = "$want" ] || echo "lessons NOT live: ${got:-0} of $want"
[ -n "${3:-}" ] && curl -sI "$site/audio/$3" | grep -iE "^HTTP|content-length"
exit 0
