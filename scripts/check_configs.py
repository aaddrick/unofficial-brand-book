#!/usr/bin/env python3
"""Cheap gates for what a reviewer cannot see.

Fails if a manifest is malformed, the marketplace and plugin disagree on the
name, a skill, agent or command has broken frontmatter, or a file path the
plugin's prompts point at does not exist.

    python3 scripts/check_configs.py
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors: list[str] = []


def err(msg: str) -> None:
    errors.append(msg)


def load_json(rel: str) -> dict:
    try:
        return json.loads((ROOT / rel).read_text())
    except Exception as e:  # noqa: BLE001
        err(f"{rel}: {e}")
        return {}


def frontmatter(path: Path) -> dict[str, str]:
    text = path.read_text()
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        err(f"{path.relative_to(ROOT)}: no frontmatter")
        return {}
    fm = {}
    for line in m.group(1).splitlines():
        if ":" in line and not line.startswith(" "):
            k, v = line.split(":", 1)
            fm[k.strip()] = v.strip()
    if len(m.group(1)) > 1024:
        err(f"{path.relative_to(ROOT)}: frontmatter over 1024 characters")
    return fm


plugin = load_json(".claude-plugin/plugin.json")
market = load_json(".claude-plugin/marketplace.json")
name = plugin.get("name")

if not re.fullmatch(r"\d+\.\d+\.\d+", plugin.get("version", "")):
    err(".claude-plugin/plugin.json: version must be semver")
if market.get("name") != name:
    err(f"marketplace name {market.get('name')!r} != plugin name {name!r}")
entries = [p for p in market.get("plugins", []) if p.get("name") == name]
if len(entries) != 1:
    err(f"marketplace must list {name!r} exactly once")
elif entries[0].get("source") != "./":
    err("marketplace entry source must be './'")

# Skills: folder name matches frontmatter name, description present.
for skill in sorted((ROOT / "skills").glob("*/SKILL.md")):
    fm = frontmatter(skill)
    if fm.get("name") != skill.parent.name:
        err(f"{skill.relative_to(ROOT)}: name {fm.get('name')!r} != folder {skill.parent.name!r}")
    if not fm.get("description"):
        err(f"{skill.relative_to(ROOT)}: missing description")

# Agents: file name matches frontmatter name, description present.
agent_names = set()
for agent in sorted((ROOT / "agents").glob("*.md")):
    fm = frontmatter(agent)
    agent_names.add(fm.get("name"))
    if fm.get("name") != agent.stem:
        err(f"{agent.relative_to(ROOT)}: name {fm.get('name')!r} != file {agent.stem!r}")
    if not fm.get("description"):
        err(f"{agent.relative_to(ROOT)}: missing description")

# Commands: description present.
for cmd in sorted((ROOT / "commands").glob("*.md")):
    if not frontmatter(cmd).get("description"):
        err(f"{cmd.relative_to(ROOT)}: missing description")

# Every ${CLAUDE_PLUGIN_ROOT}/... path the prompts mention must exist.
for md in sorted(ROOT.glob("**/*.md")):
    if "node_modules" in md.parts:
        continue
    for ref in re.findall(r"\$\{CLAUDE_PLUGIN_ROOT\}/(\w[\w./-]*)", md.read_text()):
        if ref.endswith("node_modules"):
            continue
        if not (ROOT / ref).exists():
            err(f"{md.relative_to(ROOT)}: points at missing {ref}")

# Every agent the command launches must exist.
for cmd in sorted((ROOT / "commands").glob("*.md")):
    for ref in set(re.findall(r"`([a-z]+(?:-[a-z]+)+)` agent|\| `([a-z-]+)`", cmd.read_text())):
        n = ref[0] or ref[1]
        if n and n not in agent_names and n.endswith(("surveyor", "analyst", "researcher", "checker", "builder", "designer")):
            err(f"{cmd.relative_to(ROOT)}: launches unknown agent {n!r}")

if errors:
    for e in errors:
        print(f"FAIL {e}")
    sys.exit(1)
print(f"ok: {name} {plugin['version']}, {len(agent_names)} agents")
