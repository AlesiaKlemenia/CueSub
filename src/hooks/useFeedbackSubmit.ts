import { SubtitleFile, ValidationRulesConfig } from "@types";
import { useCallback } from "react";

export interface FeedbackData {
  type: string;
  description: string;
  attachDump: boolean;
}

export interface UseFeedbackSubmitReturn {
  handleSubmitFeedback: (data: FeedbackData) => Promise<boolean>;
}

export function useFeedbackSubmit(
  activeFile: SubtitleFile | null,
  files: SubtitleFile[],
  validationConfig: ValidationRulesConfig
): UseFeedbackSubmitReturn {
  const handleSubmitFeedback = useCallback(
    async (data: FeedbackData): Promise<boolean> => {
      try {
        let diagnosticDump = "";
        if (data.attachDump) {
          const payload = {
            userAgent: navigator.userAgent,
            platform: navigator.platform,
            activeFile: activeFile
              ? {
                  name: activeFile.name,
                  linesCount: activeFile.items.length,
                  errorCount: activeFile.items.filter((i) => i.status === "confirmed_sign").length,
                  warningCount: activeFile.items.filter((i) => i.status === "suspected").length,
                }
              : null,
            rulesConfig: validationConfig,
            filesLoaded: files.map((f) => ({ name: f.name, size: f.items.length })),
            timestamp: new Date().toISOString(),
          };
          diagnosticDump = JSON.stringify(payload, null, 2);
        }

        const botToken = import.meta.env.VITE_TELEGRAM_BOT_TOKEN;
        const chatId = import.meta.env.VITE_TELEGRAM_CHAT_ID;

        const messageText = `🔔 *CueSub Feedback Report*\n*Type:* ${data.type.toUpperCase()}\n*Description:* ${data.description}\n\n${
          data.attachDump ? `*Diagnostics Dump:*\n\`\`\`json\n${diagnosticDump}\n\`\`\`` : ""
        }`;

        try {
          const response = await fetch("/api/support", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: data.type,
              description: data.description,
              diagnosticDump: data.attachDump ? diagnosticDump : null,
            }),
          });
          if (response.ok) return true;
        } catch (err) {
          console.warn("Proxy endpoint unavailable, falling back to direct API.", err);
        }

        if (botToken && chatId) {
          const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              text: messageText,
              parse_mode: "Markdown",
            }),
          });
          return response.ok;
        }

        console.error("No Telegram Bot credentials configured");
        return false;
      } catch (err) {
        console.error("Error submitting support form:", err);
        return false;
      }
    },
    [activeFile, files, validationConfig]
  );

  return { handleSubmitFeedback };
}
