#!/usr/bin/env python3
"""Static motion-debt scan for the Luyện Là Đậu frontend (stdlib only).

    python motion_audit.py src
    python motion_audit.py src --json docs/motion/baseline.json
    python motion_audit.py src --json docs/motion/after.json --compare docs/motion/baseline.json

Heuristic, line-based. Findings are pointers for review, not proof of a bug.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(errors="replace")
from collections import Counter, defaultdict
from pathlib import Path

LAYOUT_PROPS = r"(?:width|height|top|left|right|bottom|margin(?:-\w+)?|padding(?:-\w+)?|font-size|max-height|max-width)"
RULES = {
    "transition_all": (re.compile(r"transition\s*:\s*all\b|transition-property\s*:\s*all\b"),
                       "transition: all - list explicit properties"),
    "tw_transition_all": (re.compile(r"\btransition-all\b"), "Tailwind transition-all - use transition-[...] / transition-colors"),
    "layout_transition": (re.compile(rf"transition(?:-property)?\s*:[^;]*\b{LAYOUT_PROPS}\b"),
                          "transition on a layout property - use transform/scale or grid rows"),
    "plain_ease": (re.compile(r"(?:transition|animation)(?:-timing-function)?\s*:[^;]*\b(?:ease|ease-in-out|ease-out|ease-in)\b(?![-\w])"),
                   "plain CSS ease keyword - use var(--ease-*) token"),
    "hardcoded_duration": (re.compile(r"(?:transition|animation)(?:-duration)?\s*:[^;]*\b\d*\.?\d+m?s\b"),
                           "hard-coded duration - use var(--dur-*) token"),
    "bounce": (re.compile(r"\banimate-bounce\b|cubic-bezier\([^)]*-?\d*\.?\d+\s*,\s*-?\d*\.?\d+\s*,\s*-?\d*\.?\d+\s*,\s*1\.[1-9]"),
               "bounce/overshoot - not part of the motion language"),
    "will_change": (re.compile(r"will-change\s*:"), "will-change - only while animating"),
}
TOKEN_FILE_HINT = "motion.css"
KEYFRAMES = re.compile(r"@keyframes\s+([\w-]+)")
KEYFRAME_LAYOUT = re.compile(rf"^\s*{LAYOUT_PROPS}\s*:")
REDUCED = re.compile(r"prefers-reduced-motion")
ANIM_USE = re.compile(r"\banimation(?:-name)?\s*:|\btransition\s*:|\banimate-[\w-]+")
VIEW_TRANSITION = re.compile(r"viewTransition|view-transition-name|startViewTransition")


def scan(root: Path):
    findings = defaultdict(list)  # rule -> [(file, line, text)]
    files_with_motion, files_with_reduced = set(), set()
    keyframes = Counter()
    keyframe_layout = []
    global_reduced = False
    view_transitions = 0

    for path in sorted(root.rglob("*")):
        if path.suffix not in {".css", ".tsx", ".ts", ".jsx", ".js"} or "node_modules" in path.parts:
            continue
        rel = str(path.relative_to(root.parent)).replace("\\", "/")
        try:
            lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
        except OSError:
            continue
        in_kf, depth = None, 0
        text = "\n".join(lines)
        if REDUCED.search(text):
            files_with_reduced.add(rel)
            if path.name == TOKEN_FILE_HINT or re.search(r"prefers-reduced-motion[^{]*\{\s*\*", text):
                global_reduced = True
        view_transitions += len(VIEW_TRANSITION.findall(text))
        is_token_file = path.name == TOKEN_FILE_HINT
        for i, line in enumerate(lines, 1):
            if ANIM_USE.search(line):
                files_with_motion.add(rel)
            m = KEYFRAMES.search(line)
            if m:
                keyframes[m.group(1)] += 1
                in_kf, depth = m.group(1), 0
            if in_kf:
                depth += line.count("{") - line.count("}")
                if KEYFRAME_LAYOUT.search(line):
                    keyframe_layout.append((rel, i, f"@keyframes {in_kf}: {line.strip()}"))
                if depth <= 0 and "}" in line and not m:
                    in_kf = None
            for rule, (rx, _) in RULES.items():
                if is_token_file and rule in ("hardcoded_duration",):
                    continue
                if rule in ("transition_all", "layout_transition", "plain_ease", "hardcoded_duration", "will_change") and path.suffix != ".css" and "style" not in line and ":" not in line:
                    continue
                probe = re.sub(r"var\([^)]*\)", "", line) if rule == "hardcoded_duration" else line
                if rx.search(probe):
                    findings[rule].append((rel, i, line.strip()[:140]))

    findings["keyframe_layout"] = keyframe_layout
    missing_reduced = sorted(files_with_motion - files_with_reduced) if not global_reduced else []
    duplicated_kf = {k: v for k, v in keyframes.items() if v > 1}
    return {
        "counts": {r: len(v) for r, v in findings.items()},
        "files_with_motion": len(files_with_motion),
        "files_with_reduced_motion": len(files_with_reduced),
        "global_reduced_motion_guard": global_reduced,
        "files_missing_reduced_motion": missing_reduced,
        "keyframes_total": sum(keyframes.values()),
        "duplicate_keyframes": duplicated_kf,
        "view_transition_refs": view_transitions,
        "findings": {r: [{"file": f, "line": l, "text": t} for f, l, t in v] for r, v in findings.items()},
    }


DESCRIPTIONS = {**{k: v[1] for k, v in RULES.items()},
                "keyframe_layout": "@keyframes animating a layout property"}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("root", nargs="?", default="src")
    ap.add_argument("--json", help="write full report here")
    ap.add_argument("--compare", help="previous JSON report to diff counts against")
    ap.add_argument("--top", type=int, default=8, help="top files per rule to print")
    a = ap.parse_args()

    root = Path(a.root).resolve()
    if not root.is_dir():
        print(f"not a directory: {root}", file=sys.stderr)
        return 1
    rep = scan(root)
    prev = None
    if a.compare and os.path.exists(a.compare):
        prev = json.load(open(a.compare, encoding="utf-8"))

    print(f"Motion audit - {root}")
    print(f"  files with motion: {rep['files_with_motion']}, with reduced-motion: {rep['files_with_reduced_motion']}"
          f", global guard: {'yes' if rep['global_reduced_motion_guard'] else 'NO'}")
    print(f"  @keyframes: {rep['keyframes_total']}, duplicated names: {len(rep['duplicate_keyframes'])}"
          f", view-transition refs: {rep['view_transition_refs']}\n")
    print(f"  {'rule':<20} {'count':>6} {'delta':>6}  meaning")
    for rule in list(RULES) + ["keyframe_layout"]:
        n = rep["counts"].get(rule, 0)
        delta = ""
        if prev:
            d = n - prev["counts"].get(rule, 0)
            delta = f"{d:+d}"
        print(f"  {rule:<20} {n:>6} {delta:>6}  {DESCRIPTIONS[rule]}")

    if rep["duplicate_keyframes"]:
        print("\n  duplicate @keyframes (later definition wins - consolidate):",
              ", ".join(f"{k}x{v}" for k, v in sorted(rep["duplicate_keyframes"].items())))
    if rep["files_missing_reduced_motion"]:
        print(f"\n  files with motion but no reduced-motion rule ({len(rep['files_missing_reduced_motion'])}):")
        for f in rep["files_missing_reduced_motion"][: a.top]:
            print(f"    {f}")

    print("\n  hotspots (files with most findings):")
    per_file = Counter(x["file"] for v in rep["findings"].values() for x in v)
    for f, n in per_file.most_common(a.top):
        print(f"    {n:>5}  {f}")

    if a.json:
        os.makedirs(os.path.dirname(os.path.abspath(a.json)) or ".", exist_ok=True)
        with open(a.json, "w", encoding="utf-8") as fh:
            json.dump(rep, fh, indent=2, ensure_ascii=False)
        print(f"\n  JSON: {a.json}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
