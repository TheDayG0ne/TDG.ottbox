#!/usr/bin/env python3
"""Chunk-push a large SDK tree into a git repo in directory-sized batches.

Usage:
  python3 sdks/chunk_push_sdk.py SRC DST REMOTE BRANCH [LIMIT_MB]

- SRC: local SDK/source tree to copy from
- DST: git working repo (already initialized, remote set)
- LIMIT_MB: max chunk size before splitting into children (default 300)

Designed for huge SDK trees: commits/pushes per chunk so GitHub accepts it.
Resume-safe: skips chunks whose commit message already exists in DST git log.
"""
import os, subprocess, sys
from pathlib import Path

SRC = Path(sys.argv[1]).resolve()
DST = Path(sys.argv[2]).resolve()
REMOTE = sys.argv[3] if len(sys.argv) > 3 else 'origin'
BRANCH = sys.argv[4] if len(sys.argv) > 4 else 'master'
LIMIT_MB = int(sys.argv[5]) if len(sys.argv) > 5 else 300


def run(cmd, cwd=DST, check=True):
    print('+', ' '.join(cmd), flush=True)
    r = subprocess.run(cmd, cwd=cwd)
    if check and r.returncode != 0:
        sys.exit(r.returncode)
    return r.returncode


def du_mb(path: Path) -> int:
    try:
        total = 0
        if path.is_file() or (path.is_symlink() and not path.is_dir()):
            return max(1, path.stat().st_size // 1024 // 1024)
        for root, dirs, files in os.walk(path, followlinks=False):
            for f in files:
                fp = os.path.join(root, f)
                try:
                    total += os.path.getsize(fp)
                except OSError:
                    pass
        return max(1, total // 1024 // 1024)
    except Exception:
        return LIMIT_MB + 1


def collect_chunks(path: Path):
    rel = path.relative_to(SRC)
    try:
        is_file = path.is_file()
        is_dir = path.is_dir()
    except PermissionError:
        print(f'SKIP permission denied: {rel}', flush=True)
        return []
    if path.is_symlink() and not path.exists():
        print(f'SKIP broken symlink: {rel}', flush=True)
        return []
    if is_file or (path.is_symlink() and not is_dir):
        try:
            return [(str(rel), du_mb(path))]
        except Exception as e:
            print(f'SKIP {rel}: {e}', flush=True)
            return []
    if not is_dir:
        print(f'SKIP special: {rel}', flush=True)
        return []
    try:
        size = du_mb(path)
    except Exception as e:
        print(f'SKIP du failed {rel}: {e}', flush=True)
        return []
    if size <= LIMIT_MB:
        return [(str(rel), size)]
    try:
        items = sorted(path.iterdir(), key=lambda p: p.name)
    except PermissionError:
        print(f'SKIP permission denied dir: {rel}', flush=True)
        return []
    chunks = []
    for item in items:
        chunks.extend(collect_chunks(item))
    return chunks


def commit_and_push(msg: str):
    rc = run(['git', 'commit', '-m', msg], check=False)
    if rc != 0:
        print('nothing to commit, skip', flush=True)
        return
    rc = run(['git', 'push', '-u', REMOTE, BRANCH, '--force'], check=False)
    if rc != 0:
        print('push failed, retrying once...', flush=True)
        run(['git', 'push', '-u', REMOTE, BRANCH, '--force'])


def main():
    top = sorted(SRC.iterdir(), key=lambda p: p.name)
    chunks = []
    top_files = []
    for e in top:
        if e.name == '.git':
            continue
        try:
            is_dir = e.is_dir() and not e.is_symlink()
        except PermissionError:
            print(f'SKIP permission denied top: {e.name}', flush=True)
            continue
        if is_dir:
            chunks.extend(collect_chunks(e))
        else:
            top_files.append(e)
    if top_files:
        chunks.insert(0, ('__TOP_FILES__', sum(du_mb(f) for f in top_files)))

    print(f'Total chunks: {len(chunks)}', flush=True)
    for i, (p, s) in enumerate(chunks, 1):
        print(f'[{i}/{len(chunks)}] {p} ({s}MB)', flush=True)

    existing = subprocess.check_output(['git', 'log', '--format=%s'], cwd=DST, text=True)
    for i, (p, s) in enumerate(chunks, 1):
        label = 'top-level files' if p == '__TOP_FILES__' else p
        msg = f'Add top-level files ({len(top_files)} files)' if p == '__TOP_FILES__' else f'Add {label}'
        if msg in existing:
            print(f'=== CHUNK {i}/{len(chunks)}: {label} === SKIP (already committed)', flush=True)
            continue
        print(f'\n=== CHUNK {i}/{len(chunks)}: {label} ===', flush=True)
        if p == '__TOP_FILES__':
            for f in top_files:
                dst = DST / f.name
                dst.parent.mkdir(parents=True, exist_ok=True)
                run(['rsync', '-a', str(f), str(dst)])
        else:
            srcp = SRC / p
            dstp = DST / p
            dstp.parent.mkdir(parents=True, exist_ok=True)
            if srcp.is_dir() and not srcp.is_symlink():
                run(['rsync', '-a', str(srcp) + '/', str(dstp) + '/'])
            else:
                run(['rsync', '-a', str(srcp), str(dstp)])
        run(['git', 'add', '-A'])
        commit_and_push(msg)

    print('\nALL DONE', flush=True)


if __name__ == '__main__':
    main()
