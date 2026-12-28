#!/usr/bin/env bash
# Run on the Ubuntu host as the deployment user. No changes or restarts.
set -uo pipefail
failed=0
check() {
    local label=$1
    shift
    if "$@" >/dev/null; then printf 'PASS %s\n' "$label"
    else printf 'FAIL %s\n' "$label"; failed=1; fi
}
for unit in nginx.service localsetu-backend.service localsetu-deploy.timer localsetu-db-backup.timer; do
    check "$unit" systemctl is-active --quiet "$unit"
done
check "deployment result" test "$(systemctl show localsetu-deploy.service -p Result --value)" = success
check "backup result" test "$(systemctl show localsetu-db-backup.service -p Result --value)" = success
health() {
    curl -fsS --max-time 10 https://localsetu.in/api/health/ |
        python3 -c 'import json,sys; sys.exit(json.load(sys.stdin).get("success") is not True)'
}
check "public API" health
check "root disk below 90%" test "$(df -P / | awk 'NR==2 {gsub(/%/,"",$5);print $5}')" -lt 90
latest=$(sudo -n -u postgres find /var/backups/localsetu -maxdepth 1 -type f \
    -name 'localsetu_*.dump' -size +0c -printf '%T@ %p\n' | sort -nr | sed -n '1p')
if [[ -z "$latest" ]]; then
    echo 'FAIL no readable non-empty database dump'
    failed=1
else
    age=$(( $(date +%s) - ${latest%%.*} ))
    if (( age >= 0 && age <= 108000 )); then echo 'PASS dump within 30 hours'
    else echo 'FAIL backup timestamp outside 30 hours'; failed=1; fi
    check "backup archive directory readable" sudo -n -u postgres pg_restore --list "${latest#* }"
fi
exit "$failed"
