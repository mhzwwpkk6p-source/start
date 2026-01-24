const monthLabel = document.getElementById("monthLabel");
const calendarGrid = document.getElementById("calendarGrid");
const selectedDate = document.getElementById("selectedDate");
const statusButtons = document.querySelectorAll(".status__button");
const eventList = document.getElementById("eventList");
const eventTypesContainer = document.getElementById("eventTypes");
const eventForm = document.getElementById("eventForm");

const STORAGE_KEY = "production-calendar";

const defaultEventTypes = [
  { id: "corporate", name: "Корпоратив", color: "#7f6bff" },
  { id: "forum", name: "Форум", color: "#ff8f6b" },
  { id: "transfer", name: "Трансфер", color: "#45b26b" },
];

const state = {
  current: new Date(),
  selected: null,
  overrides: {},
  eventTypes: [],
};

const formatDateKey = (date) => date.toISOString().split("T")[0];

const isWeekend = (date) => {
  const day = date.getDay();
  return day === 0 || day === 6;
};

const loadState = () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    state.eventTypes = [...defaultEventTypes];
    return;
  }
  const parsed = JSON.parse(saved);
  state.overrides = parsed.overrides || {};
  state.eventTypes = parsed.eventTypes?.length ? parsed.eventTypes : [...defaultEventTypes];
};

const saveState = () => {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      overrides: state.overrides,
      eventTypes: state.eventTypes,
    })
  );
};

const getDayData = (dateKey) => {
  if (!state.overrides[dateKey]) {
    state.overrides[dateKey] = { status: null, events: [] };
  }
  return state.overrides[dateKey];
};

const setSelected = (date) => {
  state.selected = date;
  renderCalendar();
  renderSidebar();
};

const updateStatusButtons = (status) => {
  statusButtons.forEach((button) => {
    const isActive = button.dataset.status === status;
    button.classList.toggle("is-active", isActive);
  });
};

const getStatusForDate = (date) => {
  const dateKey = formatDateKey(date);
  const override = state.overrides[dateKey];
  if (override && override.status) {
    return override.status;
  }
  return isWeekend(date) ? "holiday" : "working";
};

const renderCalendar = () => {
  calendarGrid.innerHTML = "";

  const year = state.current.getFullYear();
  const month = state.current.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startDay = (firstOfMonth.getDay() + 6) % 7;
  const startDate = new Date(year, month, 1 - startDay);

  const monthName = state.current.toLocaleDateString("ru-RU", {
    month: "long",
    year: "numeric",
  });
  monthLabel.textContent = monthName[0].toUpperCase() + monthName.slice(1);

  for (let i = 0; i < 42; i += 1) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    const dateKey = formatDateKey(date);
    const dayData = state.overrides[dateKey];
    const status = getStatusForDate(date);

    const dayEl = document.createElement("button");
    dayEl.type = "button";
    dayEl.className = `day day--${status}`;
    if (date.getMonth() !== month) {
      dayEl.classList.add("day--outside");
    }
    if (state.selected && formatDateKey(state.selected) === dateKey) {
      dayEl.classList.add("day--selected");
    }

    const number = document.createElement("div");
    number.className = "day__number";
    number.textContent = date.getDate();

    const labels = document.createElement("div");
    labels.className = "day__labels";
    if (dayData?.events?.length) {
      dayData.events.forEach((eventId) => {
        const eventType = state.eventTypes.find((item) => item.id === eventId);
        if (!eventType) return;
        const label = document.createElement("span");
        label.className = "label";
        label.textContent = eventType.name;
        label.style.background = eventType.color;
        labels.appendChild(label);
      });
    }

    dayEl.append(number, labels);
    dayEl.addEventListener("click", () => setSelected(date));
    calendarGrid.appendChild(dayEl);
  }
};

const renderSidebar = () => {
  const hasSelection = Boolean(state.selected);

  if (!hasSelection) {
    selectedDate.textContent = "Выберите дату";
    updateStatusButtons(null);
  } else {
    const status = getStatusForDate(state.selected);
    selectedDate.textContent = state.selected.toLocaleDateString("ru-RU", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    updateStatusButtons(status);
  }

  eventList.innerHTML = "";

  const dateKey = hasSelection ? formatDateKey(state.selected) : null;
  const dayData = hasSelection ? getDayData(dateKey) : { events: [] };

  const dropdown = document.createElement("details");
  dropdown.className = "event-dropdown";
  dropdown.open = false;

  const summary = document.createElement("summary");
  summary.className = "event-dropdown__summary";
  dropdown.appendChild(summary);

  const list = document.createElement("div");
  list.className = "event-dropdown__list";

  const updateSummary = () => {
    const count = dayData.events.length;
    summary.textContent = hasSelection
      ? count
        ? `Выбрано событий: ${count}`
        : "Выбрать события"
      : "Выберите дату для событий";
  };

  state.eventTypes.forEach((eventType) => {
    const item = document.createElement("label");
    item.className = "event-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.disabled = !hasSelection;
    checkbox.checked = dayData.events.includes(eventType.id);
    checkbox.addEventListener("change", () => {
      if (!hasSelection) return;
      if (checkbox.checked) {
        dayData.events.push(eventType.id);
      } else {
        dayData.events = dayData.events.filter((id) => id !== eventType.id);
      }
      saveState();
      renderCalendar();
      updateSummary();
    });

    const color = document.createElement("span");
    color.className = "label";
    color.style.background = eventType.color;
    color.textContent = eventType.name;

    item.append(checkbox, color);
    list.appendChild(item);
  });

  dropdown.appendChild(list);
  eventList.appendChild(dropdown);
  updateSummary();
};

const renderEventTypes = () => {
  eventTypesContainer.innerHTML = "";
  state.eventTypes.forEach((eventType) => {
    const badge = document.createElement("div");
    badge.className = "event-type";
    const dot = document.createElement("span");
    dot.style.background = eventType.color;
    const name = document.createElement("strong");
    name.textContent = eventType.name;
    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.value = eventType.color;
    colorInput.setAttribute("aria-label", `Цвет события ${eventType.name}`);
    colorInput.addEventListener("input", () => {
      eventType.color = colorInput.value;
      dot.style.background = eventType.color;
      saveState();
      renderCalendar();
      renderSidebar();
    });
    badge.append(dot, name, colorInput);
    eventTypesContainer.appendChild(badge);
  });
};

statusButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (!state.selected) return;
    const dateKey = formatDateKey(state.selected);
    const dayData = getDayData(dateKey);
    dayData.status = button.dataset.status;
    saveState();
    renderCalendar();
    renderSidebar();
  });
});

const shiftMonth = (delta) => {
  const next = new Date(state.current);
  next.setMonth(next.getMonth() + delta);
  state.current = next;
  renderCalendar();
};

document.getElementById("prevMonth").addEventListener("click", () => shiftMonth(-1));
document.getElementById("nextMonth").addEventListener("click", () => shiftMonth(1));

document.getElementById("todayBtn").addEventListener("click", () => {
  state.current = new Date();
  setSelected(new Date());
});

eventForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(eventForm);
  const title = formData.get("title").toString().trim();
  if (!title) return;
  const color = formData.get("color").toString();
  const id = title.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now();
  state.eventTypes.push({ id, name: title, color });
  eventForm.reset();
  eventForm.querySelector("input[type='color']").value = color;
  saveState();
  renderEventTypes();
  renderSidebar();
  renderCalendar();
});

loadState();
renderEventTypes();
renderCalendar();
