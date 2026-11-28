export default function ConversationBubble({ speaker, text, lang }) {
  return (
    <div className={`bubble ${speaker} ${lang === "ml" ? "ml-text" : ""}`}>{text}</div>
  );
}
