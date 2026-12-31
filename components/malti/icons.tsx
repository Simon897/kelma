const icon = (path: React.ReactNode) =>
  function MaltiIcon() {
    return (
      <svg aria-hidden viewBox="0 0 24 24">
        {path}
      </svg>
    );
  };
export const PlayIcon = icon(<path data-fill d="M7 4.5v15l12-7.5z" />);
export const StopIcon = icon(<path data-fill d="M6 6h12v12H6z" />);
export const WordsIcon = icon(<path d="M3 7h18M3 12h7M14 12h7M3 17h12" />);
export const PrevIcon = icon(<path d="M15 5l-7 7 7 7" />);
export const NextIcon = icon(<path d="M9 5l7 7-7 7" />);
