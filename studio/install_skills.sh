#!/bin/sh
# Install the studio's selected agent skills into a skills folder without overwriting anything.
#   sh studio/install_skills.sh                 -> ~/.claude/skills   (Claude Code)
#   sh studio/install_skills.sh ~/.agents/skills -> Codex / other agents that read SKILL.md folders
# Vendored, pinned MIT skills come from studio/skills/ (see SOURCE.txt in each). Remotion's skills carry no licence file,
# so they are not vendored: they are fetched from upstream at a pinned commit into the target folder only (personal use).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
TARGET=${1:-$HOME/.claude/skills}
REMOTION_SKILLS_SHA=${REMOTION_SKILLS_SHA:-95b307d6c8b2de01548b5c8f8a1e396c18c83bbd}
mkdir -p "$TARGET"
n=0; s=0
for src in "$HERE"/skills/*/; do
  name=$(basename "$src")
  if [ -e "$TARGET/$name" ]; then echo "skip  $name (already installed, left untouched)"; s=$((s+1)); continue; fi
  cp -R "$src" "$TARGET/$name"; echo "add   $name"; n=$((n+1))
done
# Remotion skills: only the three the studio uses (router, render, captions)
if [ "${WITH_REMOTION:-1}" = 1 ]; then
  tmp=$(mktemp -d)
  if git clone -q --depth 1 https://github.com/remotion-dev/skills "$tmp/r" 2>/dev/null; then
    [ -n "$REMOTION_SKILLS_SHA" ] && git -C "$tmp/r" fetch -q --depth 1 origin "$REMOTION_SKILLS_SHA" && git -C "$tmp/r" checkout -q FETCH_HEAD
    for k in remotion-best-practices remotion-render remotion-captions; do
      d=$(dirname "$(grep -rl --include=SKILL.md "^name: $k$" "$tmp/r/skills" | head -1)")
      if [ -e "$TARGET/$k" ]; then echo "skip  $k (already installed)"; s=$((s+1)); elif [ -d "$d" ]; then cp -R "$d" "$TARGET/$k"; echo "add   $k (remotion-dev/skills @ $(git -C "$tmp/r" rev-parse --short HEAD))"; n=$((n+1)); fi
    done
  else echo "warn  remotion-dev/skills not reachable; skipped"; fi
  rm -rf "$tmp"
fi
# On-demand packs (studio/skills-ondemand/, see CATALOG.md): never installed by default, so their descriptions do not
# sit in every session's context. Add a pack only for the job that needs it:  PACK=shorts sh studio/install_skills.sh
case "${PACK:-}" in
  "") ;;
  shorts)  P="retention-oracle rhythm-architect performance-direction" ;;
  acting)  P="performance-direction 3d-animator" ;;
  sound)   P="earshot" ;;
  all)     P=$(ls "$HERE/skills-ondemand" | grep -v '\.md$') ;;
  *) echo "unknown PACK=$PACK (shorts|acting|sound|all)"; exit 2 ;;
esac
for name in ${P:-}; do
  if [ -e "$TARGET/$name" ]; then echo "skip  $name (already installed, left untouched)"; s=$((s+1)); continue; fi
  cp -R "$HERE/skills-ondemand/$name" "$TARGET/$name"; echo "add   $name (on-demand pack $PACK)"; n=$((n+1))
done
echo "done: added=$n skipped=$s target=$TARGET"
