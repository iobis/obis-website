#!/usr/bin/env python3
"""Sync the General FAQ with the FAQ of the OBIS Manual (FAQ.qmd in iobis/manual).

Usage:
  python3 scripts/sync_manual_faq.py                 report only (nothing is written)
  python3 scripts/sync_manual_faq.py --apply         also write the safe changes (see below)
  python3 scripts/sync_manual_faq.py --accept 046 057   mark reviewed entries as up to date
  Options: --file FAQ.qmd (use a local copy), --skip-links (no link check)
  Links listed in scripts/manual_faq_ignored_links.txt are skipped by the link check.

How entries are matched
  Every General FAQ entry that comes from the manual carries, in its front matter:
    manual_commit, manual_questions, manual_target (link-only entries), manual_hashes.
  An entry is matched to the manual by its original question, and, for link-only
  entries whose question was reworded, by its link target.

What --apply does
  - New manual questions: creates a new entry with a VERIFY comment. The comment makes
    scripts/publish.sh refuse to publish until you have checked the wording, category and
    tags of the entry and deleted the comment.
  - Link-only entries whose target changed: updates the link in the answer.
  - Entries whose question is gone from the manual: adds a VERIFY comment.
  It never rewrites an answer that has text of its own (entries with an inline answer, or
  entries enriched with community answers). Those are listed for review, and after you
  have reviewed one, `--accept NNN` records the new manual version as handled.
"""
import argparse
import datetime
import hashlib
import json
import re
import ssl
import subprocess
import sys
import textwrap
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FAQS = ROOT / "_general_faqs"
IGNORED_LINKS = ROOT / "scripts" / "manual_faq_ignored_links.txt"
COUNTER = ROOT / "sources_general-faq" / "LAST_NUMBER"
_branch_warning_shown = False
GLOSSARY_SCRIPT = ROOT / ".claude/skills/obis-faq-builder/scripts/add_glossary_links.py"
RAW_URL = "https://raw.githubusercontent.com/iobis/manual/master/FAQ.qmd"
COMMIT_API = "https://api.github.com/repos/iobis/manual/commits?path=FAQ.qmd&per_page=1"
MANUAL = "https://manual.obis.org/"
TODAY = datetime.date.today().isoformat()

CATEGORY = {
    "General": "General",
    "Darwin Core": "Data formatting",
    "Formatting Data": "Data formatting",
    "Vocabulary": "Data formatting",
    "Taxonomy": "Taxonomy",
    "Tools": "Tools",
    "Quality Control": "Data quality",
    "Publishing": "Publishing",
    "Accessing data in OBIS": "Access and download",
}
CONTRACTIONS = {"can't": "cannot", "don't": "do not", "doesn't": "does not", "isn't": "is not",
                "I'm": "I am", "it's": "it is", "won't": "will not"}


class FetchError(Exception):
    def __init__(self, code):
        super().__init__(code)
        self.code = code


def fetch(url):
    """Download a page. Falls back to curl when Python cannot verify HTTPS certificates
    (common with the python.org installer on macOS)."""
    req = urllib.request.Request(url, headers={"User-Agent": "obis-website-faq-sync"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        raise FetchError(e.code)
    except urllib.error.URLError as e:
        if not isinstance(e.reason, ssl.SSLError):
            raise FetchError(str(e.reason))
    out = subprocess.run(["curl", "-sSL", "-m", "30", "-A", "obis-website-faq-sync", "-w", "\n%{http_code}", url],
                         capture_output=True, text=True)
    body, _, code = out.stdout.rpartition("\n")
    if out.returncode != 0 or not code.isdigit() or int(code) >= 400:
        raise FetchError(int(code) if code.isdigit() and int(code) else out.stderr.strip() or "curl failed")
    return body


def clean(s):
    s = re.sub(r"`r [^`]*`", "", s)           # inline R code in a summary, such as an icon
    s = re.sub(r"<[^>]+>", "", s)
    return re.sub(r"\s+", " ", s).strip()


def norm(s):
    return re.sub(r"\s+", " ", s).strip().lower()


def digest(s):
    return hashlib.sha256(re.sub(r"\s+", " ", s).strip().encode()).hexdigest()[:12]


# ---------------------------------------------------------------- manual FAQ

def parse_manual(text):
    """Return a list of items: kind (link or inline), category, question, target, body, hash."""
    lines = text.splitlines()
    items, cat, parent, i = [], None, None, 0
    while i < len(lines):
        line = lines[i]
        m = re.match(r"#### (.+?)\s*\{\.unnumbered\}", line)
        if m:
            cat, parent = m.group(1), None
            i += 1
            continue
        if cat is None:
            i += 1
            continue
        m = re.match(r'\s*<li><a href="([^"]+)">(.*)</a></li>\s*$', line)
        if m:
            items.append(dict(kind="link", category=cat, question=clean(m.group(2)), target=m.group(1), body=""))
            i += 1
            continue
        if re.match(r"\s*<li><details>", line):
            j, block = i, []
            while j < len(lines):
                block.append(lines[j])
                if "</details></li>" in lines[j]:
                    break
                j += 1
            sm = re.search(r"<summary>(.*?)</summary>(.*?)</details>", "\n".join(block), re.S)
            if sm:
                items.append(dict(kind="inline", category=cat, question=clean(sm.group(1)), target="",
                                  body=textwrap.dedent(sm.group(2)).strip("\n")))
            i = j + 1
            continue
        m = re.match(r"\* (What do I do when .*?):\s*$", line)
        if m:
            parent = m.group(1)
            i += 1
            continue
        m = re.match(r"\s{2}\* \[(.+?)\]\(([^)]+)\)\s*$", line)
        if m and parent:
            items.append(dict(kind="link", category=cat, question=f"{parent}: {clean(m.group(1))}", target=m.group(2), body=""))
            i += 1
            continue
        m = re.match(r"\* \[(.+?)\]\(([^)]+)\)\s*$", line)
        if m:
            parent = None
            items.append(dict(kind="link", category=cat, question=clean(m.group(1)), target=m.group(2), body=""))
        i += 1
    for it in items:
        it["hash"] = digest(it["target"] if it["kind"] == "link" else it["body"])
    return items


# ----------------------------------------------------------- General FAQ entries

def split_fm(text):
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    return (m.group(1), text[m.end():]) if m else ("", text)


def fm_list(fm, key):
    m = re.search(rf"^{key}:\s*\[(.*?)\]\s*$", fm, re.M)
    if m:
        return [x.strip().strip('"') for x in m.group(1).split(",") if x.strip()]
    m = re.search(rf"^{key}:\s*\n((?:  - .*\n?)+)", fm + "\n", re.M)
    if m:
        return [json.loads(x.strip()[2:]) if x.strip()[2:].startswith('"') else x.strip()[2:]
                for x in m.group(1).splitlines()]
    return []


def fm_scalar(fm, key):
    m = re.search(rf"^{key}:\s*(.*)$", fm, re.M)
    if not m:
        return ""
    v = m.group(1).strip()
    return json.loads(v) if v.startswith('"') else v


def load_entries():
    out = []
    for p in sorted(FAQS.glob("*.md")):
        fm, body = split_fm(p.read_text())
        qs = fm_list(fm, "manual_questions")
        if not qs:
            continue
        out.append(dict(path=p, num=p.name[:3], fm=fm, body=body, questions=qs,
                        hashes=fm_list(fm, "manual_hashes"), target=fm_scalar(fm, "manual_target"),
                        sources=fm_list(fm, "sources"), question=fm_scalar(fm, "question")))
    return out


def set_manual_block(path, commit, questions, target, hashes):
    text = path.read_text()
    fm, body = split_fm(text)
    fm = re.sub(r"^manual_commit:.*\n?", "", fm + "\n", flags=re.M)
    fm = re.sub(r"^manual_questions:\s*\n(?:  - .*\n)+", "", fm, flags=re.M)
    fm = re.sub(r"^manual_target:.*\n?", "", fm, flags=re.M)
    fm = re.sub(r"^manual_hashes:\s*\n(?:  - .*\n)+", "", fm, flags=re.M)
    block = [f"manual_commit: {commit}", "manual_questions:"]
    block += [f"  - {json.dumps(q, ensure_ascii=False)}" for q in questions]
    if target:
        block.append(f"manual_target: {json.dumps(target)}")
    block.append("manual_hashes:")
    block += [f'  - "{h}"' for h in hashes]
    fm = re.sub(r"^(sources:.*\n)", lambda m: m.group(1) + "\n".join(block) + "\n", fm, count=1, flags=re.M)
    path.write_text("---\n" + fm.rstrip("\n") + "\n---\n" + body)


# ------------------------------------------------------------------ link check

def ignored_links():
    if not IGNORED_LINKS.exists():
        return set()
    return {l.strip() for l in IGNORED_LINKS.read_text().splitlines() if l.strip() and not l.startswith("#")}


def check_links(items):
    problems, cache, ignore, skipped = [], {}, ignored_links(), 0
    for it in items:
        if it["kind"] != "link":
            continue
        t = it["target"]
        url = t if t.startswith("http") else MANUAL + t
        page, _, anchor = url.partition("#")
        if url in ignore:
            skipped += 1
            continue
        if page not in cache:
            try:
                cache[page] = fetch(page)
            except FetchError as e:
                cache[page] = None if e.code in (403, 405) else f"ERROR {e.code}"
        html = cache[page]
        if html is None:
            continue  # blocked for scripts, cannot say
        if isinstance(html, str) and html.startswith("ERROR"):
            problems.append(f"{url}: {html}")
        elif anchor and page.startswith(MANUAL) and f'id="{anchor}"' not in html:
            problems.append(f"{url}: anchor not found on the page")
    return problems, skipped


# -------------------------------------------------------------------- creation

def slugify(q):
    s = re.sub(r"[^a-z0-9 ]", "", q.lower())
    stop = {"the", "a", "an", "of", "to", "in", "for", "and", "or", "do", "does", "is", "are", "i", "my", "can",
            "how", "what", "with", "that", "your", "there", "by", "on", "as", "it", "be"}
    words = [w for w in s.split() if w not in stop] or s.split()
    return "-".join(words[:7])[:60].strip("-")


def link_answer(target):
    url = target if target.startswith("http") else MANUAL + target
    lead = ("There is an entry in the OBIS Manual that directly answers that question."
            if not target.startswith("http") else
            "The answer to this question is available outside the OBIS Manual.")
    return f"{lead} You can access it here: [{url}]({url})\n"


def next_number():
    """Next free entry number. Conversations and entries share one numbering, so the number
    is one above the highest of: the entries in _general_faqs/, the counter
    sources_general-faq/LAST_NUMBER, and the faq/NNN-... branches on GitHub (entries that
    are awaiting validation and are not in the local copy). The counter is then updated."""
    nums = [int(p.name[:3]) for p in FAQS.glob("*.md") if p.name[:3].isdigit()]
    if COUNTER.exists():
        m = re.search(r"\d+", COUNTER.read_text())
        if m:
            nums.append(int(m.group(0)))
    global _branch_warning_shown
    try:
        res = subprocess.run(["git", "-C", str(ROOT), "ls-remote", "--heads", "origin", "faq/*"],
                             capture_output=True, text=True, timeout=30)
        listed = res.returncode == 0
        nums += [int(n) for n in re.findall(r"refs/heads/faq/(\d{3})-", res.stdout)]
    except Exception:  # noqa: BLE001
        listed = False
    if not listed and not _branch_warning_shown:
        print("Warning: could not list the faq/ branches on GitHub (no network, no access or no "
              "origin remote). Check the open faq-validation pull requests before using the new numbers.")
        _branch_warning_shown = True
    number = max(nums, default=0) + 1
    if COUNTER.exists():
        COUNTER.write_text(f"{number:03d}\n")
    return number


def create_entry(item, commit):
    q = item["question"]
    for k, v in CONTRACTIONS.items():
        q = q.replace(k, v)
    q = q.replace('"', "'")
    page = re.split(r"[.#]", item["target"].replace("https://", ""))[0] if item["target"] else ""
    tags = sorted({re.sub(r"[^a-z0-9-]", "", w) for w in (page.replace("_", "-").split("-") if page else [])} - {""})
    tags = tags or [CATEGORY[item["category"]].lower().replace(" ", "-")]
    verify = ("<!-- VERIFY: new question imported from the OBIS Manual FAQ. Check the wording of the question "
              "(sentence case, house style), the category and the tags, then delete this comment. -->\n\n")
    body = verify + (link_answer(item["target"]) if item["kind"] == "link" else item["body"].strip() + "\n")
    name = f"{next_number():03d}-{slugify(q)}.md"
    path = FAQS / name
    lines = ["---", f'question: "{q}"', f'category: "{CATEGORY[item["category"]]}"', f"tags: [{', '.join(tags)}]",
             "answerer:", '  - "OBIS Manual contributors"', "sources: [manual-faq]",
             f"date_added: {TODAY}", f"date_updated: {TODAY}", "related: []", "pinned: false", "changelog: []", "---", ""]
    path.write_text("\n".join(lines) + "\n" + body)
    set_manual_block(path, commit, [item["question"]], item["target"] if item["kind"] == "link" else "", [item["hash"]])
    if GLOSSARY_SCRIPT.exists():
        subprocess.run([sys.executable, "-I", str(GLOSSARY_SCRIPT), str(path)], capture_output=True)
    return path


def add_verify(path, note):
    text = path.read_text()
    if note in text:
        return
    fm, body = split_fm(text)
    path.write_text("---\n" + fm + "\n---\n\n" + f"<!-- VERIFY: {note} -->\n" + body.lstrip("\n"))


# ------------------------------------------------------------------------ main

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--file")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--accept", nargs="+", metavar="NNN")
    ap.add_argument("--skip-links", action="store_true")
    a = ap.parse_args()

    text = Path(a.file).read_text() if a.file else fetch(RAW_URL)
    commit = "local-file"
    if not a.file:
        try:
            commit = json.loads(fetch(COMMIT_API))[0]["sha"][:7]
        except Exception:  # noqa: BLE001
            commit = "unknown"
    items = parse_manual(text)
    entries = load_entries()
    recorded = sorted({fm_scalar(e["fm"], "manual_commit") for e in entries})

    by_q = {norm(q): (e, k) for e in entries for k, q in enumerate(e["questions"])}
    matched, report = set(), {"new": [], "retargeted": [], "reworded": [], "changed": [], "removed": [], "ok": 0}
    for it in items:
        hit = by_q.get(norm(it["question"]))
        how = "question"
        if not hit and it["kind"] == "link":
            for e in entries:
                if e["target"] == it["target"] and e["num"] not in {n for n, _ in matched}:
                    hit, how = (e, 0), "target"
                    break
        if not hit:
            report["new"].append(it)
            continue
        e, k = hit
        matched.add((e["num"], k))
        old_hash = e["hashes"][k] if k < len(e["hashes"]) else ""
        if how == "target":
            report["reworded"].append((e, it))
        if it["kind"] == "link" and e["target"] != it["target"]:
            report["retargeted"].append((e, it))
        elif it["kind"] == "inline" and old_hash != it["hash"]:
            report["changed"].append((e, it))
        else:
            report["ok"] += 1
    for e in entries:
        for k, q in enumerate(e["questions"]):
            if (e["num"], k) not in matched:
                report["removed"].append((e, q))

    # --accept: record the current manual version of reviewed entries
    if a.accept:
        for num in a.accept:
            e = next((x for x in entries if x["num"] == num), None)
            if not e:
                print(f"No manual entry {num}")
                continue
            hashes = []
            for q in e["questions"]:
                it = next((x for x in items if norm(x["question"]) == norm(q)), None)
                hashes.append(it["hash"] if it else (e["hashes"][e["questions"].index(q)] if e["hashes"] else ""))
            set_manual_block(e["path"], commit, e["questions"], e["target"], hashes)
            print(f"Accepted {e['path'].name}")
        return 0

    # ---- report
    print(f"OBIS Manual FAQ: {len(items)} questions, latest commit {commit} "
          f"(entries record: {', '.join(recorded) or 'none'}).")
    print(f"In sync: {report['ok']}\n")
    if report["new"]:
        print(f"NEW in the manual ({len(report['new'])}):")
        for it in report["new"]:
            print(f"  [{it['category']}] {it['question']}  ->  {it['target'] or 'inline answer'}")
    if report["retargeted"]:
        print(f"\nLINK CHANGED ({len(report['retargeted'])}):")
        for e, it in report["retargeted"]:
            print(f"  {e['path'].name}: {e['target']}  ->  {it['target']}")
    if report["reworded"]:
        print(f"\nQUESTION REWORDED in the manual ({len(report['reworded'])}), check the entry question:")
        for e, it in report["reworded"]:
            print(f"  {e['path'].name}: now \"{it['question']}\"")
    if report["changed"]:
        print(f"\nANSWER CHANGED in the manual ({len(report['changed'])}), review, then run --accept NNN:")
        for e, it in report["changed"]:
            print(f"  {e['path'].name}  (manual question: {it['question'][:70]})")
    if report["removed"]:
        print(f"\nREMOVED from the manual ({len(report['removed'])}):")
        for e, q in report["removed"]:
            print(f"  {e['path'].name}: {q[:80]}")
    if not a.skip_links:
        problems, skipped = check_links(items)
        print(f"\nLINK CHECK: {len(problems)} problem(s)"
              + (f", {skipped} known issue(s) ignored (see scripts/manual_faq_ignored_links.txt)" if skipped else ""))
        for p in problems:
            print("  " + p)

    # ---- apply
    if a.apply:
        print()
        if not entries:
            print("No entry from the OBIS Manual was found in _general_faqs/ in this copy, so every "
                  "Manual question would be created again. Nothing was written: check that the right "
                  "branch is checked out.")
            return 1
        for it in report["new"]:
            print("Created", create_entry(it, commit).name)
        for e, it in report["retargeted"]:
            old = MANUAL + e["target"] if not e["target"].startswith("http") else e["target"]
            new = MANUAL + it["target"] if not it["target"].startswith("http") else it["target"]
            text = e["path"].read_text().replace(old, new)
            e["path"].write_text(text)
            hashes = [it["hash"]]
            set_manual_block(e["path"], commit, e["questions"], it["target"], hashes)
            print("Updated link in", e["path"].name)
        for e, q in report["removed"]:
            add_verify(e["path"], f"the manual question \"{q}\" is no longer in the OBIS Manual FAQ. "
                       "Delete this entry, or keep it and remove this comment.")
            print("Flagged", e["path"].name)
        if report["changed"] or report["reworded"]:
            print("Entries with a changed answer or a reworded question are left for you to review.")
    elif any(report[k] for k in ("new", "retargeted", "removed")):
        print("\nRun again with --apply to write the new entries, link updates and removal flags.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
