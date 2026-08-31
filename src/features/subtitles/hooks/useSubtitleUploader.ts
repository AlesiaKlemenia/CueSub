import { MAX_FILE_SIZE, SUPPORTED_EXTENSIONS } from "@constants";
import { SubtitleFile, SubtitleItem, SupportedEncoding, ValidationRulesConfig } from "@types";
import { generateId } from "@utils/idGenerator";
import { parseASS, parseSRT, parseVTT } from "@utils/subtitleParsers";
import { calculateStatus } from "@utils/validation";
import { Dispatch, SetStateAction, useCallback, useEffect, useRef } from "react";

export interface UseSubtitleUploaderParams {
  encoding: SupportedEncoding;
  validationConfig: ValidationRulesConfig;
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  setActiveFileId: (id: string) => void;
  setStatusSort: (sort: "confirmed_sign" | "suspected" | null) => void;
  setFileErrorMsg: (msg: string) => void;
  setIsUploading: (val: boolean) => void;
  onResetSelection: () => void;
}

export interface UseSubtitleUploaderReturn {
  handleUploadFiles: (fileList: FileList) => void;
}

const readBuffer = (file: File): Promise<ArrayBuffer> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve((e.target?.result as ArrayBuffer) || new ArrayBuffer(0));
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
};

const readFileAsText = async (
  file: File,
  encoding: string
): Promise<{
  fileName: string;
  extension: string;
  content: string;
  detectedEncoding: SupportedEncoding;
  rawBuffer: ArrayBuffer;
}> => {
  const rawBuffer = await readBuffer(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = (e.target?.result as string) || "";
      const detectedEncoding: SupportedEncoding = encoding as SupportedEncoding;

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
            rawBuffer,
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
        rawBuffer,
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
  setIsUploading,
  onResetSelection,
}: UseSubtitleUploaderParams): UseSubtitleUploaderReturn {
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  const handleUploadFiles = useCallback(
    (fileList: FileList) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setFileErrorMsg("");
      const filesArray = Array.from(fileList);

      const validFiles: File[] = [];
      for (const file of filesArray) {
        const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
        if (!SUPPORTED_EXTENSIONS.includes(extension as (typeof SUPPORTED_EXTENSIONS)[number])) {
          setFileErrorMsg(
            `The ${extension} format is not supported. Please use .srt, .vtt, or .ass files.`
          );
          return;
        }
        if (file.size > MAX_FILE_SIZE) {
          setFileErrorMsg(
            `File "${file.name}" exceeds the ${MAX_FILE_SIZE / (1024 * 1024)} MB size limit.`
          );
          return;
        }
        if (file.size === 0) {
          setFileErrorMsg(`File "${file.name}" is empty.`);
          return;
        }
        validFiles.push(file);
      }

      if (validFiles.length === 0) return;

      setIsUploading(true);

      Promise.all(validFiles.map((file) => readFileAsText(file, encoding)))
        .then((results) => {
          if (controller.signal.aborted) return;

          const newFiles: SubtitleFile[] = [];

          for (const { fileName, extension, content, detectedEncoding, rawBuffer } of results) {
            let parsedItems: SubtitleItem[] = [];

            if (extension === ".srt") {
              parsedItems = parseSRT(content);
            } else if (extension === ".vtt") {
              parsedItems = parseVTT(content);
            } else if (extension === ".ass") {
              parsedItems = parseASS(content);
            }

            if (parsedItems.length === 0) {
              setFileErrorMsg(
                `File "${fileName}" was parsed but contains no subtitle events. It may be empty or in an unsupported format variant.`
              );
              continue;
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
              rawBuffer,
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
          if (controller.signal.aborted) return;
          console.error("Error reading file contents:", err);
          setFileErrorMsg("Error reading uploaded files.");
        })
        .finally(() => {
          if (controller.signal.aborted) return;
          setIsUploading(false);
        });
    },
    [
      encoding,
      validationConfig,
      setFiles,
      setActiveFileId,
      setStatusSort,
      setFileErrorMsg,
      setIsUploading,
      onResetSelection,
    ]
  );

  return { handleUploadFiles };
}
