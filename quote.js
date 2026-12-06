{
  const form = document.querySelector('.quote-form');
  const name = form.elements.namedItem('name');
  const phone = form.elements.namedItem('phone');
  const sector = form.elements.namedItem('sector');
  const service = form.elements.namedItem('service');
  const details = form.elements.namedItem('details');
  const submit = form.querySelector('.message-submit');
  const review = form.querySelector('.quote-review');
  const preview = review.querySelector('.quote-preview');
  const send = review.querySelector('a');
  const placeholder = service.options[0];
  const groups = new Map(Array.from(service.querySelectorAll('optgroup'), (group) => [group.dataset.sector, group]));

  function clearReview() {
    review.hidden = true;
    send.removeAttribute('href');
    preview.textContent = '';
  }

  function filterServices(selected = '') {
    const group = groups.get(sector.value);
    service.replaceChildren(placeholder);
    if (group) service.append(group);
    service.disabled = !group;
    service.value = selected;
    if (service.selectedIndex < 0) service.selectedIndex = 0;
  }

  function normalizePhone(value) {
    return value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15));
  }

  function labelFor(field) {
    return field.labels[0].firstElementChild.textContent;
  }

  sector.addEventListener('change', () => {
    filterServices();
    clearReview();
  });

  form.addEventListener('input', (event) => {
    if ([name, phone, details].includes(event.target)) event.target.setCustomValidity('');
    clearReview();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const phoneValue = normalizePhone(phone.value.trim());
    const digitCount = phoneValue.replace(/[^0-9]/g, '').length;
    const validPhone = /^\+?[0-9 ()-]+$/.test(phoneValue) && digitCount >= 7 && digitCount <= 15;
    name.setCustomValidity(name.value.trim().length >= 2 ? '' : form.dataset.textError);
    details.setCustomValidity(details.value.trim().length >= 12 ? '' : form.dataset.textError);
    phone.setCustomValidity(validPhone ? '' : form.dataset.phoneError);
    if (!form.reportValidity()) return;

    const message = [
      form.dataset.quoteTitle,
      `${labelFor(name)}: ${name.value.trim()}`,
      `${labelFor(phone)}: ${phoneValue}`,
      `${labelFor(sector)}: ${sector.selectedOptions[0].textContent.trim()}`,
      `${labelFor(service)}: ${service.selectedOptions[0].textContent.trim()}`,
      `${labelFor(details)}: ${details.value.trim()}`,
    ].join('\n');
    const url = new URL(form.dataset.whatsapp);
    url.searchParams.set('text', message);
    preview.textContent = message;
    send.href = url.href;
    review.hidden = false;
    send.focus();
  });

  const requestedService = new URLSearchParams(location.search).get('service');
  const requestedOption = Array.from(service.options).find((option) => option.value === requestedService);
  if (requestedOption?.parentElement.dataset.sector) {
    sector.value = requestedOption.parentElement.dataset.sector;
  }
  filterServices(requestedOption?.value ?? service.value);
  submit.disabled = false;
}
