#!/usr/bin/env bash
# Validate all _general_faqs/*.md entries and push to origin.
# Fails loudly on any validation error; never pushes an invalid entry.

set -euo pipefail

FAQS_DIR="$(cd "$(dirname "$0")/.." && pwd)/_general_faqs"
ERRORS=0

required_fields=(question category tags answerer sources date_added date_updated pinned)
editorial_flags=(EDITORIAL\ NOTE VERIFY TODO FIXME)

check_field() {
  local file="$1" field="$2"
  if ! grep -qE "^${field}:" "$file"; then
    echo "  MISSING field '${field}'" >&2
    ERRORS=$(( ERRORS + 1 ))
  fi
}

if [[ ! -d "$FAQS_DIR" ]]; then
  echo "ERROR: _general_faqs/ directory not found at $FAQS_DIR" >&2
  exit 1
fi

shopt -s nullglob
files=("$FAQS_DIR"/*.md)

if [[ ${#files[@]} -eq 0 ]]; then
  echo "No entries found in _general_faqs/ — nothing to publish." >&2
  exit 1
fi

echo "Validating ${#files[@]} FAQ entries..."

for f in "${files[@]}"; do
  name="$(basename "$f")"
  file_errors=0

  # Check required fields
  for field in "${required_fields[@]}"; do
    if ! grep -qE "^${field}:" "$f"; then
      if [[ $file_errors -eq 0 ]]; then echo "  $name:"; fi
      echo "    MISSING required field: $field" >&2
      file_errors=$(( file_errors + 1 ))
      ERRORS=$(( ERRORS + 1 ))
    fi
  done

  # Check for unresolved editorial flags
  for flag in "${editorial_flags[@]}"; do
    if grep -qF "$flag" "$f"; then
      if [[ $file_errors -eq 0 ]]; then echo "  $name:"; fi
      echo "    UNRESOLVED editorial flag: $flag" >&2
      file_errors=$(( file_errors + 1 ))
      ERRORS=$(( ERRORS + 1 ))
    fi
  done
done

if [[ $ERRORS -gt 0 ]]; then
  echo ""
  echo "Validation failed: $ERRORS error(s) found. Fix them before publishing." >&2
  exit 1
fi

echo "All entries valid."
echo ""

# Stage, commit, and push
git -C "$(dirname "$FAQS_DIR")" add _general_faqs/ search.json
git -C "$(dirname "$FAQS_DIR")" commit -m "Publish FAQ entries"
git -C "$(dirname "$FAQS_DIR")" push

echo "Done — Jekyll will rebuild and entries will be live shortly."

# Remove raw source conversations that have now been published.
# Usage: scripts/publish.sh [--yes]   (--yes skips the confirmation prompt)
ROOT="$(dirname "$FAQS_DIR")"
SOURCES_DIR="$ROOT/sources_general-faq"
if [[ -d "$SOURCES_DIR" ]]; then
  to_delete=()
  while IFS= read -r num; do
    [[ "$num" =~ ^[0-9]+$ ]] || continue
    [[ -d "$SOURCES_DIR/$num" ]] && to_delete+=("$num")
  done < <(sed -n 's/^sources:[[:space:]]*\[\(.*\)\].*/\1/p' "${files[@]}" | tr ',' '\n' | tr -d ' "'"'"'' | sort -u)

  if [[ ${#to_delete[@]} -gt 0 ]]; then
    echo ""
    echo "Raw source folders for published entries:"
    printf '  sources_general-faq/%s\n' "${to_delete[@]}"
    if [[ "${1:-}" == "--yes" ]]; then
      answer=y
    else
      read -r -p "Delete these folders? [y/N] " answer
    fi
    if [[ "$answer" =~ ^[Yy]$ ]]; then
      for num in "${to_delete[@]}"; do rm -rf "${SOURCES_DIR:?}/$num"; done
      echo "Deleted ${#to_delete[@]} source folder(s)."
    else
      echo "Kept source folders."
    fi
  fi
fi
