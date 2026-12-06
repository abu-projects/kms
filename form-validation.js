function displayFieldError(field, error) {
  const message = field.closest('.message-field')?.querySelector('[data-field-error]');
  if (!message) return;

  if (error) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
  if (message.textContent !== error) message.textContent = error;
}

export function clearFieldError(field) {
  displayFieldError(field, '');
}

export function validateForm(form, overrides = new Map()) {
  let firstInvalid;

  for (const field of form.elements) {
    if (!field.willValidate) continue;

    let error = overrides.get(field) || field.validationMessage;
    if (field.required && !field.value.trim()) error = form.dataset.requiredError;
    if (field.type === 'email' && field.validity.typeMismatch) error = form.dataset.emailError || error;

    displayFieldError(field, error);
    if (error) firstInvalid ??= field;
  }

  firstInvalid?.focus();
  return !firstInvalid;
}
