import { SubtitleFile, SubtitleItem, ValidationRulesConfig } from "@types";
import { generateId } from "@utils/idGenerator";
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

const readFileAsText = (
  file: File,
  encoding: string
): Promise<{
  fileName: string;
  extension: string;
  content: string;
  detectedEncoding: "utf-8" | "windows-1251";
  rawFile: File;
}> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = (e.target?.result as string) || "";
      const detectedEncoding: "utf-8" | "windows-1251" = encoding as "utf-8" | "windows-1251";

      // Auto-detect CP-1251 if UTF-8 produces replacement characters (\uFFFD)
      if (encoding === "utf-8" && content.includes("\uFFFD")) {
        const fallbackReader = new FileReader();
        fallbackReader.onload = (fallbackEvent) => {
          const fallbackContent = (fallbackEvent.target?.result as string) || "";
          resolve({
            fileName: file.name,
            extension: file.name.substring(file.name.lastIndexOf(".")).toLowerCase(),
            content: fallbackContent,
            detectedEncoding: "windows-1251",
            rawFile: file,
          });
        };
        fallbackReader.onerror = (err) => reject(err);
        fallbackReader.readAsText(file, "windows-1251");
        return;
      }

      resolve({
        fileName: file.name,
        extension: file.name.substring(file.name.lastIndexOf(".")).toLowerCase(),
        content,
        detectedEncoding,
        rawFile: file,
      });
    };
    reader.onerror = (err) => reject(err);
    reader.readAsText(file, encoding);
  });
};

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
      const filesArray = Array.from(fileList);

      const validFiles: File[] = [];
      for (const file of filesArray) {
        const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
        if (![".srt", ".vtt", ".ass"].includes(extension)) {
          setFileErrorMsg(
            `The ${extension} format is not supported. Please use .srt, .vtt, or .ass files.`
          );
          return;
        }
        validFiles.push(file);
      }

      if (validFiles.length === 0) return;

      Promise.all(validFiles.map((file) => readFileAsText(file, encoding)))
        .then((results) => {
          const newFiles: SubtitleFile[] = [];

          for (const { fileName, extension, content, detectedEncoding, rawFile } of results) {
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

            newFiles.push({
              id: generateId(),
              name: fileName,
              items: validatedItems,
              encoding: detectedEncoding,
              rawFile,
            });
          }

          if (newFiles.length > 0) {
            setFiles((prev) => [...prev, ...newFiles]);
            setActiveFileId(newFiles[0].id);
            onResetSelection();
            setStatusSort(null);
          }
        })
        .catch((err) => {
          console.error("Error reading file contents:", err);
          setFileErrorMsg("Error reading uploaded files.");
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
