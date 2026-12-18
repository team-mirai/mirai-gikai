import "server-only";

import {
  createMcpHandler,
  experimental_withMcpAuth as withMcpAuth,
} from "mcp-handler";
import { registerBillMilestoneTools } from "./tools/register-bill-milestone-tools";
import { registerBillVideosTools } from "./tools/register-bill-videos-tools";
import { registerBillsTools } from "./tools/register-bills-tools";
import { registerChatUsageTools } from "./tools/register-chat-usage-tools";
import { registerDietQuestionsTools } from "./tools/register-diet-questions-tools";
import { registerDietSessionsTools } from "./tools/register-diet-sessions-tools";
import { registerInterviewMetricsTools } from "./tools/register-interview-metrics-tools";
import { registerInterviewTools } from "./tools/register-interview-tools";
import { registerMiraiStanceTools } from "./tools/register-mirai-stance-tools";
import { registerPreviewTools } from "./tools/register-preview-tools";
import { registerSupplementaryResolutionTools } from "./tools/register-supplementary-resolution-tools";
import { registerTagsTools } from "./tools/register-tags-tools";
import { registerTopicAnalysisTools } from "./tools/register-topic-analysis-tools";
import { withToolCallLogging } from "./utils/with-tool-call-logging";
import { verifyMcpToken } from "./verify-token";

export function createAdminMcpHandler() {
  const baseHandler = createMcpHandler(
    (baseServer) => {
      const server = withToolCallLogging(baseServer);
      registerBillMilestoneTools(server);
      registerBillsTools(server);
      registerBillVideosTools(server);
      registerChatUsageTools(server);
      registerDietQuestionsTools(server);
      registerDietSessionsTools(server);
      registerInterviewMetricsTools(server);
      registerInterviewTools(server);
      registerMiraiStanceTools(server);
      registerPreviewTools(server);
      registerSupplementaryResolutionTools(server);
      registerTagsTools(server);
      registerTopicAnalysisTools(server);
    },
    {
      serverInfo: {
        name: "mirai-gikai-admin-mcp",
        version: "0.1.0",
      },
    },
    {
      basePath: "/api",
      verboseLogs: process.env.NODE_ENV !== "production",
    }
  );

  return withMcpAuth(baseHandler, verifyMcpToken, {
    required: true,
  });
}
