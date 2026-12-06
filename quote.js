import { clearFieldError, validateForm } from './form-validation.js';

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
  const chooseService = placeholder.textContent;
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
    placeholder.textContent = group ? chooseService : service.dataset.chooseSectorFirst;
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
    clearFieldError(service);
    clearReview();
  });

  form.addEventListener('input', (event) => {
    clearFieldError(event.target);
    clearReview();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const phoneValue = normalizePhone(phone.value.trim());
    const digitCount = phoneValue.replace(/[^0-9]/g, '').length;
    const validPhone = /^\+?[0-9 ()-]+$/.test(phoneValue) && digitCount >= 7 && digitCount <= 15;
    const errors = new Map();
    if (name.value && name.value.trim().length < name.minLength) {
      errors.set(name, form.dataset.nameError);
    }
    if (details.value && details.value.trim().length < details.minLength) {
      errors.set(details, form.dataset.detailsError);
    }
    if (phone.value && !validPhone) errors.set(phone, form.dataset.phoneError);
    if (!validateForm(form, errors)) return;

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

  const params = new URLSearchParams(location.search);
  const requestedSector = params.get('sector');
  const requestedService = params.get('service');
  const requestedOption = Array.from(service.options).find((option) => option.value === requestedService);
  const serviceSector = requestedOption?.parentElement.dataset.sector;
  if (serviceSector) sector.value = serviceSector;
  else if (groups.has(requestedSector)) sector.value = requestedSector;

  filterServices(requestedOption?.value ?? service.value);
  form.noValidate = true;
  submit.disabled = false;
}
