#!/usr/bin/env bash
# Обратимое удаление ProjectDocs2 из глобального конфига OpenCode V2.
# Убирает только строку плагина; остальное содержимое не трогает.
set -euo pipefail

PLUGIN_ENTRY='"/home/v/projects/ProjectDocs2"'
CONFIG="${1:-$HOME/.config-oc2/opencode/opencode.jsonc}"

if [ ! -f "$CONFIG" ]; then
  echo "ОШИБКА: конфиг не найден: $CONFIG" >&2
  exit 1
fi

if ! grep -Fq "$PLUGIN_ENTRY" "$CONFIG"; then
  echo "Не установлено: записи $PLUGIN_ENTRY в $CONFIG нет"
  exit 0
fi

STAMP="$(date +%Y%m%dT%H%M%S)"
BACKUP="$CONFIG.projectdocs2-uninstall-backup-$STAMP"
cp -p "$CONFIG" "$BACKUP"
echo "Резервная копия: $BACKUP"

python3 - "$CONFIG" "$PLUGIN_ENTRY" <<'PY'
import re, sys

path, entry = sys.argv[1], sys.argv[2]
with open(path, encoding="utf-8") as f:
    lines = f.readlines()

idx = [i for i, l in enumerate(lines) if entry in l]
if len(idx) != 1:
    sys.exit(f"ОШИБКА: найдено {len(idx)} строк с записью, ожидалась ровно 1")

i = idx[0]

# Определяем, последний ли это элемент массива.
j = i + 1
while j < len(lines) and lines[j].strip() == "":
    j += 1
last = j >= len(lines) or lines[j].lstrip().startswith("]")

if last:
    # У последнего элемента убираем висячую запятую у предыдущего элемента.
    k = i - 1
    while k >= 0 and lines[k].strip() == "":
        k -= 1
    if k >= 0:
        lines[k] = re.sub(r",(\s*)$", r"\1", lines[k])

del lines[i]

with open(path, "w", encoding="utf-8") as f:
    f.writelines(lines)
PY

if grep -Fq "$PLUGIN_ENTRY" "$CONFIG"; then
  echo "ОШИБКА: запись осталась в конфиге" >&2
  exit 1
fi

echo "Удалено: $PLUGIN_ENTRY убран из $CONFIG"
