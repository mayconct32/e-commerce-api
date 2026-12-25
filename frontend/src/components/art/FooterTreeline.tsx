export function FooterTreeline() {
  return (
    <div className="footer-treeline" aria-hidden="true">
      <svg viewBox="0 0 480 56" preserveAspectRatio="xMidYMax slice" focusable="false">
        <rect x="0" y="46" width="480" height="10" fill="#0b110d" />
        <rect x="0" y="42" width="480" height="4" fill="#101a13" />

        <g fill="#14241a">
          <rect x="12" y="20" width="30" height="22" />
          <rect x="18" y="12" width="18" height="12" />
          <rect x="24" y="4" width="6" height="12" />
          <rect x="94" y="22" width="24" height="20" />
          <rect x="99" y="15" width="14" height="10" />
          <rect x="104" y="8" width="4" height="10" />
          <rect x="394" y="18" width="32" height="24" />
          <rect x="400" y="10" width="20" height="10" />
          <rect x="407" y="2" width="6" height="10" />
          <rect x="442" y="24" width="26" height="18" />
          <rect x="448" y="16" width="14" height="10" />
          <rect x="452" y="10" width="6" height="8" />
        </g>

        <g fill="#1a2f20">
          <rect x="48" y="26" width="26" height="16" />
          <rect x="54" y="18" width="14" height="10" />
          <rect x="58" y="12" width="6" height="8" />
          <rect x="128" y="28" width="22" height="14" />
          <rect x="133" y="20" width="12" height="10" />
          <rect x="136" y="14" width="6" height="8" />
          <rect x="352" y="27" width="26" height="15" />
          <rect x="358" y="19" width="14" height="10" />
          <rect x="362" y="13" width="6" height="8" />
        </g>

        <g fill="#3b2a19">
          <rect x="24" y="40" width="6" height="8" />
          <rect x="104" y="40" width="4" height="8" />
          <rect x="59" y="40" width="4" height="8" />
          <rect x="137" y="40" width="4" height="8" />
          <rect x="407" y="40" width="6" height="8" />
          <rect x="453" y="40" width="5" height="8" />
          <rect x="363" y="40" width="4" height="8" />
        </g>

        <g fill="#213828">
          <rect x="190" y="30" width="20" height="12" />
          <rect x="195" y="23" width="10" height="8" />
          <rect x="198" y="18" width="4" height="6" />
          <rect x="304" y="30" width="20" height="12" />
          <rect x="309" y="23" width="10" height="8" />
          <rect x="312" y="18" width="4" height="6" />
        </g>

        <g fill="#3b2a19">
          <rect x="198" y="42" width="4" height="6" />
          <rect x="312" y="42" width="4" height="6" />
        </g>

        {/* Fogueira de acampamento: pequeno ponto de descanso na linha do horizonte. */}
        <rect x="250" y="40" width="12" height="3" fill="#4a321c" />
        <rect x="253" y="35" width="6" height="5" fill="#c8553d" />
        <rect x="254" y="32" width="4" height="3" fill="#e8b23a" />
        <rect x="255" y="29" width="2" height="3" fill="#ffe08a" />
        <rect x="256" y="30" width="2" height="2" fill="#fff3c4" className="footer-treeline__spark" />
        <rect x="248" y="41" width="16" height="2" fill="#2b1c10" />
      </svg>
    </div>
  );
}
