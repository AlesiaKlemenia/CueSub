import { type DragEvent, useCallback, useEffect, useRef, useState } from "react";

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

  const resetDragState = useCallback((): void => {
    dragCounterRef.current = 0;
    setIsDraggingGlobal(false);
  }, []);

  // Leaving the window, cancelling a drag, or dropping outside the dropzone must not leave the overlay stuck.
  useEffect(() => {
    const handleWindowDragEnd = (): void => resetDragState();
    window.addEventListener("dragend", handleWindowDragEnd);
    window.addEventListener("drop", handleWindowDragEnd);
    return () => {
      window.removeEventListener("dragend", handleWindowDragEnd);
      window.removeEventListener("drop", handleWindowDragEnd);
    };
  }, [resetDragState]);

  const handleDragEnter = useCallback((e: DragEvent<HTMLElement> | React.DragEvent): void => {
    e.preventDefault();
    dragCounterRef.current++;
    if (e.dataTransfer?.items && e.dataTransfer.items.length > 0) {
      setIsDraggingGlobal(true);
    }
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLElement> | React.DragEvent): void => {
    e.preventDefault();
  }, []);

  const handleDragLeave = useCallback(
    (e: DragEvent<HTMLElement> | React.DragEvent): void => {
      e.preventDefault();
      if (e.relatedTarget === null) {
        resetDragState();
        return;
      }
      dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
      if (dragCounterRef.current === 0) {
        setIsDraggingGlobal(false);
      }
    },
    [resetDragState]
  );

  const handleDrop = useCallback(
    (e: DragEvent<HTMLElement> | React.DragEvent): void => {
      e.preventDefault();
      resetDragState();
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        onUploadFiles(e.dataTransfer.files);
      }
    },
    [onUploadFiles, resetDragState]
  );

  return {
    isDraggingGlobal,
    handleDragEnter,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  };
}
