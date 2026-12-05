# Исследование API OpenCode V2

## Исходные условия

- Установленный бинарник: `/home/v/.local/opt/opencode-v2/opencode`.
- Версия: `opencode v2.4.2` (проверено прямым вызовом).
- Пакет типов: `@opencode/plugin` 2.0.6 в `~/.config-oc2/opencode/node_modules`.
- Дата проверки: 2026-12-05.

## Что проверялось

1. Можно ли автоматически активировать Skill, а не только показать приглашение.
2. Какие методы доступны плагину в рантайме.
3. Как зарегистрировать Skill, поставляемый вместе с плагином.
4. Как добавить Skill к запросу пользователя.

## Подтверждённые факты

### 1. Плагин V2

Плагин оформляется как объект с полями `id` и `setup`. `Plugin.define` — функция, которая возвращает переданный объект без изменений.

```ts
export function define(plugin) {
  return plugin;
}
```

### 2. Контекст плагина

В рантайме 2.4.2 доступны:

- `ctx.skill`: `list`, `transform`, `reload`;
- `ctx.session`: `hook`, `list`, `create`, `get`, `remove`, `switchAgent`, `switchModel`, `prompt`, `generate`, `command`, `compact`, `synthetic`, `interrupt`, `update`, `move`, `wait`, `context`, `instructions`;
- `ctx.event.subscribe`;
- `ctx.tool.hook`.

### 3. Регистрация Skill

Внутри `ctx.skill.transform` доступен редактор:

- `editor.list()` — массив;
- `editor.get(id)`;
- `editor.add(skill)`;
- `editor.update(id, callback)`;
- `editor.remove(id)`.

Пример:

```ts
await ctx.skill.transform((editor) => {
  editor.add({
    id: "projectdocs2",
    name: "projectdocs2",
    description: "...",
    path: "/path/to/SKILL.md",
    content: "...",
    autoinvoke: true,
  });
});
```

### 4. Активация Skill

Рабочий путь — hook `prompt`:

```ts
await ctx.session.hook("prompt", (input) => {
  input.prompt.skills = [
    ...(input.prompt.skills ?? []),
    { id: "projectdocs2" },
  ];
});
```

В ходе теста модель получила Skill и явно сослалась на его инструкцию.

### 5. Расхождения типов и рантайма

- `ctx.session.skill` есть в типах `@opencode/plugin`, но в рантайме 2.4.2 отсутствует (`undefined`).
- `ctx.skill.list()` в типах объявлен как массив, но в рантайме вернул объект. Внутри `transform` метод `editor.list()` возвращает массив.
- Поле `autoinvoke` само по себе не привело к активации Skill в первом тесте. Рабочий механизм — hook `prompt`.

## Отвергнутые варианты

### `session.skill`

Идеальный по смыслу метод, но в установленной версии отсутствует. Использовать нельзя.

### Только `autoinvoke`

Недостаточно: в тесте Skill не попал в контекст без hook `prompt`.

### `session.synthetic` как основной путь

Synthetic-сообщение может передать текст, но не является официальной активацией Skill. Оставлен как запасной вариант для мягкого приглашения.

## Вывод

Автоматическая активация Skill в OpenCode V2 2.4.2 реализуется через:

1. регистрацию Skill в `ctx.skill.transform`;
2. добавление `{ id }` в `input.prompt.skills` в hook `prompt`.

Это подтверждено сквозным тестом.

## Ограничения исследования

- Проверена одна версия — 2.4.2.
- Поведение может измениться в других версиях V2.
- Первичный тест выполнялся с временным Skill; полный `projectdocs2` проверен отдельно в `docs/06-test-report.md`.
- Влияние размера Skill на контекст не измерялось.
