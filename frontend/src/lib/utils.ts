// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** Tailwind className 合并工具（clsx + tailwind-merge）。 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
