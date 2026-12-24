const iconPaths={
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/>',
  phone:'<rect x="5.5" y="2" width="13" height="20" rx="3"/><path d="M11 18.5h2"/>',
  laptop:'<rect x="4" y="4" width="16" height="12" rx="1.8"/><path d="M4 16 1.5 19a1 1 0 0 0 1 1h19a1 1 0 0 0 1-1L20 16"/>',
  audio:'<path d="M3 16v-4a9 9 0 0 1 18 0v4"/><rect x="3" y="12" width="5" height="9" rx="2"/><rect x="16" y="12" width="5" height="9" rx="2"/>',
  watch:'<rect x="5" y="5" width="14" height="14" rx="4"/><path d="M7 5 8 1.5h8L17 5M7 19l1 3.5h8l1-3.5m-5-10v3.5l2.5 1.5"/>',
  plug:'<path d="m12 5 7 7M16 3l-3 3m8 2-3 3M13 6l-5 5a4 4 0 0 0 6 6l5-5M9 16l-4 4H2"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  heart:'<path d="M20.8 4.9a5.6 5.6 0 0 0-7.9 0l-.9 1-.9-1a5.6 5.6 0 0 0-7.9 7.9l8.8 8.4 8.8-8.4a5.6 5.6 0 0 0 0-7.9Z"/>',
  user:'<circle cx="12" cy="7.5" r="4.4"/><path d="M3.8 21a8.4 7 0 0 1 16.4 0"/>',
  cart:'<path d="M1.5 3.5h3l2.7 12.1a1.5 1.5 0 0 0 1.5 1.1h9.5a1.6 1.6 0 0 0 1.5-1.2l2-8.5H5.4"/><circle cx="9" cy="20.6" r="1" fill="currentColor"/><circle cx="18" cy="20.6" r="1" fill="currentColor"/>',
  bag:'<path d="M3 7H21L22 21H2ZM8 9V6a4 4 0 0 1 8 0v3m-7 5h6m-3-3v6"/>',
  truck:'<path d="M2 17V5h12v12H8m-4 0H2m12-9h4l4 5v4h-2m-4 0h-2M2 9h5m-5 4h3"/><circle cx="6" cy="18" r="2.25"/><circle cx="18" cy="18" r="2.25"/>',
  bolt:'<path fill="currentColor" stroke="none" d="M10.7 1.2H21L13.2 10h6.5L5.3 23.7l4.9-10H3.1Z"/>',
  tag:'<path d="M3 4a1 1 0 0 1 1-1h8l9 9a1.5 1.5 0 0 1 0 2l-7 7a1.5 1.5 0 0 1-2 0l-9-9Z"/><circle cx="8" cy="8" r="1.5"/>',
  apple:'<path fill="currentColor" stroke="none" d="M17.1.6c.2 1.5-.5 2.9-1.3 3.8-.9 1-2.3 1.8-3.8 1.7-.2-1.4.5-2.9 1.4-3.8.9-.9 2.5-1.7 3.7-1.7ZM22 17.6c-.5 1.4-1.3 2.8-2.1 3.9-1.1 1.5-2.1 2.5-3.8 2.5-1.4 0-2.2-1-4.1-1s-2.8 1-4.1 1c-1.6 0-2.7-1.5-3.7-2.8C1 16.8.6 11.4 3 8.4a6.1 6.1 0 0 1 5-2.5c1.7 0 3.2 1.2 4.2 1.2 1 0 2.9-1.3 4.9-1.3 1.6 0 3.5.9 4.6 2.4-4.2 2.4-3.5 7.9.3 9.4Z"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
  trash:'<path d="M3 6h18m-13 0V3h8v3M5 6l1.5 15h11L19 6M10 10v7m4-7v7"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  box:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5m-9 5-9-5m9 5v10M7.5 4.5l9 5"/>',
  home:'<path d="M3 10 12 2l9 8v11h-6v-7H9v7H3Z"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 0 1 6 0c0 2.3-3 2.3-3 5m0 3h.01"/>'
};
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconPaths[name]+'</svg>';
export { icon };
