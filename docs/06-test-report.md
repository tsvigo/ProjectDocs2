# Отчёт о проверке ProjectDocs2

## Дата

2026-12-05

## Что проверялось

1. Регистрирует ли плагин Skill `projectdocs2` в OpenCode V2.
2. Добавляет ли плагин Skill к запросу автоматически.
3. Следует ли модель инструкциям Skill.
4. Срабатывает ли запасной сценарий, если файл `SKILL.md` недоступен.

## Условия

- OpenCode: `2.4.2`, бинарник `/home/v/.local/opt/opencode-v2/opencode`.
- Пакет типов: `@opencode/plugin` 2.0.6.
- Проверка выполнялась в `/home/v/projects/ProjectDocs2/examples/demo-project`.
- Плагин подключался локально через `examples/demo-project/opencode.json`:

  ```json
  {
    "$schema": "https://opencode.ai/config.json",
    "plugins": ["/home/v/projects/ProjectDocs2"]
  }
  ```

- Глобальная конфигурация OpenCode не изменялась.
- Журнал плагина: `~/.local/state-oc2/opencode/projectdocs2/plugin.log`.

## Проверка 1. Основной сценарий

### Команда

```bash
/home/v/.local/opt/opencode-v2/opencode run --standalone --format json \
  "Проверь, какие обязательные проектные документы отсутствуют. Кратко перечисли их и укажи, какой Skill ты использовал. Не создавай файлы."
```

Рабочий каталог: `examples/demo-project`.

### Наблюдения в журнале

```text
setup start
skill transform registered
prompt hook registered
setup done
skill added in transform
skill attached to prompt: ses_dbbed96ecffephuiKSe0c946OE
```

### Ответ модели

Модель явно указала:

- использованный Skill: `projectdocs2`;
- путь: `/home/v/projects/ProjectDocs2/skills/projectdocs2/SKILL.md`;
- отсутствующие документы: `STATUS.md`, требования, план, оценку, карту продвижения;
- что каталога `docs/` нет.

### Вывод

Автоматическая активация Skill подтверждена. Модель получила Skill и применила его процедуру. 🟢

## Проверка 2. Запасной сценарий

### Условия

Файл `skills/projectdocs2/SKILL.md` временно переименован в `SKILL.md.bak`. После проверки возвращён на место.

### Команда

```bash
/home/v/.local/opt/opencode-v2/opencode run --standalone --format json \
  "Ответь одним словом: OK"
```

### Наблюдения в журнале

```text
setup start
skill file not found: /home/v/projects/ProjectDocs2/skills/projectdocs2/SKILL.md
setup done
fallback synthetic sent: ses_dbbeccfbdffeG70AveCzjIZ74j
```

### Ответ модели

Модель ответила `OK`.

### Вывод

Запасной сценарий сработал: плагин обнаружил отсутствие файла, не упал и отправил synthetic-сообщение. 🟢

### Ограничение

Влияние synthetic-сообщения на первый видимый ответ модели не подтверждено. Сообщение доставлено в сессию, но модель ответила на исходный запрос раньше. Это не блокирует работу, но означает, что fallback служит уведомлением, а не гарантированной заменой Skill.

## Проверка 3. Контрольный запуск после восстановления

### Условия

`SKILL.md` возвращён на место, рабочее дерево Git чистое.

### Команда

```bash
/home/v/.local/opt/opencode-v2/opencode run --standalone --format json \
  "Ответь одним словом: OK"
```

### Наблюдения в журнале

```text
setup start
skill transform registered
prompt hook registered
setup done
skill added in transform
skill attached to prompt: ses_dbbec4118ffeH3Q54wUjEv779M
```

### Вывод

После восстановления файла Skill снова регистрируется и подключается к запросу. Повреждения нет. 🟢

## Общие ограничения проверки

- Проверена одна версия OpenCode — 2.4.2.
- Проверялась локальная загрузка плагина по абсолютному пути, не глобальная установка.
- Не измерялось влияние размера Skill на расход контекста.
- Не проверялось поведение при повреждённом, но существующем `SKILL.md`.
- Не проверялась одновременная работа нескольких сессий.
- Не проверялось, как fallback влияет на последующие ответы в той же сессии.

## Итог

| Проверка | Результат |
|---|---|
| Регистрация Skill | 🟢 подтверждено |
| Автоматическое добавление в prompt | 🟢 подтверждено |
| Следование модели инструкциям Skill | 🟢 подтверждено |
| Запасной сценарий при отсутствии файла | 🟢 подтверждено |
| Восстановление после возврата файла | 🟢 подтверждено |

## Следующие шаги

1. Закоммитить отчёт и обновлённые документы.
2. При необходимости проверить работу на реальном проекте.
3. Решить вопрос глобального подключения отдельно.
