import { createFileRoute } from "@tanstack/react-router";
import { FactoryChatSurface } from "@/components/fabriek/FactoryChat";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Factory chat · Fabriek" },
      {
        name: "description",
        content: "A text-first conversation with the Fabriek factory. Chat interface preview.",
      },
      { property: "og:title", content: "Factory chat · Fabriek" },
      {
        property: "og:description",
        content: "Discuss factory progress, next actions and project reviews.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  return (
    <div className="chat-page h-[calc(100dvh-90px)] min-h-96">
      <FactoryChatSurface />
    </div>
  );
}
