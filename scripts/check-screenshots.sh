#!/bin/sh
# Fail if a markdown file references an image that is missing, or a tracked
# image that lives outside docs/screenshots/. Images that no markdown file
# points at (icons, favicons, app assets) are ignored.
set -eu

cd "$(git rev-parse --show-toplevel)"

files=$(mktemp)
refs=$(mktemp)
trap 'rm -f "$files" "$refs"' EXIT

git ls-files --cached --others --exclude-standard -- '*.md' '*.markdown' > "$files"

fail=0
checked=0
tab=$(printf '\t')

normalize() {
  input=$1
  out=
  old_ifs=$IFS
  IFS=/
  set -f
  # shellcheck disable=SC2086
  set -- $input
  set +f
  IFS=$old_ifs
  for part in "$@"; do
    case "$part" in
      ""|.)
        ;;
      ..)
        case "$out" in
          ""|..|../*)
            if [ -z "$out" ]; then
              out=..
            else
              out=$out/..
            fi
            ;;
          */*)
            out=${out%/*}
            ;;
          *)
            out=
            ;;
        esac
        ;;
      *)
        if [ -n "$out" ]; then
          out=$out/$part
        else
          out=$part
        fi
        ;;
    esac
  done
  printf '%s' "$out"
}

is_remote() {
  case "$1" in
    [A-Za-z][A-Za-z0-9+.-]*:*|//*)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

is_image() {
  low=$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]')
  case "$low" in
    *.png|*.jpg|*.jpeg|*.gif|*.webp)
      return 0
      ;;
    *)
      return 1
      ;;
  esac
}

while IFS= read -r md || [ -n "$md" ]; do
  [ -n "$md" ] || continue
  [ -f "$md" ] || continue

  awk '
    function emit(url,   u) {
      u = url
      gsub(/^[[:space:]]+|[[:space:]]+$/, "", u)
      if (u ~ /^</) {
        sub(/^</, "", u)
        sub(/>.*$/, "", u)
        gsub(/^[[:space:]]+|[[:space:]]+$/, "", u)
      } else {
        sub(/[[:space:]].*$/, "", u)
      }
      sub(/[?#].*$/, "", u)
      if (u != "") printf "%d\t%s\n", lineno, u
    }
    BEGIN { fence = 0 }
    /^[[:space:]]*```/ { fence = !fence; next }
    /^[[:space:]]*~~~/ { fence = !fence; next }
    fence { next }
    {
      lineno = NR
      rest = $0
      while (match(rest, /\]\([^)]*\)/)) {
        spec = substr(rest, RSTART + 2, RLENGTH - 3)
        emit(spec)
        rest = substr(rest, RSTART + RLENGTH)
      }
      rest = $0
      while (match(rest, /<[iI][mM][gG][[:space:]][^>]*[sS][rR][cC][[:space:]]*=[[:space:]]*["'"'"'][^"'"'"']*["'"'"']/)) {
        spec = substr(rest, RSTART, RLENGTH)
        sub(/^.*[sS][rR][cC][[:space:]]*=[[:space:]]*["'"'"']/, "", spec)
        sub(/["'"'"']$/, "", spec)
        emit(spec)
        rest = substr(rest, RSTART + RLENGTH)
      }
      if (match($0, /^[[:space:]]{0,3}\[[^][]+\]:[[:space:]]*[^[:space:]]+/)) {
        spec = substr($0, RSTART, RLENGTH)
        sub(/^[[:space:]]*\[[^][]+\]:[[:space:]]*/, "", spec)
        emit(spec)
      }
    }
  ' "$md" > "$refs"

  while IFS= read -r rec || [ -n "$rec" ]; do
    [ -n "$rec" ] || continue
    lineno=${rec%%"$tab"*}
    url=${rec#*"$tab"}

    if is_remote "$url"; then
      continue
    fi
    if ! is_image "$url"; then
      continue
    fi

    case "$url" in
      /*)
        rel=${url#/}
        ;;
      *)
        dir=$(dirname -- "$md")
        case "$dir" in
          .) rel=$url ;;
          *) rel=$dir/$url ;;
        esac
        ;;
    esac
    rel=$(normalize "$rel")

    checked=$((checked + 1))
    if [ "$url" = "$rel" ]; then
      shown=$url
    else
      shown="$url -> $rel"
    fi

    if [ ! -f "$rel" ]; then
      printf '%s\n' "$md:$lineno: referenced image does not exist: $shown"
      fail=1
      continue
    fi

    case "$rel" in
      docs/screenshots/*)
        continue
        ;;
    esac

    if git ls-files --error-unmatch -- "$rel" >/dev/null 2>&1; then
      printf '%s\n' "$md:$lineno: tracked image outside docs/screenshots/: $shown"
      fail=1
    fi
  done < "$refs"
done < "$files"

if [ "$fail" -ne 0 ]; then
  exit 1
fi

printf '%s\n' "ok: $checked image reference(s)"
exit 0
