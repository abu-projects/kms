{
  const form = document.querySelector('.contact-form');
  const name = form.elements.namedItem('name');
  const email = form.elements.namedItem('email');
  const message = form.elements.namedItem('message');
  const textFields = [name, message];

  for (const field of textFields) {
    field.addEventListener('input', () => field.setCustomValidity(''));
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    for (const field of textFields) {
      const valid = field.value.trim().length >= field.minLength;
      field.setCustomValidity(valid ? '' : form.dataset.textError);
    }
    if (!form.reportValidity()) return;

    const lines = [name, email, message].map((field) => {
      const label = field.labels[0].firstElementChild.textContent;
      return `${label}: ${field.value.trim()}`;
    });
    const url = new URL(form.dataset.whatsapp);
    url.searchParams.set('text', lines.join('\n'));
    window.location.assign(url.href);
  });

  form.querySelector('.message-submit').disabled = false;
}
