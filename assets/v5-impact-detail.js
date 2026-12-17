/*
 * Angel Chien V5
 * Phase 2 - Executive Impact Detail Controller
 *
 * Requires:
 * - v5-impact-content.js
 * - v5-impact-detail.css
 *
 * Enhances the existing V4 impact dialog.
 */

(() => {
  'use strict';

  const modal = document.getElementById('modal');
  const modalBody = document.getElementById('modalbody');

  if (!modal || !modalBody) return;

  const originalShowCase = window.showCase;
  const originalCloseModal = window.closeModal;

  let previousFocus = null;

  function section(title, content, className = '') {
    const wrapper = document.createElement('section');
    wrapper.className = `v5-detail-section ${className}`;

    const heading = document.createElement('h3');
    heading.textContent = title;

    const paragraph = document.createElement('p');
    paragraph.textContent = content;

    wrapper.append(heading, paragraph);
    return wrapper;
  }

  function enhancedShowCase(index) {
    if (typeof originalShowCase !== 'function') return;

    previousFocus = document.activeElement;

    // Preserve existing modal behavior
    originalShowCase(index);

    const language = document.documentElement.lang === 'zh-TW'
      ? 'zh'
      : 'en';

    const source = window.V5ImpactContent?.[language]?.[index];

    // Keep original dialog if new content is unavailable
    if (!source) return;

    const data = (typeof D !== 'undefined')
      ? D?.[language]?.cases?.[index]
      : null;

    if (!data) return;

    const labels = language === 'zh'
      ? {
          challenge: '改善前的問題',
          approach: '改善方式',
          result: '衡量成果',
          scope: '衡量範圍',
          value: '商業價值'
        }
      : {
          challenge: 'Business Challenge',
          approach: 'Improvement Approach',
          result: 'Measured Result',
          scope: 'Measurement Scope',
          value: 'Business Value'
        };

    const container = document.createElement('div');

    const header = document.createElement('div');
    header.className = 'v5-detail-heading';

    const title = document.createElement('h2');
    title.className = 'serif';
    title.textContent = `${data[0]} · ${data[1]}`;

    header.appendChild(title);
    container.appendChild(header);

    container.appendChild(
      section(labels.challenge, source.challenge)
    );

    container.appendChild(
      section(labels.approach, data[4])
    );

    container.appendChild(
      section(labels.result, data[2], 'v5-detail-result')
    );

    container.appendChild(
      section(labels.scope, data[3])
    );

    container.appendChild(
      section(labels.value, data[5], 'v5-detail-value')
    );

    modalBody.replaceChildren(container);

    const dialog = modal.querySelector('.dialog');

    if (dialog) {
      dialog.classList.add('v5-impact-dialog');
    }

    const closeButton = modal.querySelector('.close');
    if (closeButton) closeButton.focus();
  }

  function enhancedCloseModal() {
    if (typeof originalCloseModal === 'function') {
      originalCloseModal();
    }

    const dialog = modal.querySelector('.dialog');

    if (dialog) {
      dialog.classList.remove('v5-impact-dialog');
    }

    if (previousFocus?.isConnected) {
      previousFocus.focus();
    }

    previousFocus = null;
  }

  window.showCase = enhancedShowCase;
  window.closeModal = enhancedCloseModal;
})();
