// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/** 文档增删改后统一失效 React Query 缓存（含知识库列表计数）。 */

import type { QueryClient } from "@tanstack/react-query";

export async function invalidateKbDocumentCaches(
  queryClient: QueryClient,
  kbId?: string,
): Promise<void> {
  const tasks: Promise<void>[] = [
    queryClient.invalidateQueries({ queryKey: ["knowledge-bases"] }),
    queryClient.invalidateQueries({ queryKey: ["system-status"] }),
  ];
  if (kbId) {
    tasks.push(
      queryClient.invalidateQueries({ queryKey: ["knowledge-base", kbId] }),
      queryClient.invalidateQueries({ queryKey: ["kb-browse", kbId] }),
      queryClient.invalidateQueries({ queryKey: ["documents-list", kbId] }),
      queryClient.invalidateQueries({ queryKey: ["kb-query", kbId] }),
    );
  }
  await Promise.all(tasks);
}
