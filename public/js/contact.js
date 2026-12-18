"use strict";

document.getElementById("contact-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const { name, email, subject, message } = form.elements;
    for (const field of [name, email, subject, message]) {
        field.value = field.value.trim();
    }
    if (!form.reportValidity()) return;

    const body = [message.value, "", name.value, email.value].join("\n").replaceAll("\n", "\r\n");
    location.href = form.dataset.mailto + "?subject=" + encodeURIComponent(subject.value)
      + "&body=" + encodeURIComponent(body);
});
