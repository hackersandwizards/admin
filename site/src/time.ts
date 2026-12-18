export function clockTime(value: string | number): string {
  return new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function shortDateTime(value: string | number): string {
  const date = new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${date} at ${clockTime(value)}`;
}
