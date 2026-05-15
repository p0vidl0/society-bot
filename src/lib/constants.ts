export const CB = {
  scenario: (id: string) => `sc:${id}`,
  cancel: "act:cancel",
  skip: "act:skip",
  previewSend: "act:send",
  previewRestart: "act:restart",
  choice: (index: number) => `ch:${index}`,
  menu: "act:menu",
} as const;

export const DEFAULT_MAX_LENGTH = 2000;
