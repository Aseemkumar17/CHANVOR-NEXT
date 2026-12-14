import { permanentRedirect } from "next/navigation";

export default function LegacyCollectionLink() {
  permanentRedirect("/collection");
}
