/**
 * Renders `title` with the `italic` substring set in italic Playfair, e.g.
 * "Made by hand, *worn with heart*". If `italic` is not found it is appended.
 */
export function ItalicTitle({ title, italic }: { title: string; italic?: string }) {
  if (!italic) return <>{title}</>;
  const index = title.indexOf(italic);
  if (index === -1) {
    return (
      <>
        {title} <em className="italic">{italic}</em>
      </>
    );
  }
  return (
    <>
      {title.slice(0, index)}
      <em className="italic">{italic}</em>
      {title.slice(index + italic.length)}
    </>
  );
}
