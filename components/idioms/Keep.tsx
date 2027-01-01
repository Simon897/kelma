/** An article stays with its word at the end of a line: "il-", then "qalb" below it, is hard to read. */
export function Keep({ children }: { children: string }) {
  return children.split(/(\S*\p{L}-\p{L}\S*)/u).map((x, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {x}
      </span>
    ) : (
      x
    ),
  );
}
