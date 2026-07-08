/**
 * Ergo Space — theme.js
 * Minimal vanilla JS. No external dependencies.
 */
(function () {
  'use strict';

  document.documentElement.classList.remove('no-js');

  // Mobile menu toggle
  var menuToggle = document.querySelector('[data-menu-toggle]');
  var mobileNav = document.getElementById('MobileNav');

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', function () {
      var expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      mobileNav.hidden = expanded;
    });
  }

  // Collection sort: submit on change
  var sortSelect = document.querySelector('[data-sort-select]');
  if (sortSelect) {
    sortSelect.addEventListener('change', function () {
      sortSelect.form.submit();
    });
  }

  // Product page: update price + button state when the variant changes
  var variantSelect = document.querySelector('[data-variant-select]');
  if (variantSelect) {
    variantSelect.addEventListener('change', function () {
      var option = variantSelect.options[variantSelect.selectedIndex];
      var form = variantSelect.closest('form');
      var priceContainer = document.querySelector('[id^="ProductPrice-"]');
      var submitButton = form ? form.querySelector('button[name="add"]') : null;

      if (priceContainer && option.dataset.price) {
        var compare = option.dataset.comparePrice;
        priceContainer.innerHTML = compare
          ? '<span class="price price--sale">' + option.dataset.price + '</span>' +
            '<s class="price price--compare">' + compare + '</s>'
          : '<span class="price">' + option.dataset.price + '</span>';
      }

      if (submitButton) {
        var available = !option.disabled;
        submitButton.disabled = !available;
        submitButton.textContent = available
          ? submitButton.dataset.addToCartText || submitButton.textContent
          : submitButton.dataset.soldOutText || 'Sold out';
      }
    });

    var addButton = document.querySelector('button[name="add"]');
    if (addButton) {
      addButton.dataset.addToCartText = addButton.textContent.trim();
    }
  }
})();
