import { z } from "zod";

const choiceOptionSchema = z.object({
  value: z.string().min(1).max(100),
  label: z.string().min(1).max(200),
});

const fieldSchema = z
  .object({
    key: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[a-z][a-z0-9_]*$/i, "key: латиница, цифры, _"),
    label: z.string().min(1).max(200),
    prompt: z.string().min(1).max(1000),
    type: z.enum(["text", "url", "choice"]),
    required: z.boolean().default(true),
    maxLength: z.number().int().min(1).max(4000).optional(),
    options: z.array(choiceOptionSchema).min(1).optional(),
  })
  .superRefine((field, ctx) => {
    if (field.type === "choice" && (!field.options || field.options.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `поле "${field.key}": choice требует options`,
      });
    }
    if (field.type !== "choice" && field.options) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `поле "${field.key}": options только для choice`,
      });
    }
  });

const scenarioSchema = z.object({
  id: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z][a-z0-9_]*$/i),
  title: z.string().min(1).max(200),
  menuLabel: z.string().min(1).max(64),
  adminTitle: z.string().min(1).max(200),
  fields: z.array(fieldSchema).min(1).max(30),
});

export const botConfigSchema = z
  .object({
    bot: z.object({
      welcome: z.string().min(1).max(4000),
      welcomeLink: z.string().url().optional(),
      successMessage: z.string().min(1).max(1000),
      cancelMessage: z.string().min(1).max(1000),
      previewIntro: z.string().min(1).max(1000),
    }),
    scenarios: z.array(scenarioSchema).min(1).max(20),
  })
  .superRefine((cfg, ctx) => {
    const ids = new Set<string>();
    for (const s of cfg.scenarios) {
      if (ids.has(s.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `дублирующийся id сценария: ${s.id}`,
        });
      }
      ids.add(s.id);
      const keys = new Set<string>();
      for (const f of s.fields) {
        if (keys.has(f.key)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `сценарий "${s.id}": дублирующийся key "${f.key}"`,
          });
        }
        keys.add(f.key);
      }
    }
  });

export type BotConfig = z.infer<typeof botConfigSchema>;
export type ScenarioConfig = z.infer<typeof scenarioSchema>;
export type FieldConfig = z.infer<typeof fieldSchema>;
export type ChoiceOption = z.infer<typeof choiceOptionSchema>;
