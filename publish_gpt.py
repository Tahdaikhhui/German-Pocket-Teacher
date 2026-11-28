#!/usr/bin/env python3
"""Verified, owner-authenticated bulk publication of German Pocket Teacher V20.9.
Uses local Git and GitHub CLI; never asks for or stores a personal access token.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import subprocess
import tempfile
import time
import urllib.parse
import urllib.request
import zipfile

REPO = 'Tahdaikhhui/German-Pocket-Teacher'
REMOTE = 'https://github.com/' + REPO + '.git'
PAGES = 'https://tahdaikhhui.github.io/German-Pocket-Teacher/'
HERE = Path(__file__).resolve().parent
MANIFEST = HERE / 'pages-import-manifest.json'
EXPECTED_COUNT, EXPECTED_AUDIO = 956, 416


def sha256(path):
    with path.open('rb') as f:
        h = hashlib.sha256()
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
        return h.hexdigest()


def inventory(root):
    files = {}
    for path in sorted(root.rglob('*')):
        if path.is_symlink():
            raise RuntimeError(f'Unexpected symbolic link: {path}')
        if not path.is_file():
            continue
        size = path.stat().st_size
        git_hash = hashlib.sha1(f'blob {size}\0'.encode('ascii'))
        digest = hashlib.sha256()
        with path.open('rb') as f:
            for block in iter(lambda: f.read(1024 * 1024), b''):
                git_hash.update(block)
                digest.update(block)
        files[path.relative_to(root).as_posix()] = {
            'size': size, 'sha256': digest.hexdigest(), 'git_sha': git_hash.hexdigest()}
    return files


def prepare(archive_dir, target):
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    if len(manifest) != 8:
        raise RuntimeError('Unexpected archive manifest.')
    seen = set()
    folded = set()
    for part in manifest:
        path = archive_dir / part['name']
        if not path.is_file():
            raise RuntimeError(f'Missing archive: {path.name}')
        if sha256(path) != part['sha256']:
            raise RuntimeError(f'Archive checksum mismatch: {path.name}')
        print(f'Verified archive: {path.name}', flush=True)
        with zipfile.ZipFile(path) as z:
            count = 0
            for entry in z.infolist():
                if entry.is_dir():
                    continue
                name = entry.filename
                rel = PurePosixPath(name)
                mode = (entry.external_attr >> 16) & 0xffff
                if (rel.is_absolute() or '..' in rel.parts or '\\' in name or ':' in name
                        or name in seen or name.casefold() in folded or stat.S_ISLNK(mode)
                        or any(part in ('.git',) for part in rel.parts)
                        or entry.file_size >= 100 * 1024 * 1024):
                    raise RuntimeError(f'Unsafe, duplicate or oversize archive path: {name}')
                seen.add(name)
                folded.add(name.casefold())
                count += 1
                out = target.joinpath(*rel.parts)
                out.parent.mkdir(parents=True, exist_ok=True)
                with z.open(entry) as src, out.open('xb') as dst:
                    shutil.copyfileobj(src, dst, 1024 * 1024)
            if count != part['files']:
                raise RuntimeError(f'Unexpected archive file count: {path.name}')
    files = inventory(target)
    if len(files) != EXPECTED_COUNT or sum(p.endswith('.mp3') for p in files) != EXPECTED_AUDIO:
        raise RuntimeError('Incomplete website or audio inventory.')
    for p in ('index.html', '.nojekyll', 'release.json', 'data/lexicon.v2.json',
              'data/mastery-deck.json', 'data/speech-de.json', 'data/speech-en.json'):
        if p not in files:
            raise RuntimeError(f'Missing essential file: {p}')
    if '/German-Pocket-Teacher/' not in (target/'index.html').read_text(encoding='utf-8'):
        raise RuntimeError('Wrong hosting edition: repository base path missing.')
    print(f'Complete site verified: {len(files)} files, {EXPECTED_AUDIO} MP3 files, '
          f'{sum(x["size"] for x in files.values()):,} bytes.', flush=True)
    return files


def run(cmd, *, cwd=None, capture=False, check=True, input_text=None):
    r = subprocess.run([str(v) for v in cmd], cwd=cwd, text=True, encoding='utf-8',
                       errors='replace', input=input_text,
                       stdout=subprocess.PIPE if capture else None,
                       stderr=subprocess.PIPE if capture else None)
    if check and r.returncode:
        detail = (r.stderr or '').strip() if capture else ''
        raise RuntimeError(f'{Path(str(cmd[0])).name} failed (exit {r.returncode}). {detail}')
    return r


def find_program(name):
    found = shutil.which(name)
    if found:
        return found
    if os.name == 'nt':
        if name == 'git':
            candidates = list((Path(os.environ.get('LOCALAPPDATA', ''))/'GitHubDesktop').glob('app-*/resources/app/git/cmd/git.exe'))
            candidates += [Path(os.environ.get('ProgramFiles', 'C:/Program Files'))/'Git/cmd/git.exe']
        else:
            candidates = [Path(os.environ.get('ProgramFiles', 'C:/Program Files'))/'GitHub CLI/gh.exe']
        for p in reversed(candidates):
            if p.is_file():
                return str(p)
    raise RuntimeError(f'{name} not installed. Install Git and GitHub CLI from https://git-scm.com/downloads and https://cli.github.com/ then rerun.')


def git(gitexe, root, *args, **kwargs):
    return run([gitexe, '-c', 'core.autocrlf=false', '-C', root, *args], **kwargs)


def gh(ghcli, *args, **kwargs):
    return run([ghcli, *args], **kwargs)


def authenticate(ghcli):
    if gh(ghcli, 'auth', 'status', '--hostname', 'github.com', capture=True, check=False).returncode:
        print('Sign in to GitHub in the browser window using your own account.')
        gh(ghcli, 'auth', 'login', '--hostname', 'github.com', '--git-protocol', 'https', '--web')
    identity = json.loads(gh(ghcli, 'api', 'user', capture=True).stdout)
    if identity['login'].casefold() != REPO.split('/')[0].casefold():
        raise RuntimeError('Authenticated GitHub account is not the expected repository owner. Switch accounts using gh auth switch.')
    meta = json.loads(gh(ghcli, 'api', 'repos/'+REPO, capture=True).stdout)
    if not meta.get('permissions', {}).get('admin') or meta.get('default_branch') != 'main' or meta.get('private'):
        raise RuntimeError('Expected public repository with owner administration and default branch main.')
    gh(ghcli, 'auth', 'setup-git', '--hostname', 'github.com')
    return identity


def check_origin(url):
    return url.strip().lower().removesuffix('.git') in (
        ('https://github.com/'+REPO).lower(), ('git@github.com:'+REPO).lower(),
        ('ssh://git@github.com/'+REPO).lower())


def stage_site(gitexe, root, source, expected, identity, clone_remote=REMOTE, local_test=False):
    if not root.exists():
        root.parent.mkdir(parents=True, exist_ok=True)
        run([gitexe, '-c', 'core.autocrlf=false', 'clone', '--branch', 'main', '--single-branch', clone_remote, root])
    if not (root/'.git').exists():
        raise RuntimeError('Selected destination is not a Git clone.')
    url = git(gitexe, root, 'remote', 'get-url', 'origin', capture=True).stdout
    if not local_test and not check_origin(url):
        raise RuntimeError('Wrong repository origin. No files changed.')
    if git(gitexe, root, 'branch', '--show-current', capture=True).stdout.strip() != 'main':
        raise RuntimeError('Repository must be on main. No branch changes made.')
    if git(gitexe, root, 'status', '--porcelain', capture=True).stdout.strip():
        raise RuntimeError('Local clone has uncommitted changes. Use a fresh clone directory; no changes were overwritten.')
    git(gitexe, root, 'pull', '--ff-only', 'origin', 'main')
    docs = root/'docs'
    if docs.exists():
        if inventory(docs) != expected:
            raise RuntimeError('Existing docs/ differs from the verified release; refusing to overwrite.')
        print('The exact website is already present locally.')
    else:
        shutil.copytree(source, docs)
    # Keep the public README's description aligned with the imported source.
    readme = root/'README.md'
    changed_readme = False
    if readme.is_file():
        old = readme.read_text(encoding='utf-8')
        new = old.replace('portfolio documentation and screenshots published; repository-subpath build prepared and statically audited. Complete site import and live Pages activation pending.',
                          'the complete academy build is included in `docs/`. GitHub Pages settings and the live address provide deployment status.')
        new = new.replace('A repository-based Pages deployment requires adapting root-relative asset and navigation paths.',
                          'The repository-based Pages build adapts root-relative asset and navigation paths.')
        if new != old:
            readme.write_text(new, encoding='utf-8', newline='\n')
            changed_readme = True
    git(gitexe, root, 'add', '-f', '--', 'docs')
    if changed_readme:
        git(gitexe, root, 'add', '--', 'README.md')
    tracked = set(git(gitexe, root, 'ls-files', '-z', '--', 'docs', capture=True).stdout.split('\0')) - {''}
    if tracked != {'docs/'+p for p in expected}:
        raise RuntimeError('Staged site inventory mismatch. No push attempted.')
    staged = git(gitexe, root, 'diff', '--cached', '--name-only', '-z', capture=True).stdout.split('\0')
    if any(p and p != 'README.md' and not p.startswith('docs/') for p in staged):
        raise RuntimeError('Unexpected staged content; no push attempted.')
    if not git(gitexe, root, 'config', 'user.name', capture=True, check=False).stdout.strip():
        git(gitexe, root, 'config', '--local', 'user.name', identity['login'])
    if not git(gitexe, root, 'config', 'user.email', capture=True, check=False).stdout.strip():
        git(gitexe, root, 'config', '--local', 'user.email', f'{identity["id"]}+{identity["login"]}@users.noreply.github.com')
    diff = git(gitexe, root, 'diff', '--cached', '--quiet', check=False).returncode
    if diff == 1:
        git(gitexe, root, 'commit', '-m', 'Publish complete German Pocket Teacher academy and bilingual audio')
    elif diff != 0:
        raise RuntimeError('Unable to inspect staged Git changes.')
    head = git(gitexe, root, 'rev-parse', 'HEAD', capture=True).stdout.strip()
    # Verify every Git blob before it is sent; no unreviewed additional content is staged.
    tree_raw = git(gitexe, root, 'ls-tree', '-r', '-z', head, '--', 'docs', capture=True).stdout
    actual = {}
    for item in tree_raw.split('\0'):
        if item:
            meta, path = item.split('\t', 1)
            actual[path[5:]] = meta.split()[2]
    if actual != {p: d['git_sha'] for p, d in expected.items()}:
        raise RuntimeError('Committed file hashes differ from the verified source. No push attempted.')
    return head


def verify_remote(ghcli, expected, head):
    ref = json.loads(gh(ghcli, 'api', 'repos/'+REPO+'/git/ref/heads/main', capture=True).stdout)
    if ref['object']['sha'] != head:
        raise RuntimeError('Remote main does not point to the expected commit.')
    commit = json.loads(gh(ghcli, 'api', 'repos/'+REPO+'/git/commits/'+head, capture=True).stdout)
    tree = json.loads(gh(ghcli, 'api', 'repos/'+REPO+'/git/trees/'+commit['tree']['sha']+'?recursive=1', capture=True).stdout)
    if tree.get('truncated'):
        raise RuntimeError('GitHub returned a truncated tree. Cannot certify full remote inventory.')
    actual = {x['path'][5:]: (x['sha'], x.get('size')) for x in tree['tree']
              if x['type']=='blob' and x['path'].startswith('docs/')}
    if actual != {p: (d['git_sha'], d['size']) for p, d in expected.items()}:
        raise RuntimeError('Remote GitHub file inventory does not match the complete site.')
    print(f'REMOTE VERIFIED: {len(actual)} exact files in main at {head}.', flush=True)


def configure_pages(ghcli):
    endpoint = 'repos/'+REPO+'/pages'
    result = gh(ghcli, 'api', endpoint, capture=True, check=False)
    body = {'build_type':'legacy', 'source':{'branch':'main', 'path':'/docs'}}
    if result.returncode:
        if '404' not in (result.stderr+' '+result.stdout):
            raise RuntimeError('Cannot read Pages settings. Check owner authorization. '+result.stderr.strip())
        gh(ghcli, 'api', '--method', 'POST', endpoint, '--input', '-', input_text=json.dumps(body), capture=True)
    else:
        current = json.loads(result.stdout)
        if current.get('cname'):
            raise RuntimeError('Custom domain already set; no Pages configuration changed. Review repository Pages settings.')
        if current.get('source') != body['source'] or current.get('build_type') != 'legacy':
            gh(ghcli, 'api', '--method', 'PUT', endpoint, '--input', '-', input_text=json.dumps(body), capture=True)
    current = json.loads(gh(ghcli, 'api', endpoint, capture=True).stdout)
    if current.get('source') != body['source'] or current.get('build_type') != 'legacy':
        raise RuntimeError('Pages did not return the requested source configuration.')
    if current.get('html_url', '').rstrip('/') != PAGES.rstrip('/'):
        raise RuntimeError('Unexpected Pages address. Check repository settings.')
    print('PAGES CONFIGURATION VERIFIED: main /docs', flush=True)


def verify_live(expected, seconds):
    paths = ['release.json', 'index.html', 'courses/A1/index.html', 'library/index.html',
             'mastery/index.html', 'certification/academy/index.html', 'js/app.js',
             'data/lexicon.v2.json', 'data/mastery-deck.json', 'assets/speech/de-0000.mp3',
             'assets/speech/en-0000.mp3']
    paths = [p for p in paths if p in expected]
    end = time.monotonic()+seconds
    done = set()
    while True:
        # Each sampled response is compared byte-for-byte against the release inventory.
        for path in paths:
            if path in done:
                continue
            url = PAGES + urllib.parse.quote(path, safe='/') + '?release=20.9.0'
            try:
                req = urllib.request.Request(url, headers={'User-Agent':'GermanPocketTeacher-ReleaseCheck/1.0', 'Cache-Control':'no-cache'})
                with urllib.request.urlopen(req, timeout=20) as res:
                    if not res.geturl().startswith(PAGES):
                        raise RuntimeError('Unexpected redirect.')
                    h = hashlib.sha256()
                    for block in iter(lambda: res.read(1024*1024), b''):
                        h.update(block)
                if h.hexdigest() == expected[path]['sha256']:
                    done.add(path)
                    print('LIVE verified:', path, flush=True)
            except Exception:
                pass
        if len(done) == len(paths):
            print(f'LIVE FILE VERIFICATION PASSED: {len(done)}/{len(paths)}.', flush=True)
            return True
        if time.monotonic() >= end:
            print(f'Live verification incomplete: {len(done)}/{len(paths)}. Check Pages build status. Missing or mismatched:', ', '.join(p for p in paths if p not in done))
            return False
        print(f'Pages publishing: {len(done)}/{len(paths)} live samples verified.', flush=True)
        time.sleep(15)


def choose_archives():
    first = 'GPT-V20.9-GitHub-Pages-Website.zip'
    for p in (Path.cwd(), HERE, Path.home()/'Downloads'):
        if (p/first).is_file():
            return p
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk(); root.withdraw()
        chosen = filedialog.askdirectory(title='Select the folder containing the prepared website ZIP and seven audio ZIPs')
        root.destroy()
        if chosen:
            return Path(chosen)
    except Exception:
        pass
    return Path(input('Folder containing the eight verified GitHub Pages ZIPs: ').strip().strip('"'))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--archives', type=Path)
    p.add_argument('--repo-dir', type=Path, default=Path.home()/'Documents'/'German-Pocket-Teacher-Publish')
    p.add_argument('--verify-only', action='store_true')
    p.add_argument('--live-check-seconds', type=int, default=300)
    args = p.parse_args()
    archive_dir = (args.archives or choose_archives()).resolve()
    with tempfile.TemporaryDirectory(prefix='gpt-pages-') as tmp:
        source = Path(tmp)/'site'; source.mkdir()
        expected = prepare(archive_dir, source)
        if args.verify_only:
            print('VERIFY ONLY: no remote or local repository changes.')
            return 0
        print('\nThis will publish the complete academy in the PUBLIC repository '+REPO+'.')
        print('Third-party dataset redistribution and licensing remain your responsibility. Proceed only after reviewing applicable rights.')
        if input('Type PUBLISH to continue: ').strip() != 'PUBLISH':
            print('Cancelled; no repository changes.'); return 1
        gitexe, ghcli = find_program('git'), find_program('gh')
        identity = authenticate(ghcli)
        repo = args.repo_dir.resolve()
        head = stage_site(gitexe, repo, source, expected, identity)
        git(gitexe, repo, 'push', 'origin', 'HEAD:main')
        verify_remote(ghcli, expected, head)
        configure_pages(ghcli)
        ok = verify_live(expected, max(0, args.live_check_seconds))
        print('Repository:', 'https://github.com/'+REPO)
        print('Pages:', PAGES)
        print('Manual learner interaction and audible output still require real-device testing.')
        return 0 if ok else 2

if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (RuntimeError, OSError, ValueError, zipfile.BadZipFile) as e:
        print('\nSTOPPED:', e)
        raise SystemExit(1)
