export const CB = {
  scenario: (id: string) => `sc:${id}`,
  cancel: "act:cancel",
  skip: "act:skip",
  previewSend: "act:send",
  previewRestart: "act:restart",
  choice: (index: number) => `ch:${index}`,
  menu: "act:menu",
  adminDone: (id: string) => `adm:done:${id}`,
  adminReject: (id: string) => `adm:reject:${id}`,
  myView: (id: string) => `my:view:${id}`,
  myList: "my:list",
  adminView: (id: string) => `adm:view:${id}`,
  adminList: "adm:list",
  adminListAll: "adm:list:all",
  adminListPending: "adm:list:pending",
} as const;

export const MY_SUBMISSIONS_LABEL = "📋 Мои заявки";
export const ADMIN_SUBMISSIONS_LABEL = "📋 Заявки";

export const DEFAULT_MAX_LENGTH = 2000;
