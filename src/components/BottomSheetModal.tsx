import { ReactNode } from 'react';

interface BottomSheetModalProps {
  children: ReactNode;
  header: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
  bodyClassName?: string;
  zIndexClass?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  backdropExtra?: ReactNode;
}

/**
 * Responsive modal container:
 * - Mobile (< 768px): Bottom Sheet (`items-end`, `rounded-t-2xl`, `max-h-[85dvh]`) with sticky header & sticky footer.
 * - Desktop (>= 768px): Centered classic modal (`md:items-center md:p-4 md:rounded-2xl`).
 */
export function BottomSheetModal({
  children,
  header,
  footer,
  maxWidthClass = 'md:max-w-2xl xl:max-w-4xl',
  bodyClassName = 'flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6',
  zIndexClass = 'z-50',
  ariaLabel,
  ariaLabelledBy,
  backdropExtra,
}: BottomSheetModalProps) {
  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-end justify-center bg-[#171310]/80 p-0 backdrop-blur-[2px] md:items-center md:p-4`}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      <div
        className={`flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#4A3F35] bg-[#F6F2EA] text-[#231C16] shadow-2xl md:rounded-2xl ${maxWidthClass}`}
      >
        {/* Mobile bottom-sheet drag indicator */}
        <div
          className="flex shrink-0 justify-center bg-[#1C1815] pt-2 md:hidden"
          aria-hidden="true"
        >
          <span className="h-1 w-10 rounded-full bg-[#6B5F52]" />
        </div>

        {/* Sticky Header */}
        <div className="sticky top-0 z-20 shrink-0">{header}</div>

        {/* Scrollable Body */}
        <div className={bodyClassName}>{children}</div>

        {/* Optional Sticky Footer */}
        {footer && (
          <div className="sticky bottom-0 z-20 shrink-0 border-t border-[#D6CCB9] bg-[#EFE9DC] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6 md:pb-3">
            {footer}
          </div>
        )}
      </div>

      {backdropExtra}
    </div>
  );
}
