/** Morichal: la palma del llano, en silueta. */
/** Las de la izquierda se quitan donde pasarían por detrás del texto. */
function Palma({ x, alto }: { x: number; alto: number }) {
  return (
    <g className={x < 650 ? 'izquierda' : undefined} transform={`translate(${x} 200) scale(${alto})`}>
      <path d="M-2 0 L-1 -70 L1 -70 L2 0Z" />
      {[-28, 8, 44, 80, 116, 152, 188, 208].map((giro) => (
        <path
          key={giro}
          transform={`translate(0 -70) rotate(${-giro}) scale(1 ${giro > 90 ? 1 : -1})`}
          d="M0 0Q16 11 34 -4Q15 3 0 0Z"
        />
      ))}
    </g>
  )
}

/** El técnico, igual que en la escena: casco, chaleco y carrete. */
function Tecnico() {
  return (
    <svg className="tecnico" viewBox="0 0 80 124">
      <path fill="#27466b" d="M26 78h12v36H26zM42 78h12v36H42z" />
      <path fill="#1d0b22" d="M23 110h16v9H23zM41 110h16v9H41z" />
      <ellipse fill="#ffcb1f" cx="15" cy="62" rx="9" ry="19" />
      <ellipse fill="#fff1d6" cx="11" cy="62" rx="6" ry="21" />
      <rect fill="#d9342b" x="21" y="42" width="38" height="41" rx="10" />
      <path fill="#ffe08a" d="M27 43h5v40h-5zM48 43h5v40h-5zM21 63h38v5H21z" />
      <rect fill="#d9342b" x="55" y="45" width="10" height="27" rx="5" />
      <circle fill="#c98d63" cx="60" cy="74" r="5.5" />
      <circle fill="#c98d63" cx="41" cy="27" r="17" />
      <circle fill="#1d0b22" cx="41" cy="28" r="2.2" />
      <circle fill="#1d0b22" cx="53" cy="28" r="2.2" />
      <path fill="#ffcb1f" d="M20 23a21 21 0 0 1 42 0h3v4H18v-4z" />
    </svg>
  )
}

/** El atardecer del llano, dibujado con CSS y SVG: se ve sin esperar a la escena 3D. */
function Atardecer() {
  return (
    <div className="atardecer" aria-hidden="true">
      <div className="sol" />
      <svg className="palmas" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMax slice">
        <g fill="#c94a45">
          <path d="M0 176h1200v24H0z" />
          {[60, 250, 430, 640, 815, 1010, 1150].map((x, i) => (
            <Palma key={x} x={x} alto={1.35 + (i % 3) * 0.3} />
          ))}
        </g>
        <g fill="#8f2f4d">
          <path d="M0 189h1200v11H0z" />
          {[150, 345, 560, 730, 920, 1090].map((x, i) => (
            <Palma key={x} x={x} alto={1.05 + (i % 3) * 0.25} />
          ))}
        </g>
      </svg>
      <div className="pasto">
        <Tecnico />
      </div>
    </div>
  )
}

export default Atardecer
