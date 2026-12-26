const form = document.getElementById('form');
const status = document.getElementById('status');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.agreed = form.agreed.checked;
  const clean = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();
  if (clean(data.signature) !== clean(data.fullName)) {
    status.textContent = 'Your signature must match your full legal name.';
    return;
  }
  const button = form.querySelector('button');
  button.disabled = true;
  status.textContent = 'Submitting…';
  try {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error);
    form.reset();
    status.textContent = `Signed and submitted. Your reference number is ${out.id}.`;
  } catch (err) {
    status.textContent = err.message || 'Could not submit. Check your connection and try again.';
  } finally {
    button.disabled = false;
  }
});
