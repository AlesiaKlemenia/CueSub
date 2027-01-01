import { flexRender, type HeaderGroup } from "@tanstack/react-table";
import { type SubtitleItem } from "@types";
import { type TranslationSchema } from "@utils/i18n";
import { ChevronDown, ChevronUp } from "lucide-react";
import { type FC, type JSX, type RefObject } from "react";

interface SubtitleTableHeaderProps {
  headerGroups: HeaderGroup<SubtitleItem>[];
  t: TranslationSchema;
  headerRef: RefObject<HTMLTableSectionElement | null>;
}

export const SubtitleTableHeader: FC<SubtitleTableHeaderProps> = ({
  headerGroups,
  t,
  headerRef,
}): JSX.Element => (
  <thead
    ref={headerRef}
    className="sticky top-0 bg-surface-container-high z-10 border-b border-outline-variant/40 block w-full min-w-full"
  >
    {headerGroups.map((headerGroup) => (
      <tr key={headerGroup.id} className="flex w-full min-w-full items-center">
        {headerGroup.headers.map((header) => {
          const isFluid = header.column.id === "content";
          const isSelectCol = header.column.id === "select";
          const canSort = header.column.getCanSort();
          const sortState = header.column.getIsSorted();
          let headerClass =
            "py-2 font-mono-sm text-mono-sm uppercase tracking-wider text-on-surface-variant font-semibold select-none flex items-center ";

          if (isSelectCol) {
            headerClass += "px-2 justify-center flex-none ";
          } else if (isFluid) {
            headerClass += "px-cell-padding-x flex-1 min-w-0 ";
          } else {
            headerClass += "px-cell-padding-x flex-none ";
          }

          const headerContent = (
            <>
              {flexRender(header.column.columnDef.header, header.getContext())}
              {sortState === "asc" && (
                <ChevronUp size={12} className="text-primary inline-block shrink-0" />
              )}
              {sortState === "desc" && (
                <ChevronDown size={12} className="text-primary inline-block shrink-0" />
              )}
            </>
          );

          return (
            <th
              key={header.id}
              scope="col"
              aria-sort={
                canSort
                  ? sortState === "asc"
                    ? "ascending"
                    : sortState === "desc"
                      ? "descending"
                      : "none"
                  : undefined
              }
              style={{
                width: isFluid ? undefined : header.getSize(),
                minWidth: isFluid ? 150 : header.getSize(),
              }}
              className={headerClass}
            >
              {header.isPlaceholder ? null : (
                <div className="relative flex items-center justify-between w-full">
                  {canSort ? (
                    <button
                      type="button"
                      className="cursor-pointer select-none flex items-center gap-1"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {headerContent}
                    </button>
                  ) : (
                    <div className="flex items-center gap-1">{headerContent}</div>
                  )}
                  {header.column.getCanResize() && (
                    <button
                      type="button"
                      aria-label={t.resizeColumn}
                      onMouseDown={header.getResizeHandler()}
                      onTouchStart={header.getResizeHandler()}
                      onKeyDown={(event) => {
                        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                        event.preventDefault();
                        event.stopPropagation();
                        const delta = event.key === "ArrowRight" ? 16 : -16;
                        const nextSize = Math.max(40, header.column.getSize() + delta);
                        header.getContext().table.setColumnSizing((prev) => ({
                          ...prev,
                          [header.column.id]: nextSize,
                        }));
                      }}
                      className={`cursor-col-resize w-1 h-full absolute right-0 top-0 select-none touch-none border-0 p-0 ${
                        header.column.getIsResizing() ? "bg-primary" : ""
                      }`}
                    />
                  )}
                </div>
              )}
            </th>
          );
        })}
      </tr>
    ))}
  </thead>
);
