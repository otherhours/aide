import type { AssistantCitation } from "@diffy/contracts/assistantCitations";
import { MessageId } from "@diffy/contracts/baseSchemas";
import type { ScopedThreadRef } from "@diffy/contracts/environment";

export function htmlRenderCitation(
  thread: ScopedThreadRef,
  itemId: string,
  text: string,
): AssistantCitation {
  return {
    version: 1,
    environmentId: thread.environmentId,
    threadId: thread.threadId,
    messageId: MessageId.make(itemId),
    text,
    start: 0,
    end: text.length,
    prefix: "",
    suffix: "",
  };
}
