// Keep the message as Unicode until the final WhatsApp URL is built.
export function whatsappDestination(phone, message, desktop = false) {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (digits.length < 8 || digits.length > 15) throw new Error('Invalid WhatsApp recipient.');
  return `https://${desktop ? 'web.whatsapp.com' : 'api.whatsapp.com'}/send?phone=${digits}&text=${encodeURIComponent(message)}`;
}
let dialog;
export function showWhatsAppComposer(link) {
  const incoming = new URL(link);
  if (incoming.hostname !== 'wa.me') throw new Error('Invalid enquiry link.');
  const phone = incoming.pathname.slice(1), message = incoming.searchParams.get('text') || '';
  if (!dialog) {
    dialog = document.createElement('dialog'); dialog.className = 'wa-dialog';
    dialog.innerHTML = '<h2>Your WhatsApp enquiry</h2><p>Review or edit your message before sending.</p><label for="wa-message">Message</label><textarea id="wa-message" spellcheck="true"></textarea><div class="button-row"><a class="btn primary" id="wa-open" target="_blank" rel="noopener noreferrer">Open WhatsApp</a><a class="btn outline" id="wa-web" target="_blank" rel="noopener noreferrer">WhatsApp Web</a><button class="btn outline" type="button" id="wa-copy">Copy message</button><button class="btn outline" type="button" id="wa-close">Close</button></div><p class="wa-copy-status" role="status"></p><p class="fineprint">If WhatsApp changes the message or drops emojis, copy it here and paste it into the chat. Sending still happens in WhatsApp.</p>';
    document.body.append(dialog);
    dialog.querySelector('#wa-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('#wa-copy').addEventListener('click', async () => {
      const area = dialog.querySelector('textarea'), status = dialog.querySelector('.wa-copy-status');
      try { await navigator.clipboard.writeText(area.value); status.textContent = 'Message copied, including emojis. Paste it into WhatsApp.'; }
      catch { area.focus(); area.select(); status.textContent = 'Copy is unavailable in this browser. The message is selected—press Ctrl+C or Command+C.'; }
    });
    dialog.querySelector('textarea').addEventListener('input', updateLinks);
  }
  function updateLinks() {
    const value = dialog.querySelector('textarea').value;
    dialog.querySelector('#wa-open').href = whatsappDestination(dialog.dataset.phone, value);
    dialog.querySelector('#wa-web').href = whatsappDestination(dialog.dataset.phone, value, true);
  }
  // Install the input handler using the current dialog recipient, not an older enquiry.
  dialog.dataset.phone = phone; dialog.querySelector('textarea').value = message;
  dialog.querySelector('.wa-copy-status').textContent = ''; updateLinks();
  if (!dialog.open) dialog.showModal();
}
document.addEventListener('click', event => {
  const anchor = event.target.closest?.('a[data-whatsapp]');
  if (!anchor || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault(); showWhatsAppComposer(anchor.href);
});
