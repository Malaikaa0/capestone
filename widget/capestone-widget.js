/**
 * Capestone Widget v1
 * Embeddable form script with honeypot spam protection and idempotency
 * 
 * Usage: <script src="http://localhost:3001/widget.v1.js" data-key="YOUR_API_KEY"></script>
 */

(function() {
  'use strict';

  // Get the script tag that loaded this file
  const scriptTag = document.currentScript || document.querySelector('script[data-key]');
  if (!scriptTag) {
    console.error('[Capestone] Script tag not found');
    return;
  }

  const apiKey = scriptTag.getAttribute('data-key');
  if (!apiKey) {
    console.error('[Capestone] Missing data-key attribute');
    return;
  }

  // Extract backend URL from script src
  const scriptSrc = scriptTag.src;
  const backendUrl = scriptSrc.substring(0, scriptSrc.lastIndexOf('/'));

  // Generate unique submission key for idempotency
  // Format: apiKey-timestamp-random
  const submissionKey = `${apiKey}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Fetch widget configuration
  fetch(`${backendUrl}/api/widget/${apiKey}`)
    .then(response => response.json())
    .then(result => {
      if (!result.success) {
        throw new Error(result.error || 'Failed to load widget');
      }
      renderWidget(result.data);
    })
    .catch(error => {
      console.error('[Capestone] Failed to load widget:', error);
    });

  function renderWidget(config) {
    // Create container
    const container = document.createElement('div');
    container.id = 'capestone-widget';
    container.style.cssText = `
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
      max-width: 500px;
      margin: 20px auto;
      padding: 24px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    `;

    // Widget title
    const title = document.createElement('h3');
    title.textContent = config.name;
    title.style.cssText = `
      margin: 0 0 20px 0;
      font-size: 24px;
      font-weight: 600;
      color: #1f2937;
    `;
    container.appendChild(title);

    // Create form
    const form = document.createElement('form');
    form.id = 'capestone-form';

    // Render each field
    config.fields.forEach(field => {
      const fieldContainer = document.createElement('div');
      fieldContainer.style.cssText = 'margin-bottom: 16px;';

      const label = document.createElement('label');
      label.textContent = field.name + (field.required ? ' *' : '');
      label.style.cssText = `
        display: block;
        margin-bottom: 4px;
        font-size: 14px;
        font-weight: 500;
        color: #374151;
      `;
      fieldContainer.appendChild(label);

      let input;
      if (field.type === 'textarea') {
        input = document.createElement('textarea');
        input.rows = 4;
      } else {
        input = document.createElement('input');
        input.type = field.type;
      }

      input.name = field.name;
      input.required = field.required;
      if (field.placeholder) {
        input.placeholder = field.placeholder;
      }
      input.style.cssText = `
        width: 100%;
        padding: 8px 12px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font-size: 14px;
        box-sizing: border-box;
      `;
      input.addEventListener('focus', function() {
        this.style.outline = '2px solid #6366f1';
        this.style.outlineOffset = '0';
      });
      input.addEventListener('blur', function() {
        this.style.outline = 'none';
      });

      fieldContainer.appendChild(input);
      form.appendChild(fieldContainer);
    });

    // HONEYPOT FIELD - Hidden from users, bots will fill it
    const honeypot = document.createElement('input');
    honeypot.type = 'text';
    honeypot.name = 'website';
    honeypot.value = '';
    honeypot.style.cssText = 'display: none !important;';
    honeypot.setAttribute('tabindex', '-1');
    honeypot.setAttribute('autocomplete', 'off');
    form.appendChild(honeypot);

    // Message container (for success/error messages)
    const messageDiv = document.createElement('div');
    messageDiv.id = 'capestone-message';
    messageDiv.style.cssText = `
      margin-bottom: 16px;
      padding: 12px;
      border-radius: 6px;
      font-size: 14px;
      display: none;
    `;
    form.appendChild(messageDiv);

    // Submit button
    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.textContent = 'Submit';
    submitBtn.style.cssText = `
      width: 100%;
      padding: 10px 16px;
      background: #6366f1;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 16px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.2s;
    `;
    submitBtn.addEventListener('mouseenter', function() {
      this.style.background = '#4f46e5';
    });
    submitBtn.addEventListener('mouseleave', function() {
      this.style.background = '#6366f1';
    });
    form.appendChild(submitBtn);

    // Form submit handler
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      
      // Clear previous messages
      messageDiv.style.display = 'none';

      // Collect form data
      const formData = new FormData(form);
      const data = {};
      formData.forEach((value, key) => {
        data[key] = value;
      });

      // Extract honeypot value
      const honeypotValue = data.website || '';
      
      // Remove honeypot from data that will be saved
      delete data.website;

      // Disable submit button
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';

      // Submit to backend
      fetch(`${backendUrl}/api/submit/${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data: data,
          submissionKey: submissionKey,
          website: honeypotValue // Include honeypot for backend check
        })
      })
      .then(response => response.json())
      .then(result => {
        if (result.success) {
          // Success
          messageDiv.textContent = 'Thank you! Your submission has been received.';
          messageDiv.style.cssText = `
            margin-bottom: 16px;
            padding: 12px;
            border-radius: 6px;
            font-size: 14px;
            display: block;
            background: #d1fae5;
            color: #065f46;
            border: 1px solid #6ee7b7;
          `;
          form.reset();
        } else {
          throw new Error(result.error || 'Submission failed');
        }
      })
      .catch(error => {
        // Error
        messageDiv.textContent = error.message || 'Submission failed. Please try again.';
        messageDiv.style.cssText = `
          margin-bottom: 16px;
          padding: 12px;
          border-radius: 6px;
          font-size: 14px;
          display: block;
          background: #fee2e2;
          color: #991b1b;
          border: 1px solid #fca5a5;
        `;
      })
      .finally(() => {
        // Re-enable submit button
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit';
      });
    });

    container.appendChild(form);

    // Insert widget after script tag
    scriptTag.parentNode.insertBefore(container, scriptTag.nextSibling);
  }
})();
