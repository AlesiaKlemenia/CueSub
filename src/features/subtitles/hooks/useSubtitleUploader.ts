import { MAX_FILE_SIZE, SUPPORTED_EXTENSIONS } from "@constants";
import {
  StatusSort,
  SubtitleFile,
  SubtitleItem,
  SupportedEncoding,
  ValidationRulesConfig,
} from "@types";
import { decodeBuffer } from "@utils/encoding";
import { getExtension } from "@utils/fileExtension";
import { TranslationSchema } from "@utils/i18n";
import { generateId } from "@utils/idGenerator";
import { parseASSWithWarnings, parseSRT, parseVTT } from "@utils/subtitleParsers";
import { calculateStatus } from "@utils/validation";
import { Dispatch, SetStateAction, useCallback, useEffect, useRef } from "react";

export { decodeBuffer } from "@utils/encoding";

export interface UseSubtitleUploaderParams {
  encoding: SupportedEncoding;
  validationConfig: ValidationRulesConfig;
  setFiles: Dispatch<SetStateAction<SubtitleFile[]>>;
  setActiveFileId: (id: string) => void;
  setStatusSort: (sort: StatusSort) => void;
  setFileErrorMsg: (msg: string) => void;
  setFileWarningModal?: Dispatch<
    SetStateAction<{ isOpen: boolean; title: string; message: string } | null>
  >;
  setIsUploading: (val: boolean) => void;
  onResetSelection: () => void;
  t: TranslationSchema;
}

export interface UseSubtitleUploaderReturn {
  handleUploadFiles: (fileList: FileList) => void;
}

interface DecodedFileResult {
  fileName: string;
  extension: string;
  content: string;
  detectedEncoding: SupportedEncoding;
  rawBuffer: ArrayBuffer;
}

interface FailedFileResult {
  fileName: string;
  failed: true;
}

type ReadFileResult = DecodedFileResult | FailedFileResult;

const readBuffer = (file: File): Promise<ArrayBuffer> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      if (result instanceof ArrayBuffer) {
        resolve(result);
      } else {
        reject(new Error(`FileReader did not return an ArrayBuffer for "${file.name}"`));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error(`Failed to read "${file.name}"`));
    reader.readAsArrayBuffer(file);
  });
};

const readFile = async (file: File, encoding: SupportedEncoding): Promise<ReadFileResult> => {
  try {
    const rawBuffer = await readBuffer(file);
    const { content, detectedEncoding } = decodeBuffer(rawBuffer, encoding);
    return {
      fileName: file.name,
      extension: getExtension(file.name),
      content,
      detectedEncoding,
      rawBuffer,
    };
  } catch (error) {
    console.error("Error reading file contents:", error);
    return { fileName: file.name, failed: true };
  }
};

const isFailedResult = (result: ReadFileResult): result is FailedFileResult => "failed" in result;

export function useSubtitleUploader({
  encoding,
  validationConfig,
  setFiles,
  setActiveFileId,
  setStatusSort,
  setFileErrorMsg,
  setFileWarningModal,
  setIsUploading,
  onResetSelection,
  t,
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
      const errors: string[] = [];
      const validFiles: File[] = [];

      for (const file of filesArray) {
        const extension = getExtension(file.name);
        if (!SUPPORTED_EXTENSIONS.includes(extension as (typeof SUPPORTED_EXTENSIONS)[number])) {
          errors.push(t.errorUnsupportedFormat.replace("{ext}", extension || file.name));
          continue;
        }
        if (file.size > MAX_FILE_SIZE) {
          const sizeMb = String(MAX_FILE_SIZE / (1024 * 1024));
          errors.push(t.errorFileTooLarge.replace("{name}", file.name).replace("{size}", sizeMb));
          continue;
        }
        if (file.size === 0) {
          errors.push(t.errorFileEmpty.replace("{name}", file.name));
          continue;
        }
        validFiles.push(file);
      }

      if (validFiles.length === 0) {
        setFileErrorMsg(errors.join("\n"));
        return;
      }

      setIsUploading(true);

      Promise.all(validFiles.map((file) => readFile(file, encoding)))
        .then((results) => {
          if (controller.signal.aborted) return;

          const newFiles: SubtitleFile[] = [];
          const invalidFormatFiles: string[] = [];
          const missingEventsFiles: string[] = [];

          for (const result of results) {
            if (isFailedResult(result)) {
              errors.push(t.workspaceErrorDesc);
              continue;
            }

            const { fileName, extension, content, detectedEncoding, rawBuffer } = result;
            let parsedItems: SubtitleItem[] = [];

            if (extension === ".srt") {
              parsedItems = parseSRT(content);
            } else if (extension === ".vtt") {
              parsedItems = parseVTT(content);
            } else if (extension === ".ass") {
              const parseResult = parseASSWithWarnings(content, fileName);
              parsedItems = parseResult.items;
              if (parseResult.warnings.includes("invalid_format")) {
                invalidFormatFiles.push(fileName);
              }
              if (parseResult.warnings.includes("missing_events")) {
                missingEventsFiles.push(fileName);
              }
            }

            if (parsedItems.length === 0) {
              errors.push(t.errorNoSubtitleEvents.replace("{name}", fileName));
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

          if (errors.length > 0) {
            setFileErrorMsg(errors.join("\n"));
          }

          if (
            setFileWarningModal &&
            (invalidFormatFiles.length > 0 || missingEventsFiles.length > 0)
          ) {
            const warningMessages: string[] = [];
            let warningTitle = "";

            if (invalidFormatFiles.length > 0) {
              warningTitle = t.warningInvalidAssFormatTitle;
              invalidFormatFiles.forEach((fileName) => {
                warningMessages.push(t.warningInvalidAssFormatDesc.replace("{name}", fileName));
              });
            }
            if (missingEventsFiles.length > 0) {
              if (!warningTitle) warningTitle = t.warningMissingEventsTitle;
              missingEventsFiles.forEach((fileName) => {
                warningMessages.push(t.warningMissingEventsDesc.replace("{name}", fileName));
              });
            }

            setFileWarningModal({
              isOpen: true,
              title: warningTitle,
              message: warningMessages.join("\n"),
            });
          }
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          console.error("Error reading file contents:", err);
          setFileErrorMsg(t.workspaceErrorDesc);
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
      setFileWarningModal,
      setIsUploading,
      onResetSelection,
      t,
    ]
  );

  return { handleUploadFiles };
}
