"""Run as ubuntu on the production host. Changes only the timer's script."""
import fcntl
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time

deploy = Path.home() / "localsetu-deploy"
repo = Path("/var/www/localsetu")

def git(*args):
    return subprocess.check_output(["git", *args], cwd=repo, text=True).strip()

def upgrade(source):
    def replace_section(start, end, body):
        nonlocal source
        if source.count(start) != 1 or source.count(end) != 1:
            raise SystemExit("Unexpected deployment script. No change.")
        a = source.index(start)
        b = source.index(end, a)
        source = source[:a] + body + source[b:]

    replace_section('# Restrict this rollout', 'if git cat-file -e "$TARGET:backend/config/production.py"', '''
# Require the same commit on main and the successful CI pointer.
verify_release() {
    local refs live passed
    refs=$(git -C /var/www/localsetu ls-remote --exit-code origin refs/heads/main refs/heads/ci-approved) || return 1
    live=$(echo "$refs" | awk '$2=="refs/heads/main" {print $1}')
    passed=$(echo "$refs" | awk '$2=="refs/heads/ci-approved" {print $1}')
    [ -n "$TARGET" ] && [ "$live" = "$TARGET" ] && [ "$passed" = "$TARGET" ]
}
if ! verify_release; then
    echo "Waiting for successful CI on current main."
    exit 0
fi

''')
    replace_section('# Reviewed Phase 11 release', 'BUILD=$(mktemp -d)', '''
# Repeat the check before touching the database or switching code.
''')
    for marker in ('    echo "Creating database backup..."', 'git merge --ff-only "$TARGET"'):
        if source.count(marker) != 1:
            raise SystemExit("Unexpected release sequence. No change.")
        source = source.replace(marker, 'verify_release || { echo "Release changed; stopping."; exit 1; }\n' + marker if 'backup' in marker else 'if [ "$BACKEND" != true ]; then verify_release || exit 1; fi\n' + marker)
    for marker in ('flock -n 9', 'localsetu-db-backup.service', 'rollback()', 'X-Forwarded-Proto', 'manage.py migrate', 'pip install', 'set -e'):
        if marker not in source:
            raise SystemExit("Missing safeguard: " + marker)
    return source

def install():
    os.umask(0o077)
    with (deploy / "deploy.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        script = deploy / "deploy.sh"
        original = script.read_text()
        repair = 'verify_release()' in original
        if repair:
            old = 'refs=$(git ls-remote --exit-code origin refs/heads/main refs/heads/ci-approved)'
            fixed = old.replace('git ls-remote', 'git -C /var/www/localsetu ls-remote')
            if fixed in original:
                print("CI gate already fixed.")
                return
            if original.count(old) != 1:
                raise SystemExit("Unexpected CI gate. No change.")
            updated = original.replace(old, fixed)
        else:
            updated = upgrade(original)
        if git("branch", "--show-current") != "main":
            raise SystemExit("Expected main")
        head = git("rev-parse", "HEAD")
        if head != (deploy / "deployed-commit").read_text().strip():
            raise SystemExit("Deployment state mismatch")
        refs = dict(line.split()[::-1] for line in git("ls-remote", "origin", "refs/heads/main", "refs/heads/ci-approved").splitlines())
        target = refs.get("refs/heads/main")
        if not target or refs.get("refs/heads/ci-approved") != target:
            raise SystemExit("Wait for successful CI before installation")
        git("fetch", "origin", "main")
        if git("rev-parse", "FETCH_HEAD") != target:
            raise SystemExit("Main changed; retry")
        git("merge-base", "--is-ancestor", head, target)
        if not repair:
            git("diff", "--quiet", head, target, "--", "backend", "frontend")
        with tempfile.NamedTemporaryFile(dir=deploy, mode="w", delete=False) as f:
            f.write(updated)
        candidate = Path(f.name)
        try:
            candidate.chmod(0o700)
            subprocess.run(["bash", "-n", str(candidate)], check=True)
            backup = deploy / ("deploy.sh.pre-ci-gate-" + str(time.time_ns()))
            shutil.copy2(script, backup)
            os.replace(candidate, script)
            print("CI gate installed. Backup:", backup.name)
        finally:
            candidate.unlink(missing_ok=True)

if __name__ == "__main__":
    install()
