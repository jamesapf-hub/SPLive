export type TileIconName =
  | "bolt"
  | "plus"
  | "multiply"
  | "letters"
  | "bulb"
  | "puzzle"
  | "paper"
  | "book"
  | "pen"
  | "sound"
  | "flask"
  | "compass"
  | "clock"
  | "chat"
  | "tv"
  | "phone"
  | "users"
  | "board";

export function TileIcon({ name }: { name: TileIconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "bolt" && <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />}
      {name === "plus" && <path d="M12 5v14M5 12h14" />}
      {name === "multiply" && <path d="M18 6 6 18M6 6l12 12" />}
      {name === "letters" && (
        <>
          <path d="M5 19 12 5l7 14" />
          <path d="M8.5 13h7" />
        </>
      )}
      {name === "bulb" && (
        <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2z" />
      )}
      {name === "puzzle" && (
        <path d="M10 5.5a2 2 0 1 1 4 0V7h3a1.5 1.5 0 0 1 1.5 1.5v3H17a2 2 0 1 0 0 4h1.5v3A1.5 1.5 0 0 1 17 20h-3v-1.5a2 2 0 1 0-4 0V20H7a1.5 1.5 0 0 1-1.5-1.5v-3H7a2 2 0 1 0 0-4H5.5v-3A1.5 1.5 0 0 1 7 7h3V5.5z" />
      )}
      {name === "paper" && (
        <>
          <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z" />
          <path d="M14 2v5h5M9 13h6M9 17h6" />
        </>
      )}
      {name === "book" && (
        <>
          <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v17H4.5A2.5 2.5 0 0 0 2 22V5.5z" />
          <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v17h7.5a2.5 2.5 0 0 1 2.5 2V5.5z" />
        </>
      )}
      {name === "pen" && (
        <>
          <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z" />
          <path d="m15 5 4 4" />
        </>
      )}
      {name === "sound" && (
        <>
          <path d="M11 5 6 9H3v6h3l5 4V5z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.8 5.5a9.5 9.5 0 0 1 0 13" />
        </>
      )}
      {name === "flask" && (
        <>
          <path d="M10 3h4M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3" />
          <path d="M7.5 15h9" />
        </>
      )}
      {name === "compass" && (
        <>
          <circle cx={12} cy={12} r={9} />
          <path d="m15.5 8.5-2.1 4.9-4.9 2.1 2.1-4.9 4.9-2.1z" />
        </>
      )}
      {name === "clock" && (
        <>
          <circle cx={12} cy={12} r={9} />
          <path d="M12 7v5l3.5 2" />
        </>
      )}
      {name === "chat" && (
        <>
          <path d="M21 12a8 8 0 0 1-8 8H7l-4 2 1.2-3.6A8 8 0 1 1 21 12z" />
          <path d="M8.5 11.5h7M8.5 14.5h4" />
        </>
      )}
      {name === "tv" && (
        <>
          <rect x={3} y={5} width={18} height={12} rx={2} />
          <path d="M8 21h8M12 17v4" />
        </>
      )}
      {name === "phone" && (
        <>
          <rect x={7} y={2.5} width={10} height={19} rx={2.5} />
          <path d="M11.5 18h1" />
        </>
      )}
      {name === "users" && (
        <>
          <circle cx={9} cy={8.5} r={3} />
          <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" />
          <circle cx={16.5} cy={9.5} r={2.2} />
          <path d="M16.5 14.2a4.3 4.3 0 0 1 4 4.3" />
        </>
      )}
      {name === "board" && (
        <>
          <rect x={3} y={4} width={18} height={12} rx={1.5} />
          <path d="M12 16v4M8 20l4-4 4 4M7.5 9h5M7.5 12h8" />
        </>
      )}
    </svg>
  );
}
