(() => {
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.primary-nav');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      nav.classList.toggle('is-open', !expanded);
    });
    nav.addEventListener('click', event => {
      if (event.target.closest('a')) {
        nav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const header = document.querySelector('.site-header');
  const progressBar = document.querySelector('.scroll-progress');
  if (header || progressBar) {
    let ticking = false;
    const onScroll = () => {
      const y = window.scrollY;
      if (header) header.classList.toggle('is-scrolled', y > 24);
      if (progressBar) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docHeight > 0 ? Math.min(Math.max(y / docHeight, 0), 1) : 0;
        progressBar.style.transform = `scaleX(${ratio})`;
      }
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    }, { passive: true });
    onScroll();
  }

  const dateInputs = document.querySelectorAll('[data-future-date]');
  const setMinDates = () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Detroit',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date()).map(part => [part.type, part.value]));
    const detroitDate = `${parts.year}-${parts.month}-${parts.day}`;
    dateInputs.forEach(input => { input.min = detroitDate; });
  };
  setMinDates();

  const revealItems = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-revealed'));
  }

  const counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        const end = Number(element.dataset.count);
        const startedAt = performance.now();
        const duration = 1000;
        const animate = now => {
          const t = Math.min((now - startedAt) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 4);
          element.textContent = String(Math.round(end * eased));
          if (t < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
        observer.unobserve(element);
      });
    }, { threshold: 0.3 });
    counters.forEach(counter => observer.observe(counter));
  } else {
    counters.forEach(counter => { counter.textContent = counter.dataset.count; });
  }

  const heroSlides = [...document.querySelectorAll('[data-hero-slide]')];
  const heroVisuals = [...document.querySelectorAll('[data-hero-visual]')];
  const heroControls = [...document.querySelectorAll('[data-slide-target]')];
  if (heroSlides.length > 1) {
    let activeHero = 0;
    let heroTimer;
    let heroPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const heroPauseButton = document.querySelector('[data-hero-pause]');
    const showHero = index => {
      activeHero = index % heroSlides.length;
      heroSlides.forEach((slide, i) => slide.classList.toggle('is-active', i === activeHero));
      heroVisuals.forEach((visual, i) => visual.classList.toggle('is-active', i === activeHero));
      heroControls.forEach((button, i) => {
        button.classList.toggle('is-current', i === activeHero);
        button.setAttribute('aria-current', i === activeHero ? 'true' : 'false');
      });
    };
    const startTimer = () => {
      window.clearInterval(heroTimer);
      if (!heroPaused) heroTimer = window.setInterval(() => showHero(activeHero + 1), 6500);
    };
    heroControls.forEach(button => button.addEventListener('click', () => {
      showHero(Number(button.dataset.slideTarget));
      startTimer();
    }));
    heroPauseButton.addEventListener('click', () => {
      heroPaused = !heroPaused;
      heroPauseButton.textContent = heroPaused ? '▶' : 'Ⅱ';
      heroPauseButton.setAttribute('aria-label', heroPaused ? 'Resume automatic slides' : 'Pause automatic slides');
      startTimer();
    });
    startTimer();
  }

  const reviewCarousel = document.querySelector('[data-review-carousel]');
  if (reviewCarousel) {
    const reviewSlides = [...reviewCarousel.querySelectorAll('[data-review-slide]')];
    if (reviewSlides.length > 1) {
      let activeReview = 0;
      const showReview = index => {
        activeReview = (index + reviewSlides.length) % reviewSlides.length;
        reviewSlides.forEach((slide, i) => slide.classList.toggle('is-active', i === activeReview));
      };
      reviewCarousel.querySelector('[data-review-prev]').addEventListener('click', () => showReview(activeReview - 1));
      reviewCarousel.querySelector('[data-review-next]').addEventListener('click', () => showReview(activeReview + 1));
    }
  }

  document.querySelectorAll('.accordion details').forEach(item => {
    item.addEventListener('toggle', () => {
      if (item.open) {
        document.querySelectorAll('.accordion details').forEach(other => {
          if (other !== item) other.open = false;
        });
      }
    });
  });

  const lightboxTriggers = document.querySelectorAll('[data-lightbox]');
  if (lightboxTriggers.length) {
    const overlay = document.createElement('div');
    overlay.className = 'lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Expanded photo');
    overlay.hidden = true;
    overlay.innerHTML = '<button type="button" class="lightbox-close" aria-label="Close image">×</button><img alt="">';
    document.body.append(overlay);
    const image = overlay.querySelector('img');
    const close = () => { overlay.hidden = true; image.removeAttribute('src'); };
    lightboxTriggers.forEach(trigger => {
      trigger.addEventListener('click', () => {
        image.src = trigger.dataset.lightbox;
        image.alt = trigger.querySelector('img')?.alt || 'Expanded vehicle photo';
        overlay.hidden = false;
        overlay.querySelector('button').focus();
      });
    });
    overlay.querySelector('button').addEventListener('click', close);
    overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !overlay.hidden) close(); });
  }

  document.querySelectorAll('[data-fleet-carousel]').forEach(carousel => {
    const track = carousel.querySelector('[data-fleet-track]');
    const cards = [...(track?.querySelectorAll('.vehicle-card') || [])];
    const previous = carousel.querySelector('[data-fleet-prev]');
    const next = carousel.querySelector('[data-fleet-next]');
    const current = carousel.querySelector('[data-fleet-current]');
    if (!track || !cards.length || !previous || !next || !current) return;

    const activeIndex = () => {
      const trackLeft = track.getBoundingClientRect().left;
      return cards.reduce((closest, card, index) => {
        const cardLeft = card.getBoundingClientRect().left - trackLeft + track.scrollLeft;
        const closestLeft = cards[closest].getBoundingClientRect().left - trackLeft + track.scrollLeft;
        return Math.abs(cardLeft - track.scrollLeft) < Math.abs(closestLeft - track.scrollLeft) ? index : closest;
      }, 0);
    };

    const updateControls = () => {
      const index = activeIndex();
      current.textContent = String(index + 1);
      previous.disabled = index === 0;
      next.disabled = index === cards.length - 1 || track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
    };

    const scrollToCard = direction => {
      const targetIndex = Math.max(0, Math.min(cards.length - 1, activeIndex() + direction));
      const trackLeft = track.getBoundingClientRect().left;
      const targetLeft = cards[targetIndex].getBoundingClientRect().left - trackLeft + track.scrollLeft;
      track.scrollTo({
        left: targetLeft,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
    };

    let updateFrame = 0;
    track.addEventListener('scroll', () => {
      if (updateFrame) return;
      updateFrame = requestAnimationFrame(() => {
        updateFrame = 0;
        updateControls();
      });
    }, { passive: true });
    previous.addEventListener('click', () => scrollToCard(-1));
    next.addEventListener('click', () => scrollToCard(1));
    window.addEventListener('resize', updateControls);
    updateControls();
  });

  const fleetSelects = [...document.querySelectorAll('[data-fleet-select]')];
  const fleetCards = [...document.querySelectorAll('[data-vehicle-category]')];
  if (fleetSelects.length && fleetCards.length) {
    const applyFleetFilters = () => {
      const cat = document.querySelector('[data-fleet-select="category"]')?.value || 'all';
      const cap = document.querySelector('[data-fleet-select="capacity"]')?.value || 'all';
      fleetCards.forEach(card => {
        const matchCat = cat === 'all' || card.dataset.vehicleCategory === cat;
        const matchCap = cap === 'all' || Number(card.dataset.vehiclePassengers) >= Number(cap);
        card.hidden = !(matchCat && matchCap);
      });
    };
    fleetSelects.forEach(sel => sel.addEventListener('change', applyFleetFilters));
  }

  const form = document.querySelector('#booking-form');
  if (!form) return;
  form.querySelectorAll('[data-number-control]').forEach(control => {
    const input = control.querySelector('input[type="number"]');
    const buttons = [...control.querySelectorAll('[data-number-step]')];
    if (!input || buttons.length !== 2) return;

    const updateButtons = () => {
      const value = input.value === '' ? NaN : Number(input.value);
      const min = Number(input.min);
      const max = Number(input.max);
      buttons.forEach(button => {
        const direction = Number(button.dataset.numberStep);
        button.disabled = !Number.isFinite(value)
          ? direction < 0
          : direction < 0 ? value <= min : value >= max;
      });
    };

    control.addEventListener('click', event => {
      const button = event.target.closest('[data-number-step]');
      if (!button || button.disabled) return;
      const min = Number(input.min);
      const max = Number(input.max);
      const step = Number(input.step) || 1;
      const current = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : min - step;
      const direction = Number(button.dataset.numberStep);
      input.value = String(Math.min(max, Math.max(min, current + direction * step)));
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    input.addEventListener('input', updateButtons);
    input.addEventListener('change', updateButtons);
    updateButtons();
  });
  const steps = [...form.querySelectorAll('.form-step')];
  const continueButton = form.querySelector('#booking-continue');
  const continueButtonMarker = document.createComment('continue-button-position');
  continueButton.after(continueButtonMarker);
  const mobileContinueSlot = form.querySelector('#mobile-continue-slot');
  const formActions = form.querySelector('.form-actions');
  const backButton = form.querySelector('#booking-back');
  const payButton = form.querySelector('#booking-pay');
  const bookingError = form.querySelector('#booking-error');
  const paymentError = form.querySelector('#payment-error');
  const tripType = form.querySelector('#trip-type');
  const returnFields = form.querySelector('#return-fields');
  const quoteMessage = form.querySelector('#quote-message');
  const vehicleInput = form.querySelector('#vehicle-type-input');
  const vehicleRows = [...form.querySelectorAll('[data-select-vehicle]')];
  const rideModeTabs = [...form.querySelectorAll('[data-ride-mode]')];
  const rideModeInput = form.querySelector('#ride-mode-input');
  const hourlyDurationField = form.querySelector('#hourly-duration-field');
  const durationHoursInput = form.querySelector('#duration-hours');

  let step = 1;
  let stripe;
  let elements;
  let paymentElement;
  let pendingQuote;

  const setVehicle = type => {
    if (!vehicleInput) return;
    vehicleInput.value = type;
    vehicleRows.forEach(row => {
      const selected = row.dataset.selectVehicle === type;
      row.classList.toggle('is-selected', selected);
      const btn = row.querySelector('[data-pick-vehicle]');
      if (btn) btn.textContent = selected ? 'Selected' : 'Select';
    });
  };

  const requestedVehicle = new URLSearchParams(window.location.search).get('vehicle');
  setVehicle(requestedVehicle || 'Sedan');

  vehicleRows.forEach(row => {
    row.addEventListener('click', () => setVehicle(row.dataset.selectVehicle));
  });

  const setRideMode = mode => {
    const hourly = mode === 'Hourly';
    rideModeInput.value = mode;
    rideModeTabs.forEach(tab => {
      const selected = tab.dataset.rideMode === mode;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-pressed', String(selected));
    });
    hourlyDurationField.hidden = !hourly;
    durationHoursInput.disabled = !hourly;
    durationHoursInput.required = hourly;
  };
  rideModeTabs.forEach(tab => tab.addEventListener('click', () => setRideMode(tab.dataset.rideMode)));
  setRideMode(rideModeInput.value || 'Distance');

  const nextLabels = [
    'Choose a Vehicle ›',
    'Enter Contact Details ›',
    'Booking Summary ›'
  ];

  const positionContinueButton = current => {
    const useMobileSlot = current === 1 && window.matchMedia('(max-width: 760px)').matches;
    if (useMobileSlot) {
      mobileContinueSlot.append(continueButton);
      mobileContinueSlot.hidden = false;
      formActions.hidden = true;
      return;
    }
    continueButtonMarker.before(continueButton);
    mobileContinueSlot.hidden = true;
    formActions.hidden = false;
  };

  const syncSummary = () => {
    const data = Object.fromEntries(new FormData(form).entries());
    const setText = (id, value) => {
      const el = form.querySelector('#' + id);
      if (el) el.textContent = value || '—';
    };
    setText('summary-pickup', data.pickup);
    setText('summary-dropoff', data.dropoff);
    setText('summary-datetime', `${data.pickupDate || '—'} ${data.pickupTime ? 'at ' + data.pickupTime : ''}`.trim());
    const modeSummary = data.rideMode === 'Hourly'
      ? `Hourly · ${data.durationHours} hour(s)`
      : data.rideMode || 'Distance';
    setText('summary-triptype', `${data.tripType} · ${modeSummary}`);
    setText('summary-vehicle', data.vehicleType);
    setText('summary-pax', `${data.passengers || 1} passenger(s), ${data.bags || 0} bag(s)`);
    setText('final-contact', `${data.name || ''} (${data.phone || ''})`.trim());
    setText('final-pickup', data.pickup);
    setText('final-dropoff', data.dropoff);
  };

  const displayStep = current => {
    step = current;
    steps.forEach(item => item.classList.toggle('is-active', Number(item.dataset.step) === current));
    positionContinueButton(current);
    backButton.hidden = current === 1;
    continueButton.hidden = current === 4;
    if (current < 4) continueButton.textContent = nextLabels[current - 1];
    payButton.hidden = current !== 4;
    if (current >= 3) syncSummary();
  };
  displayStep(1);
  window.addEventListener('resize', () => positionContinueButton(step));

  const updateReturnFields = () => {
    const enabled = tripType.value === 'Round Trip';
    returnFields.hidden = !enabled;
    returnFields.querySelectorAll('input').forEach(input => { input.required = enabled; });
  };
  tripType.addEventListener('change', updateReturnFields);

  const stepIsValid = current => {
    const area = form.querySelector(`[data-step="${current}"]`);
    const invalid = [...area.querySelectorAll('input, select, textarea')].find(input => {
      if (input.disabled || (input.closest('[hidden]'))) return false;
      return !input.checkValidity();
    });
    if (invalid) {
      invalid.reportValidity();
      return false;
    }
    return true;
  };

  const createIntent = async () => {
    const data = Object.fromEntries(new FormData(form).entries());
    const response = await fetch('/api/bookings/payment-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': data._csrf },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) {
      const detail = result.errors?.map(error => error.msg).join(' ') || result.error;
      throw new Error(detail || 'Could not create your booking request.');
    }
    const modeSummary = data.rideMode === 'Hourly'
      ? `Hourly · ${data.durationHours} hour(s)`
      : data.rideMode || 'Distance';
    document.querySelector('#trip-summary').textContent = `${modeSummary} · ${data.pickup} → ${data.dropoff} · ${data.pickupDate} at ${data.pickupTime} · ${data.passengers} passenger(s)`;
    form.dataset.reference = result.reference;
    if (result.quoteRequired) {
      pendingQuote = result;
      quoteMessage.hidden = false;
      quoteMessage.innerHTML = `<strong>Request saved: ${escapeText(result.reference)}</strong><p>We will confirm the fare and availability with you before the trip is finalized.</p>`;
      if (result.notificationWarning) quoteMessage.insertAdjacentHTML('beforeend', `<p>${escapeText(result.notificationWarning)}</p>`);
      form.querySelector('#payment-note').hidden = true;
      form.querySelector('#payment-element').hidden = true;
      payButton.textContent = 'View trip request';
      return;
    }
    document.querySelector('#payment-note').textContent = `Trip total: ${new Intl.NumberFormat(undefined, { style: 'currency', currency: result.currency.toUpperCase() }).format(result.amount)}. Card details are entered securely through Stripe.`;
    if (!window.Stripe) throw new Error('The secure payment form could not load. Please try again or call us.');
    stripe = window.Stripe(result.publishableKey);
    elements = stripe.elements({ clientSecret: result.clientSecret, appearance: { theme: 'stripe' } });
    paymentElement = elements.create('payment');
    paymentElement.mount('#payment-element');
  };

  continueButton.addEventListener('click', async () => {
    bookingError.textContent = '';
    if (!stepIsValid(step)) return;
    if (step === 3) {
      continueButton.disabled = true;
      continueButton.textContent = 'Preparing…';
      try {
        displayStep(4);
        await createIntent();
      } catch (error) {
        displayStep(3);
        bookingError.textContent = error.message;
      } finally {
        continueButton.disabled = false;
        continueButton.textContent = nextLabels[step - 1] || 'Continue ›';
      }
      return;
    }
    displayStep(step + 1);
  });

  backButton.addEventListener('click', () => {
    bookingError.textContent = '';
    if (paymentElement) {
      paymentElement.destroy();
      paymentElement = null;
      elements = null;
      stripe = null;
    }
    quoteMessage.hidden = true;
    form.querySelector('#payment-note').hidden = false;
    form.querySelector('#payment-element').hidden = false;
    pendingQuote = null;
    payButton.textContent = 'Confirm Booking ›';
    displayStep(step - 1);
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    paymentError.textContent = '';
    if (pendingQuote) {
      window.location.assign(pendingQuote.redirect);
      return;
    }
    if (!stripe || !elements) {
      paymentError.textContent = 'Secure payment is not available. Please call us to complete your booking.';
      return;
    }
    payButton.disabled = true;
    payButton.textContent = 'Processing…';
    try {
      const result = await stripe.confirmPayment({ elements, redirect: 'if_required' });
      if (result.error) throw new Error(result.error.message);
      const csrf = form.querySelector('[name="_csrf"]').value;
      const response = await fetch('/api/bookings/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({ reference: form.dataset.reference })
      });
      const confirmation = await response.json();
      if (!response.ok) throw new Error(confirmation.error || 'Payment was received but confirmation failed. Call us with your payment receipt.');
      window.location.assign(confirmation.redirect);
    } catch (error) {
      paymentError.textContent = error.message;
      payButton.disabled = false;
      payButton.textContent = 'Confirm payment';
    }
  });

  function escapeText(text) {
    const element = document.createElement('span');
    element.textContent = text;
    return element.innerHTML;
  }
})();

window.initializePlaces = () => {
  if (!window.google?.maps?.places) return;
  document.querySelectorAll('[data-address]').forEach(input => {
    // Restrict suggestions to address-like results while allowing cross-border trips.
    new google.maps.places.Autocomplete(input, { fields: ['formatted_address', 'geometry'], types: ['geocode'] });
  });
};
