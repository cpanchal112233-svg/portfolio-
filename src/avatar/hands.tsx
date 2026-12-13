/** Cartoon hands. Wave and explain share the open palm; point keeps the index straight. */
export function HandGlyphs() {
  return (
    <>
      <g data-hand="rest">
        <rect x="-8" y="16" width="5" height="8" rx="2.2" fill="url(#ava-skin)" />
        <rect x="-2" y="15" width="5" height="9" rx="2.2" fill="url(#ava-skin-deep)" />
        <rect x="4" y="16" width="4.5" height="7" rx="2" fill="url(#ava-skin)" />
        <ellipse cx="0" cy="12" rx="11" ry="12" fill="url(#ava-skin)" />
        <ellipse cx="-11" cy="11" rx="4" ry="6" transform="rotate(18 -11 11)" fill="url(#ava-skin-deep)" />
      </g>
      <g data-hand="open">
        <ellipse cx="0" cy="11" rx="13" ry="11" fill="url(#ava-skin)" />
        <rect x="-15" y="14" width="6" height="22" rx="3" fill="url(#ava-skin)" stroke="#c98968" strokeWidth="0.6" />
        <rect x="-7.5" y="12" width="6" height="26" rx="3" fill="url(#ava-skin)" stroke="#c98968" strokeWidth="0.6" />
        <rect x="0.5" y="13" width="6" height="24" rx="3" fill="url(#ava-skin-deep)" stroke="#c98968" strokeWidth="0.6" />
        <rect x="8" y="15" width="5.5" height="20" rx="2.8" fill="url(#ava-skin)" stroke="#c98968" strokeWidth="0.6" />
        <ellipse cx="-15" cy="12" rx="4.6" ry="7" transform="rotate(36 -15 12)" fill="url(#ava-skin-deep)" stroke="#c98968" strokeWidth="0.6" />
      </g>
      <g data-hand="point">
        <ellipse cx="2" cy="14" rx="11" ry="10" fill="url(#ava-skin)" />
        <rect x="-3.2" y="-2" width="7" height="40" rx="3.4" fill="url(#ava-skin)" stroke="#c98968" strokeWidth="0.7" />
        <rect x="5" y="16" width="5" height="9" rx="2.4" fill="url(#ava-skin-deep)" />
        <rect x="9" y="17" width="4.5" height="8" rx="2.2" fill="url(#ava-skin)" />
        <ellipse cx="-12" cy="16" rx="4" ry="6" transform="rotate(40 -12 16)" fill="url(#ava-skin-deep)" />
      </g>
    </>
  )
}
