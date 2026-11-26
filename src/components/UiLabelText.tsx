import { ArabicText } from "@/components/ceramic/ArabicText";
import type { UiLabel } from "@/lib/uiLabels";

/** Renders a tiered label; Arabic parts always go through ArabicText. */
export function UiLabelText({ label, className }: { label: UiLabel; className?: string }) {
  return (
    <span className={className} title={label.hover}>
      {label.parts.map((part, i) =>
        part.lang === "ar" ? (
          <ArabicText key={i} variant="body">
            {part.text}
          </ArabicText>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </span>
  );
}
