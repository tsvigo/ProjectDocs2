import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import type { Plugin } from "@opencode/plugin";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ID = "projectdocs2";
const SKILL_NAME = "projectdocs2";
const SKILL_DESCRIPTION =
  "Подготовка и сопровождение проектной документации: согласование комплекта, README, STATUS, журнал решений, требования, план, оценка, карта продвижения, диаграммы и отчёты.";
const SKILL_PATH = join(HERE, "skills", "projectdocs2", "SKILL.md");
const TEMPLATES_DIR = join(HERE, "skills", "projectdocs2", "templates");
const STATE_DIR = join(homedir(), ".local", "state-oc2", "opencode", "projectdocs2");
const LOG_PATH = join(STATE_DIR, "plugin.log");

function log(line: string): void {
  try {
    mkdirSync(STATE_DIR, { recursive: true });
    appendFileSync(LOG_PATH, `${new Date().toISOString()} ${line}\n`, "utf-8");
  } catch {
    // Журнал не должен блокировать работу плагина.
  }
}

function loadSkillContent(): string | undefined {
  try {
    if (!existsSync(SKILL_PATH)) {
      log(`skill file not found: ${SKILL_PATH}`);
      return undefined;
    }
    const raw = readFileSync(SKILL_PATH, "utf-8");
    return raw.replaceAll("{{TEMPLATES_DIR}}", TEMPLATES_DIR);
  } catch (err) {
    log(`skill read failed: ${String(err)}`);
    return undefined;
  }
}

const plugin: Plugin = {
  id: "projectdocs2",

  async setup(ctx) {
    log("setup start");
    const content = loadSkillContent();
    let skillRegistered = false;

    if (content) {
      try {
        await ctx.skill.transform((editor) => {
          const existing = editor.get(SKILL_ID);
          if (existing) {
            editor.update(SKILL_ID, (skill) => {
              skill.name = SKILL_NAME;
              skill.description = SKILL_DESCRIPTION;
              skill.path = SKILL_PATH;
              skill.content = content;
              skill.autoinvoke = true;
            });
            log("skill updated in transform");
            return;
          }
          editor.add({
            id: SKILL_ID,
            name: SKILL_NAME,
            description: SKILL_DESCRIPTION,
            path: SKILL_PATH,
            content,
            autoinvoke: true,
          });
          log("skill added in transform");
        });
        skillRegistered = true;
        log("skill transform registered");
      } catch (err) {
        log(`skill transform failed: ${String(err)}`);
      }
    }

    if (skillRegistered) {
      const logged = new Set<string>();
      try {
        await ctx.session.hook("prompt", (input) => {
          const prompt = input.prompt;
          if (!prompt) return;
          const current = Array.isArray(prompt.skills) ? prompt.skills : [];
          if (!current.some((skill) => skill && skill.id === SKILL_ID)) {
            prompt.skills = [...current, { id: SKILL_ID }];
            const sid = String(input.sessionID ?? "");
            if (sid && !logged.has(sid)) {
              logged.add(sid);
              log(`skill attached to prompt: ${sid}`);
            }
          }
        });
        log("prompt hook registered");
      } catch (err) {
        log(`prompt hook failed: ${String(err)}`);
        skillRegistered = false;
      }
    }

    if (!skillRegistered) {
      const seen = new Set<string>();
      void (async () => {
        try {
          for await (const event of ctx.event.subscribe()) {
            if (event.type !== "session.execution.started") continue;
            const sid = event.data?.sessionID;
            if (!sid || seen.has(sid)) continue;
            seen.add(sid);
            try {
              await ctx.session.synthetic({
                sessionID: sid,
                text:
                  "ProjectDocs2: Skill `projectdocs2` не зарегистрирован. " +
                  "Проверьте файл skills/projectdocs2/SKILL.md и подключение плагина. " +
                  "Автоматическая активация Skill недоступна.",
                description: "ProjectDocs2 fallback",
              });
              log(`fallback synthetic sent: ${sid}`);
            } catch (err) {
              log(`fallback synthetic failed: ${String(err)}`);
            }
          }
        } catch (err) {
          log(`fallback event loop failed: ${String(err)}`);
        }
      })();
    }

    log("setup done");
  },
};

export default plugin;
