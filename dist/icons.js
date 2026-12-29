const paths={
  home:'<path fill="#ffe4aa" d="M5 12v10h18V12L14 4Z"/><path d="M11 22v-7h6v7" fill="#fac1a1"/><path d="m2 12 10-9q2-2 4 0l10 9-2 2-10-8-10 8Z" fill="#ff9998"/>',
  down:'<path d="m7 11 7 7 7-7"/>',
  volume:'<path d="M3 10h5l7-6v20l-7-6H3z" fill="#ffca7e"/><path d="M19 10q4 4 0 8m4-12q7 8 0 16"/>',
  muted:'<path d="M3 10h5l7-6v20l-7-6H3z" fill="#c7dcf0"/><path d="m20 11 6 6m0-6-6 6"/>',
  help:'<path stroke-width="3.4" d="M8 9c0-8 13-8 12 0 0 5-6 4-6 9"/><circle cx="14" cy="24" r="2.2" stroke="none" fill="currentColor"/>',
  camera:'<path d="M6 8h3l2-4h7l2 4h2q4 0 4 4v8q0 4-4 4H6q-4 0-4-4v-8q0-4 4-4Z"/><circle cx="14" cy="15.5" r="5"/><circle fill="currentColor" stroke="none" cx="22" cy="11.5" r="1.2"/>',
  undo:'<path stroke-width="2.9" d="m11 4-8 7 8 7M4 11h10q11 0 11 12"/>',
  redo:'<path stroke-width="2.9" d="m17 4 8 7-8 7m7-7H14Q3 11 3 23"/>',
  bin:'<path d="M5 8h18l-1.5 15q-.5 2-3 2h-9q-2.5 0-3-2Z" fill="#ffc5b7"/><path d="M3 7h22M10 6l1-3h6l1 3m-7 6 .5 8m5.5-8-.5 8"/>',
  palette:'<path fill="#ffdc9d" d="M14 26a12 12 0 1 1 12-13c0 9-11 0-8 8q2 5-4 5Z"/><g stroke="none"><circle cx="8" cy="17" r="2.5" fill="#fa8c92"/><circle cx="9" cy="10" r="2.5" fill="#f7923b"/><circle cx="15" cy="7" r="2.5" fill="#86b459"/><circle cx="21" cy="11" r="2.5" fill="#65b0e4"/></g>',
  guide:'<path fill="#e1cdfa" d="M3 7q6-3 11 1 5-4 11-1v17q-6-3-11 0-5-3-11 0Z"/><path d="M14 8v15"/><path d="M6 11q2-1 5 .5M6 15q2-1 5 .5" stroke-width="1.6"/><path d="M17 6V3h5v10l-2.5-2-2.5 2Z" stroke-width="1.4" fill="#ffad71"/>',
  minus:'<path d="M6 14h16" stroke-width="3"/>',
  plus:'<path d="M6 14h16M14 6v16" stroke-width="3"/>',
  fit:'<path d="M10 4H4v6m14-6h6v6M4 18v6h6m14-6v6h-6"/>',
  close:'<path d="m7 7 14 14M7 21 21 7" stroke-width="3.2"/>',
  smaller:'<circle cx="12" cy="12" r="9"/><path d="m19 19 6 6M8 12h8"/>',
  bigger:'<circle cx="12" cy="12" r="9"/><path d="m19 19 6 6M8 12h8m-4-4v8"/>',
  flip:'<path fill="#a8d2f1" d="M10 5 2 22h8Z"/><path d="M18 5v17h8ZM14 3v22" stroke-dasharray="3 3"/>',
  front:'<rect x="3" y="3" width="15" height="15" rx="3"/><rect x="10" y="10" width="15" height="15" rx="3" fill="#acdba3"/>',
  copy:'<path d="M7 19H5a2 2 0 0 1-2-2V5q0-2 2-2h12q2 0 2 2v2"/><rect x="9" y="9" width="16" height="16" rx="3" fill="#ffe4a2"/><path d="M13 17h8m-4-4v8"/>',
  check:'<path d="m4 15 7 7L25 6" stroke-width="3.5"/>',
  eye:'<path d="M2 14q12-17 24 0-12 17-24 0z" fill="#fff"/><circle cx="14" cy="14" r="4" fill="#7bc3d5"/>',
  download:'<path d="M14 2v16m-7-7 7 7 7-7M4 18v6h20v-6"/>',
  share:'<path d="M14 17V2m-6 6 6-6 6 6M8 12H4v13h20V12h-4"/>'
}
export function icon(id){
  return '<svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+paths[id]+'</svg>'
}
