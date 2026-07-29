import { SubtitleFile, SubtitleItem, ValidationRulesConfig } from "@types";
import { parseASS, parseSRT, parseVTT } from "@utils/subtitleParsers";
import { calculateStatus } from "@utils/validation";
import { Dispatch, SetStateAction, useCallback } from "react";

export interface UseSubtitleUploaderParams {
  encoding: "utf-8" | "windows-1251";
  validationConfig: ValidationRulesConfig;
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  setActiveFileId: (id: string) => void;
  setStatusSort: (sort: "confirmed_sign" | "suspected" | null) => void;
  setFileErrorMsg: (msg: string) => void;
  onResetSelection: () => void;
}

export interface UseSubtitleUploaderReturn {
  handleUploadFiles: (fileList: FileList) => void;
}

export function useSubtitleUploader({
  encoding,
  validationConfig,
  setFiles,
  setActiveFileId,
  setStatusSort,
  setFileErrorMsg,
  onResetSelection,
}: UseSubtitleUploaderParams): UseSubtitleUploaderReturn {
  const handleUploadFiles = useCallback(
    (fileList: FileList) => {
      setFileErrorMsg("");
      Array.from(fileList).forEach((file) => {
        const fileName = file.name;
        const extension = fileName.substring(fileName.lastIndexOf(".")).toLowerCase();

        if (![".srt", ".vtt", ".ass"].includes(extension)) {
          setFileErrorMsg(
            `The ${extension} format is not supported. Please use .srt, .vtt, or .ass files.`
          );
          return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const content = e.target?.result as string;
            let parsedItems: SubtitleItem[] = [];

            if (extension === ".srt") {
              parsedItems = parseSRT(content);
            } else if (extension === ".vtt") {
              parsedItems = parseVTT(content);
            } else if (extension === ".ass") {
              parsedItems = parseASS(content);
            }

            const validatedItems = parsedItems.map((item) => ({
              ...item,
              status: calculateStatus(item, validationConfig),
            }));

            const newFile: SubtitleFile = {
              id: Math.random().toString(36).substring(2, 9),
              name: fileName,
              items: validatedItems,
              encoding,
            };

            setFiles((prev) => [...prev, newFile]);
            setActiveFileId(newFile.id);
            onResetSelection();
            setStatusSort(null);
          } catch (err) {
            console.error("Error reading file contents:", err);
            setFileErrorMsg(`Error reading file ${fileName}`);
          }
        };

        reader.readAsText(file, encoding);
      });
    },
    [
      encoding,
      validationConfig,
      setFiles,
      setActiveFileId,
      setStatusSort,
      setFileErrorMsg,
      onResetSelection,
    ]
  );

  return { handleUploadFiles };
}
