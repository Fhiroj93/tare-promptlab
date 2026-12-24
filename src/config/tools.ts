/** The six tabs. Every address on the site is listed here or in `smallPages`. */
export const tabs = [
  { href: "/", name: "Weigh" },
  { href: "/improve", name: "Improve" },
  { href: "/compare", name: "Compare" },
  { href: "/build", name: "Build" },
  { href: "/models", name: "Models" },
  { href: "/shelf", name: "Shelf" },
] as const;

/** Everything the shop does, under the names people search for. It is the price list at the end of each page. */
export const tools = [
  { name: "Token counter", href: "/", price: "free" },
  { name: "Context window estimator", href: "/#fit", price: "free" },
  { name: "Prompt optimizer", href: "/improve", price: "free" },
  { name: "Prompt comparison", href: "/compare", price: "free" },
  { name: "Prompt testing playground", href: "/compare#run", price: "your own key" },
  { name: "System prompt builder", href: "/build", price: "free" },
  { name: "JSON output prompt generator", href: "/build/json", price: "free" },
  { name: "Model comparison", href: "/models", price: "free" },
  { name: "Prompt library", href: "/shelf", price: "free" },
] as const;

export const smallPages = ["/build/json", "/privacy"] as const;
