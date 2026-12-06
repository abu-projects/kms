import { clearFieldError, validateForm } from './form-validation.js';

{
  const form = document.querySelector('.contact-form');
  const name = form.elements.namedItem('name');
  const email = form.elements.namedItem('email');
  const message = form.elements.namedItem('message');
  form.addEventListener('input', (event) => clearFieldError(event.target));

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const errors = new Map();
    if (name.value.trim().length < name.minLength) errors.set(name, form.dataset.nameError);
    if (message.value.trim().length < message.minLength) errors.set(message, form.dataset.messageError);
    if (!validateForm(form, errors)) return;

    const lines = [name, email, message].map((field) => {
      const label = field.labels[0].firstElementChild.textContent;
      return `${label}: ${field.value.trim()}`;
    });
    const url = new URL(form.dataset.whatsapp);
    url.searchParams.set('text', lines.join('\n'));
    window.location.assign(url.href);
  });

  form.noValidate = true;
  form.querySelector('.message-submit').disabled = false;
}
