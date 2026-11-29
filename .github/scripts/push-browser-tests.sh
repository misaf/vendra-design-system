#!/usr/bin/env bash

before=$1
after=$2

# The compare API caps the file list for the entire comparison. Fetch just the old
# tip when it isn't present in the shallow checkout, then compare the two trees.
# With renames disabled, a move across .github/ counts both paths.
if [[ -n ${before//0/} ]] &&
  { git cat-file -e "$before^{commit}" 2>/dev/null ||
    git fetch --no-tags --depth=1 origin "$before" >&2; } &&
  paths=$(git diff --no-ext-diff --no-renames --name-only "$before" "$after" --) &&
  [[ -n "$paths" ]] && ! grep -qv '^\.github/' <<< "$paths"; then
  echo false
else
  echo true
fi
