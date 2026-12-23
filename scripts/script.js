"use strict";

/* Фоновое видео загружается только при показе первого экрана. */
function initHeroVideo() {
  const hero = document.querySelector(".hero");
  const video = document.querySelector("#hero-video");
  const button = document.querySelector(".hero__video-toggle");
  if (!hero || !video || !button) {
    return;
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let allowed = !reducedMotion.matches && !navigator.connection?.saveData;
  let visible = false;
  let userPaused = false;
  let loaded = false;
  let played = false;
  let pending = false;
  let failed = false;
  const initialTarget = document.getElementById(window.location.hash.slice(1));
  let waitingForAnchor = initialTarget && initialTarget !== hero && !hero.contains(initialTarget);

  function canPlay() {
    return visible && !waitingForAnchor && !document.hidden && allowed && !userPaused && !failed;
  }

  function updateButton() {
    const playing = !video.paused;
    button.textContent = playing ? "Пауза" : played ? "Продолжить" : "Включить видео";
    button.setAttribute(
      "aria-label",
      playing ? "Приостановить фоновое видео" : "Включить фоновое видео",
    );
  }

  async function play() {
    if (pending || failed || !video.paused) {
      return;
    }
    if (!loaded) {
      video.src = video.dataset.src;
      video.load();
      loaded = true;
    }
    pending = true;
    let interrupted = false;
    try {
      await video.play();
      played = true;
    } catch (error) {
      if (error.name === "NotAllowedError") {
        allowed = false;
      }
      interrupted = error.name === "AbortError";
    } finally {
      pending = false;
      updateButton();
      if (interrupted && canPlay()) {
        play();
      }
    }
  }

  function updatePlayback() {
    if (!canPlay()) {
      video.pause();
    } else {
      play();
    }
    updateButton();
  }

  function showPoster() {
    failed = true;
    video.pause();
    video.classList.remove("hero__video--ready");
    button.hidden = true;
  }

  button.hidden = false;
  video.muted = true;
  button.addEventListener("click", () => {
    waitingForAnchor = false;
    if (!video.paused || pending) {
      userPaused = true;
    } else {
      userPaused = false;
      allowed = true;
    }
    updatePlayback();
  });
  video.addEventListener("playing", () => {
    if (!canPlay()) {
      video.pause();
    } else {
      video.classList.add("hero__video--ready");
    }
    updateButton();
  });
  video.addEventListener("pause", updateButton);
  video.addEventListener("error", showPoster);
  document.addEventListener("visibilitychange", updatePlayback);
  window.addEventListener("hashchange", () => {
    if (!window.location.hash || window.location.hash === "#top") {
      waitingForAnchor = false;
      updatePlayback();
    }
  });
  reducedMotion.addEventListener("change", () => {
    allowed = !reducedMotion.matches && !navigator.connection?.saveData;
    if (reducedMotion.matches) {
      video.classList.remove("hero__video--ready");
    }
    updatePlayback();
  });

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
      if (!visible) {
        waitingForAnchor = false;
      }
      updatePlayback();
    },
    { threshold: [0, 0.1] },
  );
  observer.observe(hero);
}

/* Раскрывающееся меню сохраняет базовую работу и без JavaScript. */
function initNavigation() {
  const menu = document.querySelector(".site-header__mobile-menu");
  if (!menu) {
    return;
  }
  const toggle = menu.querySelector("summary");
  const desktop = window.matchMedia("(min-width: 1101px)");

  function closeMenu(returnFocus = false) {
    if (!menu.open) {
      return;
    }
    menu.open = false;
    if (returnFocus) {
      toggle.focus({ preventScroll: true });
    }
  }

  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (
      !link ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    closeMenu();
    // Обычный якорь сохраняет URL, историю и прокрутку браузера.
    const target = document.getElementById(link.hash.slice(1));
    if (target) {
      const hadTabIndex = target.hasAttribute("tabindex");
      if (!hadTabIndex) {
        target.setAttribute("tabindex", "-1");
        target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
      }
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open || document.querySelector("dialog[open]")) {
      return;
    }
    event.preventDefault();
    closeMenu(true);
  });

  document.addEventListener("pointerdown", (event) => {
    if (!menu.contains(event.target)) {
      closeMenu();
    }
  });

  menu.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) {
      closeMenu();
    }
  });

  desktop.addEventListener("change", (event) => {
    if (event.matches) {
      closeMenu();
    }
  });
}

/* Просмотр фотографий: нативное модальное окно удерживает фокус внутри. */
function initGallery() {
  const links = Array.from(document.querySelectorAll("[data-gallery-item]"));
  const dialog = document.querySelector("#gallery-dialog");
  if (!links.length || !dialog || typeof dialog.showModal !== "function") {
    return;
  }

  const image = dialog.querySelector("#lightbox-image");
  const title = dialog.querySelector("#lightbox-title");
  const counter = dialog.querySelector("#lightbox-counter");
  const previous = dialog.querySelector("[data-gallery-previous]");
  const next = dialog.querySelector("[data-gallery-next]");
  let activeIndex = 0;
  let opener = null;

  function showImage(index) {
    activeIndex = (index + links.length) % links.length;
    const link = links[activeIndex];
    const thumbnail = link.querySelector("img");
    image.src = link.href;
    image.alt = thumbnail.alt;
    image.width = Number(thumbnail.getAttribute("width"));
    image.height = Number(thumbnail.getAttribute("height"));
    title.textContent = link.querySelector("figcaption").textContent;
    counter.textContent = `${activeIndex + 1} из ${links.length}`;
  }

  links.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      opener = link;
      showImage(index);
      dialog.showModal();
      document.body.classList.add("has-modal");
    });
  });

  previous.disabled = links.length < 2;
  next.disabled = links.length < 2;
  image.loading = "eager";
  previous.addEventListener("click", () => showImage(activeIndex - 1));
  next.addEventListener("click", () => showImage(activeIndex + 1));

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      const buttons = Array.from(dialog.querySelectorAll("button:not(:disabled)"));
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showImage(activeIndex + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });

  // Закрываем только щелчок по фону, а не по отступам самого окна.
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) {
      return;
    }
    const bounds = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", () => {
    document.body.classList.remove("has-modal");
    opener?.focus({ preventScroll: true });
  });
}

/* Проверка полей и отправка сообщения через Formspree. */
function initFeedbackForm() {
  const form = document.querySelector("#feedback-form");
  if (!form) {
    return;
  }

  const fields = Array.from(form.querySelectorAll(".form-field__input"));
  const status = form.querySelector(".feedback-form__status");
  const submit = form.querySelector("[type='submit']");
  const touched = new Set();
  let isSending = false;

  function getError(field) {
    const value = field.value.trim();
    if (!value) {
      return {
        name: "Укажите ваше имя.",
        email: "Укажите электронную почту.",
        message: "Напишите сообщение.",
      }[field.name];
    }
    const minimum = field.minLength;
    const maximum = field.maxLength;
    if (minimum > 0 && value.length < minimum) {
      return field.name === "name"
        ? "Имя должно содержать не менее 2 символов."
        : "Сообщение должно содержать не менее 10 символов.";
    }
    if (maximum > 0 && value.length > maximum) {
      return `Допускается не более ${maximum} символов.`;
    }
    if (field.type === "email" && field.validity.typeMismatch) {
      return "Введите адрес в формате name@example.com.";
    }
    return "";
  }

  function validate(field) {
    const error = getError(field);
    field.closest(".form-field").querySelector(".form-field__error").textContent = error;
    if (error) {
      field.setAttribute("aria-invalid", "true");
    } else {
      field.removeAttribute("aria-invalid");
    }
    return !error;
  }

  fields.forEach((field) => {
    field.addEventListener("blur", () => {
      touched.add(field);
      validate(field);
    });
    field.addEventListener("input", () => {
      status.textContent = "";
      status.removeAttribute("data-state");
      if (touched.has(field)) {
        validate(field);
      }
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSending) {
      return;
    }
    let firstInvalid = null;
    fields.forEach((field) => {
      touched.add(field);
      if (!validate(field) && !firstInvalid) {
        firstInvalid = field;
      }
    });
    if (firstInvalid) {
      status.dataset.state = "error";
      status.textContent = "Проверьте выделенные поля.";
      firstInvalid.focus();
      return;
    }
    const data = new FormData(form);
    fields.forEach((field) => data.set(field.name, field.value.trim()));
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    isSending = true;
    submit.disabled = true;
    submit.textContent = "Отправляем…";
    fields.forEach((field) => {
      field.readOnly = true;
    });
    form.setAttribute("aria-busy", "true");
    status.dataset.state = "sending";
    status.textContent = "Отправляем сообщение. Подождите немного.";

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) {
        status.dataset.state = "error";
        status.textContent =
          response.status === 429
            ? "Слишком много обращений. Подождите немного и попробуйте снова. Текст сохранён."
            : "Сервис не принял сообщение. Проверьте поля и попробуйте позже. Текст сохранён.";
        return;
      }
      form.reset();
      touched.clear();
      status.dataset.state = "success";
      status.textContent = "Сообщение отправлено. Спасибо за обратную связь!";
    } catch (error) {
      status.dataset.state = "error";
      status.textContent =
        error.name === "AbortError"
          ? "Сервис не ответил вовремя. Текст сохранён. Доставка не подтверждена: повторная отправка может создать копию."
          : "Не удалось подтвердить отправку. Проверьте подключение к интернету. Текст сохранён.";
    } finally {
      clearTimeout(timeoutId);
      isSending = false;
      submit.disabled = false;
      submit.textContent = "Отправить сообщение";
      fields.forEach((field) => {
        field.readOnly = false;
      });
      form.removeAttribute("aria-busy");
    }
  });

  form.noValidate = true;
}

initHeroVideo();
initNavigation();
initGallery();
initFeedbackForm();
