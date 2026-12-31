import type { AssistantCitation } from "@platy/contracts/assistantCitations";
import { MessageId } from "@platy/contracts/baseSchemas";
import type { ScopedThreadRef } from "@platy/contracts/environment";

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
