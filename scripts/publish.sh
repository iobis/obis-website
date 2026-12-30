#!/usr/bin/env bash
# Check the General FAQ entries. This script only checks: it changes no file,
# makes no commit, pushes nothing and deletes nothing.
#
# Usage:
#   bash scripts/publish.sh                      check every entry in _general_faqs/
#   bash scripts/publish.sh _general_faqs/NNN-short-title.md [...]
#                                                check only the entries given
#
# An entry passes when every required field is present and no editorial flag
# (VERIFY, TODO, FIXME, EDITORIAL NOTE) is left. The script also refuses two
# entries that share the same number. Exit code: 0 when all checks pass, 1 otherwise.
#
# Publishing is done by hand afterwards: one branch and one pull request per entry
# (see "OBIS General FAQ: how entries are made, published and validated").

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FAQS_DIR="$ROOT/_general_faqs"
ERRORS=0

required_fields=(question category tags answerer sources date_added date_updated pinned)
editorial_flags=(EDITORIAL\ NOTE VERIFY TODO FIXME)

if [[ ! -d "$FAQS_DIR" ]]; then
  echo "ERROR: _general_faqs/ directory not found at $FAQS_DIR" >&2
  exit 1
fi

shopt -s nullglob
all_files=("$FAQS_DIR"/*.md)

# Checked before any use of the array: bash 3.2 (macOS) treats an empty array as unset.
if [[ ${#all_files[@]} -eq 0 ]]; then
  echo "No entries found in _general_faqs/: nothing to check." >&2
  exit 1
fi

if [[ $# -gt 0 ]]; then
  files=()
  for arg in "$@"; do
    if [[ "$arg" == -* ]]; then
      echo "ERROR: unknown option $arg. This script only checks entries and takes no option." >&2
      exit 1
    fi
    if [[ ! -f "$arg" ]]; then
      echo "ERROR: file not found: $arg" >&2
      exit 1
    fi
    files+=("$arg")
  done
  scope="${#files[@]} FAQ entr$([[ ${#files[@]} -eq 1 ]] && echo y || echo ies) (of ${#all_files[@]})"
else
  files=("${all_files[@]}")
  scope="${#files[@]} FAQ entries"
fi

if [[ ${#files[@]} -eq 0 ]]; then
  echo "No entries found in _general_faqs/: nothing to check." >&2
  exit 1
fi

echo "Checking $scope..."

for f in "${files[@]}"; do
  name="$(basename "$f")"
  file_errors=0

  # File name: NNN-short-title.md
  if [[ ! "$name" =~ ^[0-9]{3}-.+\.md$ ]]; then
    echo "  $name:"
    echo "    BAD file name: expected NNN-short-title.md" >&2
    file_errors=$(( file_errors + 1 ))
    ERRORS=$(( ERRORS + 1 ))
  fi

  # Required fields
  for field in "${required_fields[@]}"; do
    if ! grep -qE "^${field}:" "$f"; then
      if [[ $file_errors -eq 0 ]]; then echo "  $name:"; fi
      echo "    MISSING required field: $field" >&2
      file_errors=$(( file_errors + 1 ))
      ERRORS=$(( ERRORS + 1 ))
    fi
  done

  # Unresolved editorial flags
  for flag in "${editorial_flags[@]}"; do
    if grep -qF "$flag" "$f"; then
      if [[ $file_errors -eq 0 ]]; then echo "  $name:"; fi
      echo "    UNRESOLVED editorial flag: $flag" >&2
      file_errors=$(( file_errors + 1 ))
      ERRORS=$(( ERRORS + 1 ))
    fi
  done
done

# Two entries must never share a number (always checked on the whole folder).
dupes="$(for f in "${all_files[@]}"; do basename "$f" | cut -c1-3; done | sort | uniq -d)"
if [[ -n "$dupes" ]]; then
  for num in $dupes; do
    echo "  DUPLICATE entry number $num:" >&2
    for f in "$FAQS_DIR/$num"-*.md; do echo "    $(basename "$f")" >&2; done
    ERRORS=$(( ERRORS + 1 ))
  done
fi

if [[ $ERRORS -gt 0 ]]; then
  echo ""
  echo "Check failed: $ERRORS error(s) found. Fix them and run the check again." >&2
  exit 1
fi

if [[ $# -gt 0 ]]; then
  echo "All checked entries valid."
else
  echo "All entries valid."
fi
echo "Nothing was committed or pushed. Next: create the faq/NNN-short-title branch and open the pull request."
