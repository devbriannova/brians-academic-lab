const previews = {
  'assignment-formatting': ['format', 'From draft to structured document', '<div class="demo-paper"><b>YOUR ASSIGNMENT</b><i></i><i></i><i></i><hr><small>01 · Clear headings</small><i></i><i></i><em>1</em></div><span class="demo-chip">Aa · Layout refined</span>'],
  'cover-page-design': ['cover', 'A cover page coming together', '<div class="demo-cover"><span>◈</span><b>YOUR PROJECT</b><small>A clear first impression</small><i></i><em>Designed for you</em></div>'],
  'powerpoint-design': ['slides', 'Presentation slides and charts', '<div class="demo-slide"><small>YOUR PRESENTATION</small><b>Ideas that connect.</b><div class="demo-bars"><i></i><i></i><i></i></div><span>01 / 03</span></div><span class="demo-chip">Story → Slides</span>'],
  'cv-creation': ['cv', 'A CV with a clean, professional hierarchy', '<div class="demo-cv"><aside><span>●</span><i></i><i></i><i></i></aside><div><b>YOUR NAME</b><small>Professional profile</small><i></i><i></i><hr><small>Experience & skills</small><i></i><i></i></div></div>'],
  'pdf-services': ['pdf', 'Documents merging into an organised PDF', '<div class="demo-pdf"><span>PDF<small>01</small></span><span>PDF<small>02</small></span><span>✓<small>Organised</small></span></div><span class="demo-chip">Merge · Split · Compress</span>'],
  'typing-services': ['typing', 'Handwritten notes becoming editable text', '<div class="demo-notes">Your ideas,<br>in your words.</div><span class="demo-arrow">→</span><div class="demo-typed"><b>EDITABLE TEXT</b><i></i><i></i><i></i><span class="demo-cursor">│</span></div>'],
  'online-registration-assistance': ['registration', 'Guided form completion with a progress indicator', '<div class="demo-form"><b>YOUR APPLICATION</b><div><span>1</span><span>2</span><span>3</span></div><i>Name <em>✓</em></i><i>Details <em>✓</em></i><i>Review <em>✓</em></i></div><span class="demo-chip">Guided · Not impersonated</span>'],
  'website-development': ['website', 'A responsive website layout', '<div class="demo-browser"><div>● ● ● <span>your-website</span></div><section><small>YOUR BRAND</small><b>Built for your<br>next big idea.</b><i>Explore →</i></section><footer><span></span><span></span><span></span></footer></div><div class="demo-phone"><b>YOUR<br>BRAND</b><i></i><i></i></div>'],
  'video-editing': ['video', 'Video footage with trimming and an editing timeline', '<div class="demo-video"><span>▶</span><small>Your story. In motion.</small></div><div class="demo-timeline"><i></i><i></i><i></i><b></b></div><span class="demo-chip">Cut · Colour · Captions</span>'],
  'spreadsheet-services': ['spreadsheet', 'An organised sheet calculating a total', '<div class="demo-sheet"><b>YOUR WORKBOOK</b><div><span>Item</span><span>Value</span><span>A</span><span>120</span><span>B</span><span>80</span><strong>Total</strong><strong>200</strong></div></div><span class="demo-chip">= SUM(B2:B3)</span>'],
};
export function servicePreview(id) {
  const entry = previews[id];
  if (!entry) return '';
  return `<div class="service-preview preview-${entry[0]}" role="img" aria-label="Illustrative preview: ${entry[1]}"><div class="preview-stage" aria-hidden="true">${entry[2]}</div><span class="preview-caption" aria-hidden="true">SERVICE PREVIEW</span></div>`;
}
