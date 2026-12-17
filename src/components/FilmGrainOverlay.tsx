export function FilmGrainOverlay() {
  return (
    <svg
      aria-hidden="true"
      className="film-grain-overlay"
      xmlns="http://www.w3.org/2000/svg"
    >
      <filter id="reelforge-grain">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.78"
          numOctaves="3"
          stitchTiles="stitch"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#reelforge-grain)" />
    </svg>
  );
}
