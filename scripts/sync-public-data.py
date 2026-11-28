#!/usr/bin/env python3
"""Sync vocabulary and active lesson JSONs into public/data/ for static CDN fetch().

Keeps src/data/ intact for Python/Node importers and Vitest while ensuring Vite/Nitro
never bundles 87+ MB of lesson and vocabulary JSONs into the Cloudflare Worker SSR bundle.
"""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def sync_vocabulary() -> int:
    src_dir = ROOT / 'src/data/vocabulary'
    dst_dir = ROOT / 'public/data/vocabulary'
    dst_dir.mkdir(parents=True, exist_ok=True)
    count = 0
    for src in sorted(src_dir.glob('*.json')):
        if src.name == 'index.json':
            continue
        shutil.copy2(src, dst_dir / src.name)
        count += 1
    return count


def sync_lessons() -> int:
    src_dir = ROOT / 'src/data/study_lessons/lessons'
    dst_dir = ROOT / 'public/data/study_lessons/lessons'
    if dst_dir.exists():
        shutil.rmtree(dst_dir)
    count = 0
    for src in sorted(src_dir.rglob('*_LESSON_*/*.json')):
        rel = src.relative_to(src_dir)
        if 'legacy' in rel.parts:
            continue
        target = dst_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, target)
        count += 1
    return count


def main():
    v_count = sync_vocabulary()
    l_count = sync_lessons()
    print(f'Synced {v_count} vocabulary parts and {l_count} lesson JSON files to public/data/')


if __name__ == '__main__':
    main()
