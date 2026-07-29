import { DragEvent, useCallback, useRef, useState } from "react";

export interface UseGlobalDragDropReturn {
  isDraggingGlobal: boolean;
  handleDragEnter: (e: DragEvent<HTMLElement> | React.DragEvent) => void;
  handleDragOver: (e: DragEvent<HTMLElement> | React.DragEvent) => void;
  handleDragLeave: (e: DragEvent<HTMLElement> | React.DragEvent) => void;
  handleDrop: (e: DragEvent<HTMLElement> | React.DragEvent) => void;
}

export function useGlobalDragDrop(
  onUploadFiles: (fileList: FileList) => void
): UseGlobalDragDropReturn {
  const [isDraggingGlobal, setIsDraggingGlobal] = useState(false);
  const dragCounterRef = useRef(0);

  const handleDragEnter = useCallback((e: DragEvent<HTMLElement> | React.DragEvent): void => {
    e.preventDefault();
    dragCounterRef.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDraggingGlobal(true);
    }
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLElement> | React.DragEvent): void => {
    e.preventDefault();
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLElement> | React.DragEvent): void => {
    e.preventDefault();
    dragCounterRef.current--;
    if (dragCounterRef.current === 0) {
      setIsDraggingGlobal(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLElement> | React.DragEvent): void => {
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDraggingGlobal(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        onUploadFiles(e.dataTransfer.files);
      }
    },
    [onUploadFiles]
  );

  return {
    isDraggingGlobal,
    handleDragEnter,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  };
}
