#!/usr/bin/env bash
# Обратимая установка ProjectDocs2 в глобальный конфиг OpenCode V2.
# Добавляет одну строку в массив "plugins" с резервной копией конфига.
set -euo pipefail

PLUGIN_ENTRY='"/home/v/projects/ProjectDocs2"'
CONFIG="${1:-$HOME/.config-oc2/opencode/opencode.jsonc}"
SELF_DIR="$(cd "$(dirname "$0")" && pwd)"

if [ ! -f "$CONFIG" ]; then
  echo "ОШИБКА: конфиг не найден: $CONFIG" >&2
  exit 1
fi

if grep -Fq "$PLUGIN_ENTRY" "$CONFIG"; then
  echo "Уже установлено: $PLUGIN_ENTRY уже есть в $CONFIG"
  exit 0
fi

STAMP="$(date +%Y%m%dT%H%M%S)"
BACKUP="$CONFIG.projectdocs2-backup-$STAMP"
cp -p "$CONFIG" "$BACKUP"
echo "Резервная копия: $BACKUP"

python3 - "$CONFIG" "$PLUGIN_ENTRY" <<'PY'
import re, sys

path, entry = sys.argv[1], sys.argv[2]
with open(path, encoding="utf-8") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if re.match(r'^\s*"plugins"\s*:\s*\[\s*$', line):
        indent = re.match(r"^(\s*)", line).group(1) + "  "
        lines.insert(i + 1, f"{indent}{entry},\n")
        break
else:
    sys.exit('ОШИБКА: не найден многострочный блок "plugins": [ в конфиге')

with open(path, "w", encoding="utf-8") as f:
    f.writelines(lines)
PY

if ! grep -Fq "$PLUGIN_ENTRY" "$CONFIG"; then
  echo "ОШИБКА: запись не появилась в конфиге" >&2
  exit 1
fi

echo "Установлено: $PLUGIN_ENTRY добавлен в $CONFIG"
echo "Откат: bash $SELF_DIR/uninstall-global.sh $CONFIG"
