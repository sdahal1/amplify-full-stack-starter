export type Kind = "expense" | "income";

export type Category = {
  id: string;
  label: string;
  kind: Kind;
  /** CSS custom property that holds this category's color (see globals.css). */
  color: string;
};

// Each category has its own ink color. The colors live in globals.css so the
// light and dark themes can tune them separately.
export const EXPENSE_CATEGORIES: Category[] = [
  { id: "housing", label: "Housing", kind: "expense", color: "var(--cat-housing)" },
  { id: "groceries", label: "Groceries", kind: "expense", color: "var(--cat-groceries)" },
  { id: "dining", label: "Dining out", kind: "expense", color: "var(--cat-dining)" },
  { id: "transport", label: "Transport", kind: "expense", color: "var(--cat-transport)" },
  { id: "utilities", label: "Utilities", kind: "expense", color: "var(--cat-utilities)" },
  { id: "subscriptions", label: "Subscriptions", kind: "expense", color: "var(--cat-subscriptions)" },
  { id: "shopping", label: "Shopping", kind: "expense", color: "var(--cat-shopping)" },
  { id: "entertainment", label: "Entertainment", kind: "expense", color: "var(--cat-entertainment)" },
  { id: "health", label: "Health", kind: "expense", color: "var(--cat-health)" },
  { id: "travel", label: "Travel", kind: "expense", color: "var(--cat-travel)" },
  { id: "education", label: "Education", kind: "expense", color: "var(--cat-education)" },
  { id: "other", label: "Other", kind: "expense", color: "var(--cat-other)" },
];

export const INCOME_CATEGORIES: Category[] = [
  { id: "salary", label: "Salary", kind: "income", color: "var(--cat-salary)" },
  { id: "freelance", label: "Freelance", kind: "income", color: "var(--cat-freelance)" },
  { id: "gifts", label: "Gifts", kind: "income", color: "var(--cat-gifts)" },
  { id: "refunds", label: "Refunds", kind: "income", color: "var(--cat-refunds)" },
  { id: "other-income", label: "Other income", kind: "income", color: "var(--cat-other-income)" },
];

const ALL = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
const BY_ID = new Map(ALL.map((c) => [c.id, c]));

export function categoriesFor(kind: Kind) {
  return kind === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
}

/** Looks up a category. Unknown ids (for example, typed in by hand in SQL) still render. */
export function getCategory(id: string): Category {
  return BY_ID.get(id) ?? { id, label: id, kind: "expense", color: "var(--cat-other)" };
}
