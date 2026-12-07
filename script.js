// =========================================
// CONFIGURAÇÃO DO FIREBASE
// =========================================
const firebaseConfig = {
  apiKey: "AIzaSyDCwYfhvZhn74e14h4dRNI8bbcoOtddq48",
  authDomain: "barbearia-nettos.firebaseapp.com",
  projectId: "barbearia-nettos",
  storageBucket: "barbearia-nettos.firebasestorage.app",
  messagingSenderId: "167622283344",
  appId: "1:167622283344:web:004555981719dd26d44155"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();

// =========================================
// SCRIPT DA BARBEARIA NETTOS
// =========================================
document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  // Efeito de rolagem suave
  const internalLinks = document.querySelectorAll('a[href^="#"]');
  internalLinks.forEach(link => {
    link.addEventListener("click", function(e) {
      const targetId = this.getAttribute("href");
      if (targetId === "#") return;
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        targetElement.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  // =========================================
  // SISTEMA DE AGENDAMENTO EM TEMPO REAL
  // =========================================
  const modal = document.getElementById("bookingModal");
  const openButtons = document.querySelectorAll(".open-booking-btn");
  const closeButton = document.getElementById("closeBookingModal");
  const bookingForm = document.getElementById("bookingForm");
  const barberSelect = document.getElementById("barberSelect");
  const bookingDateInput = document.getElementById("bookingDate");
  const timeSlotsGrid = document.getElementById("timeSlotsGrid");
  const selectedTimeInput = document.getElementById("selectedTime");
  const dateNotice = document.getElementById("dateNotice");
  const bookingSuccess = document.getElementById("bookingSuccess");
  const successDetails = document.getElementById("successDetails");
  const whatsappConfirmLink = document.getElementById("whatsappConfirmLink");
  const newBookingBtn = document.getElementById("newBookingBtn");

  const WHATSAPP_BARBEIRO = "5511941860389";

  const BARBER_NAMES = {
    netto: "Netto",
    Ruan: "Ruan",
    barbeiro3: "Barbeiro 3"
  };

  function getDefaultValidDate() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    if (bookingDateInput) {
      bookingDateInput.min = `${yyyy}-${mm}-${dd}`;
    }

    const candidate = new Date(today);
    while (candidate.getDay() === 0 || candidate.getDay() === 1) {
      candidate.setDate(candidate.getDate() + 1);
    }
    const cY = candidate.getFullYear();
    const cM = String(candidate.getMonth() + 1).padStart(2, "0");
    const cD = String(candidate.getDate()).padStart(2, "0");
    return `${cY}-${cM}-${cD}`;
  }

  async function renderTimeSlots(dateStr, barberId) {
    if (!timeSlotsGrid) return;
    timeSlotsGrid.innerHTML = "";
    selectedTimeInput.value = "";
    dateNotice.textContent = "Carregando horários...";

    if (!dateStr || !barberId) return;

    const [year, month, day] = dateStr.split("-").map(Number);
    const selectedDate = new Date(year, month - 1, day);
    const dayOfWeek = selectedDate.getDay();

    if (dayOfWeek === 0 || dayOfWeek === 1) {
      dateNotice.textContent = "A barbearia é fechada aos domingos e segundas-feiras. Escolha de terça a sábado.";
      return;
    }

    const endHour = dayOfWeek === 6 ? 18 : 20;
    const slots = [];
    for (let hour = 9; hour < endHour; hour++) {
      const hStr = String(hour).padStart(2, "0");
      slots.push(`${hStr}:00`);
      slots.push(`${hStr}:30`);
    }

    const bookedTimes = new Set();
    try {
      const snapshot = await db.collection("agendamentos")
        .where("date", "==", dateStr)
        .where("barber", "==", barberId)
        .get();
      snapshot.forEach(doc => bookedTimes.add(doc.data().time));
      dateNotice.textContent = "";
    } catch (error) {
      console.error("Erro ao buscar agenda:", error);
      dateNotice.textContent = "Erro ao verificar disponibilidade. Tente novamente.";
      return;
    }

    const now = new Date();
    const isToday =
      now.getFullYear() === year &&
      now.getMonth() === month - 1 &&
      now.getDate() === day;

    slots.forEach(time => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "time-slot";
      btn.textContent = time;

      const [slotH, slotM] = time.split(":").map(Number);
      const isPast = isToday && (slotH < now.getHours() || (slotH === now.getHours() && slotM <= now.getMinutes()));
      const isBooked = bookedTimes.has(time);

      if (isBooked || isPast) {
        btn.disabled = true;
      } else {
        btn.addEventListener("click", () => {
          document.querySelectorAll(".time-slot").forEach(b => b.classList.remove("selected"));
          btn.classList.add("selected");
          selectedTimeInput.value = time;
          dateNotice.textContent = "";
        });
      }

      timeSlotsGrid.appendChild(btn);
    });
  }

  function openModal(e) {
    if (e) e.preventDefault();
    if (!modal) return;
    if (bookingForm) bookingForm.style.display = "flex";
    if (bookingSuccess) bookingSuccess.style.display = "none";
    if (bookingDateInput && !bookingDateInput.value) {
      bookingDateInput.value = getDefaultValidDate();
    }
    if (bookingDateInput && barberSelect) {
      renderTimeSlots(bookingDateInput.value, barberSelect.value);
    }
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");
  }

  openButtons.forEach(btn => {
    btn.addEventListener("click", openModal);
  });

  if (closeButton) {
    closeButton.addEventListener("click", closeModal);
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }

  if (bookingDateInput) {
    bookingDateInput.addEventListener("change", (e) => {
      renderTimeSlots(e.target.value, barberSelect.value);
    });
  }

  if (barberSelect) {
    barberSelect.addEventListener("change", (e) => {
      renderTimeSlots(bookingDateInput.value, e.target.value);
    });
  }

  if (bookingForm) {
    bookingForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const name = document.getElementById("clientName").value.trim();
      const phone = document.getElementById("clientPhone").value.trim();
      const service = document.getElementById("serviceSelect").value;
      const barber = barberSelect.value;
      const date = bookingDateInput.value;
      const time = selectedTimeInput.value;

      if (!time) {
        dateNotice.textContent = "Por favor, selecione um horário disponível acima.";
        return;
      }

      const submitBtn = bookingForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = "Salvando horário...";

      try {
        const docId = `${barber}_${date}_${time.replace(":", "-")}`;
        const docRef = db.collection("agendamentos").doc(docId);

        await db.runTransaction(async (transaction) => {
          const doc = await transaction.get(docRef);
          if (doc.exists) {
            throw new Error("HORARIO_OCUPADO");
          }
          transaction.set(docRef, {
            name,
            phone,
            service,
            barber,
            date,
            time,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        });

        const [y, m, d] = date.split("-");
        const formattedDate = `${d}/${m}/${y}`;
        const barberName = BARBER_NAMES[barber] || barber;

        const waMessage = encodeURIComponent(
          `Olá! Acabei de agendar pelo site da *Barbearia Netto's*:\n\n` +
          `• *Barbeiro:* ${barberName}\n` +
          `• *Nome:* ${name}\n` +
          `• *Telefone:* ${phone}\n` +
          `• *Serviço:* ${service}\n` +
          `• *Data:* ${formattedDate}\n` +
          `• *Horário:* ${time}`
        );
        const waUrl = `https://wa.me/${WHATSAPP_BARBEIRO}?text=${waMessage}`;

        window.open(waUrl, "_blank");

        if (successDetails) {
          successDetails.innerHTML = `
            <strong>Barbeiro:</strong> ${barberName}<br/>
            <strong>Cliente:</strong> ${name}<br/>
            <strong>Serviço:</strong> ${service}<br/>
            <strong>Data e Hora:</strong> ${formattedDate} às ${time}<br/><br/>
            <em>Seu horário já está garantido na agenda do barbeiro!</em>
          `;
        }
        if (whatsappConfirmLink) {
          whatsappConfirmLink.href = waUrl;
          whatsappConfirmLink.textContent = "Enviar Comprovante no WhatsApp";
        }

        bookingForm.style.display = "none";
        if (bookingSuccess) bookingSuccess.style.display = "block";
        if (window.lucide) lucide.createIcons();
      } catch (err) {
        if (err.message === "HORARIO_OCUPADO") {
          dateNotice.textContent = "Alguém acabou de reservar esse horário! Escolha outro.";
          renderTimeSlots(date, barber);
        } else {
          dateNotice.textContent = "Erro ao agendar. Verifique sua conexão e tente novamente.";
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Confirmar Agendamento";
      }
    });
  }

  if (newBookingBtn) {
    newBookingBtn.addEventListener("click", () => {
      if (bookingForm) {
        bookingForm.reset();
        bookingForm.style.display = "flex";
      }
      if (bookingDateInput && barberSelect) {
        bookingDateInput.value = getDefaultValidDate();
        renderTimeSlots(bookingDateInput.value, barberSelect.value);
      }
      if (bookingSuccess) bookingSuccess.style.display = "none";
    });
  }
});