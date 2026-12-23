"use strict";

/* Просмотр фотографий: нативное модальное окно удерживает фокус внутри. */
function initGallery() {
  const links = Array.from(document.querySelectorAll("[data-gallery-item]"));
  const dialog = document.querySelector("#gallery-dialog");
  if (!links.length || !dialog || typeof dialog.showModal !== "function") return;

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
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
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
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showImage(activeIndex + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });

  // Закрываем только щелчок по фону, а не по отступам самого окна.
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", () => {
    document.body.classList.remove("has-modal");
    opener?.focus({ preventScroll: true });
  });
}

/* Проверка формы без отправки данных: адрес получателя пока не настроен. */
function initFeedbackForm() {
  const form = document.querySelector("#feedback-form");
  if (!form) return;

  const fields = Array.from(form.querySelectorAll(".form-field__input"));
  const status = form.querySelector(".feedback-form__status");
  const submit = form.querySelector("[type='submit']");
  const touched = new Set();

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
    if (error) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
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
      if (touched.has(field)) validate(field);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let firstInvalid = null;
    fields.forEach((field) => {
      touched.add(field);
      if (!validate(field) && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      status.dataset.state = "error";
      status.textContent = "Проверьте выделенные поля.";
      firstInvalid.focus();
      return;
    }
    status.dataset.state = "checked";
    status.textContent = "Поля заполнены верно. Сообщение не отправлено: отправка пока недоступна.";
  });

  form.noValidate = true;
  submit.disabled = false;
}

initGallery();
initFeedbackForm();
