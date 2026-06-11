export type SubmissionStatus = "pending" | "done" | "rejected";

export type SubmissionAnswers = Record<string, string>;

export type Submission = {
  id: string;
  userId: number;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  scenarioId: string;
  scenarioTitle: string;
  adminTitle: string;
  answers: SubmissionAnswers;
  displayAnswers: SubmissionAnswers;
  status: SubmissionStatus;
  adminComment: string | null;
  adminChatId: number | null;
  adminMessageId: number | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateSubmissionInput = {
  id: string;
  userId: number;
  username?: string | undefined;
  firstName?: string | undefined;
  lastName?: string | undefined;
  scenarioId: string;
  scenarioTitle: string;
  adminTitle: string;
  answers: SubmissionAnswers;
  displayAnswers: SubmissionAnswers;
};
