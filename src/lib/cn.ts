/** Joins truthy class names. Tiny on purpose: no merging magic, so primitive styles stay predictable. */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
