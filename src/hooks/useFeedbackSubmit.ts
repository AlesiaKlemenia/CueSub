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
          return response.ok;
        } catch (err) {
          console.error("Error submitting support form to proxy API:", err);
          return false;
        }
      } catch (err) {
        console.error("Error submitting support form:", err);
        return false;
      }
    },
    [activeFile, files, validationConfig]
  );

  return { handleSubmitFeedback };
}
