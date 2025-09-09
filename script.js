// Psico-agenda - JavaScript
class PsychologySystem {
    constructor() {
        this.patients = JSON.parse(localStorage.getItem('psychology_patients')) || [];
        this.sessions = JSON.parse(localStorage.getItem('psychology_sessions')) || [];
        this.notes = JSON.parse(localStorage.getItem('psychology_notes')) || [];
        this.appointments = JSON.parse(localStorage.getItem('psychology_appointments')) || [];
        this.currentEditingId = null;
        this.currentDate = new Date();
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadPatients();
        this.loadSessions();
        this.loadNotes();
        this.loadAppointments();
        this.generateCalendar();
        this.setCurrentDate();
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Modal buttons
        document.getElementById('addPatientBtn').addEventListener('click', () => this.openPatientModal());
        document.getElementById('addAppointmentBtn').addEventListener('click', () => this.openAppointmentModal());
        document.getElementById('addSessionBtn').addEventListener('click', () => this.openSessionModal());
        document.getElementById('addNoteBtn').addEventListener('click', () => this.openNoteModal());

        // Modal close buttons
        document.getElementById('closePatientModal').addEventListener('click', () => this.closeModal('patientModal'));
        document.getElementById('closeAppointmentModal').addEventListener('click', () => this.closeModal('appointmentModal'));
        document.getElementById('closeSessionModal').addEventListener('click', () => this.closeModal('sessionModal'));
        document.getElementById('closeNoteModal').addEventListener('click', () => this.closeModal('noteModal'));

        // Cancel buttons
        document.getElementById('cancelPatient').addEventListener('click', () => this.closeModal('patientModal'));
        document.getElementById('cancelAppointment').addEventListener('click', () => this.closeModal('appointmentModal'));
        document.getElementById('cancelSession').addEventListener('click', () => this.closeModal('sessionModal'));
        document.getElementById('cancelNote').addEventListener('click', () => this.closeModal('noteModal'));

        // Form submissions
        document.getElementById('patientForm').addEventListener('submit', (e) => this.handlePatientSubmit(e));
        document.getElementById('appointmentForm').addEventListener('submit', (e) => this.handleAppointmentSubmit(e));
        document.getElementById('sessionForm').addEventListener('submit', (e) => this.handleSessionSubmit(e));
        document.getElementById('noteForm').addEventListener('submit', (e) => this.handleNoteSubmit(e));

        // Calendar navigation
        document.getElementById('prevMonth').addEventListener('click', () => this.previousMonth());
        document.getElementById('nextMonth').addEventListener('click', () => this.nextMonth());

        // Search functionality
        document.getElementById('patientSearch').addEventListener('input', (e) => this.searchPatients(e.target.value));

        // Export functionality
        document.getElementById('exportExcelBtn').addEventListener('click', () => this.exportToExcel());
        document.getElementById('exportWordBtn').addEventListener('click', () => this.exportToWord());

        // Close modals when clicking outside
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                }
            });
        });
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');
    }

    setCurrentDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('sessionDate').value = today;
        
        const now = new Date();
        const time = now.toTimeString().slice(0, 5);
        document.getElementById('sessionTime').value = time;
    }

    // Patient Management
    openPatientModal(patientId = null) {
        this.currentEditingId = patientId;
        const modal = document.getElementById('patientModal');
        const form = document.getElementById('patientForm');
        
        if (patientId) {
            const patient = this.patients.find(p => p.id === patientId);
            if (patient) {
                document.getElementById('patientModalTitle').textContent = 'Editar Paciente';
                this.fillPatientForm(patient);
            }
        } else {
            document.getElementById('patientModalTitle').textContent = 'Nuevo Paciente';
            form.reset();
        }
        
        modal.classList.add('active');
    }

    fillPatientForm(patient) {
        document.getElementById('patientName').value = patient.name || '';
        document.getElementById('patientAge').value = patient.age || '';
        document.getElementById('patientGender').value = patient.gender || '';
        document.getElementById('patientPhone').value = patient.phone || '';
        document.getElementById('patientEmail').value = patient.email || '';
        document.getElementById('patientReason').value = patient.reason || '';
    }

    handlePatientSubmit(e) {
        e.preventDefault();
        
        const formData = {
            name: document.getElementById('patientName').value,
            age: parseInt(document.getElementById('patientAge').value) || null,
            gender: document.getElementById('patientGender').value,
            phone: document.getElementById('patientPhone').value,
            email: document.getElementById('patientEmail').value,
            reason: document.getElementById('patientReason').value,
            createdAt: new Date().toISOString()
        };

        if (this.currentEditingId) {
            // Update existing patient
            const index = this.patients.findIndex(p => p.id === this.currentEditingId);
            if (index !== -1) {
                this.patients[index] = { ...this.patients[index], ...formData };
                this.showMessage('Paciente actualizado correctamente', 'success');
            }
        } else {
            // Create new patient
            const newPatient = {
                id: Date.now().toString(),
                ...formData
            };
            this.patients.push(newPatient);
            this.showMessage('Paciente creado correctamente', 'success');
        }

        this.saveData();
        this.loadPatients();
        this.closeModal('patientModal');
    }

    loadPatients() {
        const container = document.getElementById('patientsGrid');
        
        if (this.patients.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-user-plus"></i>
                    <h3>No hay pacientes registrados</h3>
                    <p>Comienza agregando tu primer paciente</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.patients.map(patient => `
            <div class="patient-card">
                <div class="patient-header">
                    <h3 class="patient-name">${patient.name}</h3>
                    ${patient.age ? `<span class="patient-age">${patient.age} años</span>` : ''}
                </div>
                <div class="patient-info">
                    ${patient.gender ? `<p><i class="fas fa-venus-mars"></i> ${this.capitalizeFirst(patient.gender)}</p>` : ''}
                    ${patient.phone ? `<p><i class="fas fa-phone"></i> ${patient.phone}</p>` : ''}
                    ${patient.email ? `<p><i class="fas fa-envelope"></i> ${patient.email}</p>` : ''}
                </div>
                ${patient.reason ? `<div class="patient-reason"><strong>Motivo:</strong> ${this.capitalizeFirst(patient.reason.replace('_', ' '))}</div>` : ''}
                <div class="patient-actions">
                    <button class="btn btn-primary" onclick="psychologySystem.openPatientModal('${patient.id}')">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    <button class="btn btn-danger" onclick="psychologySystem.deletePatient('${patient.id}')">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                </div>
            </div>
        `).join('');
    }

    deletePatient(patientId) {
        if (confirm('¿Estás seguro de que quieres eliminar este paciente? Esta acción no se puede deshacer.')) {
            this.patients = this.patients.filter(p => p.id !== patientId);
            this.sessions = this.sessions.filter(s => s.patientId !== patientId);
            this.notes = this.notes.filter(n => n.patientId !== patientId);
            this.saveData();
            this.loadPatients();
            this.loadSessions();
            this.loadNotes();
            this.showMessage('Paciente eliminado correctamente', 'success');
        }
    }

    searchPatients(query) {
        const filteredPatients = this.patients.filter(patient => 
            patient.name.toLowerCase().includes(query.toLowerCase()) ||
            patient.email.toLowerCase().includes(query.toLowerCase()) ||
            patient.phone.includes(query) ||
            (patient.reason && patient.reason.toLowerCase().includes(query.toLowerCase()))
        );

        const container = document.getElementById('patientsGrid');
        
        if (filteredPatients.length === 0 && query) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <h3>No se encontraron pacientes</h3>
                    <p>Intenta con otros términos de búsqueda</p>
                </div>
            `;
            return;
        }

        const patientsToShow = query ? filteredPatients : this.patients;
        container.innerHTML = patientsToShow.map(patient => `
            <div class="patient-card">
                <div class="patient-header">
                    <h3 class="patient-name">${patient.name}</h3>
                    ${patient.age ? `<span class="patient-age">${patient.age} años</span>` : ''}
                </div>
                <div class="patient-info">
                    ${patient.gender ? `<p><i class="fas fa-venus-mars"></i> ${this.capitalizeFirst(patient.gender)}</p>` : ''}
                    ${patient.phone ? `<p><i class="fas fa-phone"></i> ${patient.phone}</p>` : ''}
                    ${patient.email ? `<p><i class="fas fa-envelope"></i> ${patient.email}</p>` : ''}
                </div>
                ${patient.reason ? `<div class="patient-reason"><strong>Motivo:</strong> ${this.capitalizeFirst(patient.reason.replace('_', ' '))}</div>` : ''}
                <div class="patient-actions">
                    <button class="btn btn-primary" onclick="psychologySystem.openPatientModal('${patient.id}')">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    <button class="btn btn-danger" onclick="psychologySystem.deletePatient('${patient.id}')">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                </div>
            </div>
        `).join('');
    }

    // Session Management
    openSessionModal(sessionId = null, patientId = null) {
        this.currentEditingId = sessionId;
        const modal = document.getElementById('sessionModal');
        const form = document.getElementById('sessionForm');
        
        // Populate patient dropdown
        this.populatePatientDropdown('sessionPatient');
        
        if (sessionId) {
            const session = this.sessions.find(s => s.id === sessionId);
            if (session) {
                document.getElementById('sessionModalTitle').textContent = 'Editar Sesión';
                this.fillSessionForm(session);
            }
        } else {
            document.getElementById('sessionModalTitle').textContent = 'Nueva Sesión';
            form.reset();
            this.setCurrentDate();
            
            if (patientId) {
                document.getElementById('sessionPatient').value = patientId;
            }
        }
        
        modal.classList.add('active');
    }

    fillSessionForm(session) {
        document.getElementById('sessionPatient').value = session.patientId || '';
        document.getElementById('sessionDate').value = session.date || '';
        document.getElementById('sessionTime').value = session.time || '';
        document.getElementById('sessionType').value = session.type || 'grupal';
        document.getElementById('sessionDuration').value = session.duration || 60;
        document.getElementById('sessionAttendees').value = session.attendees || '';
        document.getElementById('sessionNotes').value = session.notes || '';
    }

    handleSessionSubmit(e) {
        e.preventDefault();
        
        const formData = {
            patientId: document.getElementById('sessionPatient').value,
            date: document.getElementById('sessionDate').value,
            time: document.getElementById('sessionTime').value,
            type: document.getElementById('sessionType').value,
            duration: parseInt(document.getElementById('sessionDuration').value) || 60,
            attendees: document.getElementById('sessionAttendees').value,
            notes: document.getElementById('sessionNotes').value,
            createdAt: new Date().toISOString()
        };

        if (this.currentEditingId) {
            // Update existing session
            const index = this.sessions.findIndex(s => s.id === this.currentEditingId);
            if (index !== -1) {
                this.sessions[index] = { ...this.sessions[index], ...formData };
                this.showMessage('Sesión actualizada correctamente', 'success');
            }
        } else {
            // Create new session
            const newSession = {
                id: Date.now().toString(),
                ...formData
            };
            this.sessions.push(newSession);
            this.showMessage('Sesión creada correctamente', 'success');
        }

        this.saveData();
        this.loadSessions();
        this.generateCalendar();
        this.closeModal('sessionModal');
    }

    loadSessions() {
        const container = document.getElementById('sessionsList');
        
        if (this.sessions.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-alt"></i>
                    <h3>No hay sesiones programadas</h3>
                    <p>Comienza agregando una nueva sesión</p>
                </div>
            `;
            return;
        }

        // Sort sessions by date (newest first)
        const sortedSessions = [...this.sessions].sort((a, b) => new Date(b.date + ' ' + b.time) - new Date(a.date + ' ' + a.time));

        container.innerHTML = sortedSessions.map(session => {
            const patient = this.patients.find(p => p.id === session.patientId);
            const sessionDate = new Date(session.date + ' ' + session.time);
            const formattedDate = sessionDate.toLocaleDateString('es-ES', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            const formattedTime = sessionDate.toLocaleTimeString('es-ES', {
                hour: '2-digit',
                minute: '2-digit'
            });

            return `
                <div class="session-card">
                    <div class="session-header">
                        <div class="session-patient">${patient ? patient.name : 'Paciente no encontrado'}</div>
                        <div class="session-date">${formattedDate} - ${formattedTime}</div>
                    </div>
                    <div class="session-details">
                        <div class="session-detail">
                            <i class="fas fa-clock"></i>
                            <span>${session.duration} minutos</span>
                        </div>
                        <div class="session-detail">
                            <i class="fas fa-users"></i>
                            <span>${this.capitalizeFirst(session.type)}</span>
                        </div>
                    </div>
                    ${session.notes ? `<div class="session-notes">${session.notes}</div>` : ''}
                    <div class="session-actions">
                        <button class="btn btn-primary" onclick="psychologySystem.openSessionModal('${session.id}')">
                            <i class="fas fa-edit"></i> Editar
                        </button>
                        <button class="btn btn-danger" onclick="psychologySystem.deleteSession('${session.id}')">
                            <i class="fas fa-trash"></i> Eliminar
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    deleteSession(sessionId) {
        if (confirm('¿Estás seguro de que quieres eliminar esta sesión?')) {
            this.sessions = this.sessions.filter(s => s.id !== sessionId);
            this.saveData();
            this.loadSessions();
            this.generateCalendar();
            this.showMessage('Sesión eliminada correctamente', 'success');
        }
    }

    // Notes Management
    openNoteModal(noteId = null) {
        this.currentEditingId = noteId;
        const modal = document.getElementById('noteModal');
        const form = document.getElementById('noteForm');
        
        // Populate patient dropdown
        this.populatePatientDropdown('notePatient');
        
        if (noteId) {
            const note = this.notes.find(n => n.id === noteId);
            if (note) {
                document.getElementById('noteModalTitle').textContent = 'Editar Nota';
                this.fillNoteForm(note);
            }
        } else {
            document.getElementById('noteModalTitle').textContent = 'Nueva Nota';
            form.reset();
        }
        
        modal.classList.add('active');
    }

    fillNoteForm(note) {
        document.getElementById('notePatient').value = note.patientId || '';
        document.getElementById('noteTitle').value = note.title || '';
        document.getElementById('noteContent').value = note.content || '';
        document.getElementById('notePriority').value = note.priority || 'media';
    }

    handleNoteSubmit(e) {
        e.preventDefault();
        
        const formData = {
            patientId: document.getElementById('notePatient').value,
            title: document.getElementById('noteTitle').value,
            content: document.getElementById('noteContent').value,
            priority: document.getElementById('notePriority').value,
            createdAt: new Date().toISOString()
        };

        if (this.currentEditingId) {
            // Update existing note
            const index = this.notes.findIndex(n => n.id === this.currentEditingId);
            if (index !== -1) {
                this.notes[index] = { ...this.notes[index], ...formData };
                this.showMessage('Nota actualizada correctamente', 'success');
            }
        } else {
            // Create new note
            const newNote = {
                id: Date.now().toString(),
                ...formData
            };
            this.notes.push(newNote);
            this.showMessage('Nota creada correctamente', 'success');
        }

        this.saveData();
        this.loadNotes();
        this.closeModal('noteModal');
    }

    loadNotes() {
        const container = document.getElementById('notesList');
        
        if (this.notes.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-sticky-note"></i>
                    <h3>No hay notas registradas</h3>
                    <p>Comienza agregando una nueva nota</p>
                </div>
            `;
            return;
        }

        // Sort notes by priority and date
        const sortedNotes = [...this.notes].sort((a, b) => {
            const priorityOrder = { alta: 3, media: 2, baja: 1 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            }
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        container.innerHTML = sortedNotes.map(note => {
            const patient = this.patients.find(p => p.id === note.patientId);
            const noteDate = new Date(note.createdAt);
            const formattedDate = noteDate.toLocaleDateString('es-ES', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            return `
                <div class="note-card">
                    <div class="note-header">
                        <h3 class="note-title">${note.title}</h3>
                        <span class="note-priority ${note.priority}">${this.capitalizeFirst(note.priority)}</span>
                    </div>
                    <div class="note-patient">
                        <i class="fas fa-user"></i>
                        ${patient ? patient.name : 'Paciente no encontrado'} - ${formattedDate}
                    </div>
                    <div class="note-content">${note.content}</div>
                    <div class="note-actions">
                        <button class="btn btn-primary" onclick="psychologySystem.openNoteModal('${note.id}')">
                            <i class="fas fa-edit"></i> Editar
                        </button>
                        <button class="btn btn-danger" onclick="psychologySystem.deleteNote('${note.id}')">
                            <i class="fas fa-trash"></i> Eliminar
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    deleteNote(noteId) {
        if (confirm('¿Estás seguro de que quieres eliminar esta nota?')) {
            this.notes = this.notes.filter(n => n.id !== noteId);
            this.saveData();
            this.loadNotes();
            this.showMessage('Nota eliminada correctamente', 'success');
        }
    }

    // Utility Methods
    populatePatientDropdown(selectId) {
        const select = document.getElementById(selectId);
        const currentValue = select.value;
        
        select.innerHTML = '<option value="">Seleccionar paciente</option>' +
            this.patients.map(patient => 
                `<option value="${patient.id}">${patient.name}</option>`
            ).join('');
        
        if (currentValue) {
            select.value = currentValue;
        }
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
        this.currentEditingId = null;
    }

    saveData() {
        localStorage.setItem('psychology_patients', JSON.stringify(this.patients));
        localStorage.setItem('psychology_sessions', JSON.stringify(this.sessions));
        localStorage.setItem('psychology_notes', JSON.stringify(this.notes));
        localStorage.setItem('psychology_appointments', JSON.stringify(this.appointments));
    }

    showMessage(message, type = 'success') {
        // Remove existing messages
        document.querySelectorAll('.message').forEach(msg => msg.remove());
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = message;
        
        // Insert at the top of the main content
        const mainContent = document.querySelector('.main-content');
        mainContent.insertBefore(messageDiv, mainContent.firstChild);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }

    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    // Appointment Management
    openAppointmentModal(appointmentId = null, patientId = null) {
        this.currentEditingId = appointmentId;
        const modal = document.getElementById('appointmentModal');
        const form = document.getElementById('appointmentForm');
        
        // Populate patient dropdown
        this.populatePatientDropdown('appointmentPatient');
        
        if (appointmentId) {
            const appointment = this.appointments.find(a => a.id === appointmentId);
            if (appointment) {
                document.getElementById('appointmentModalTitle').textContent = 'Editar Cita';
                this.fillAppointmentForm(appointment);
            }
        } else {
            document.getElementById('appointmentModalTitle').textContent = 'Nueva Cita';
            form.reset();
            this.setCurrentDate();
            
            if (patientId) {
                document.getElementById('appointmentPatient').value = patientId;
            }
        }
        
        modal.classList.add('active');
    }

    fillAppointmentForm(appointment) {
        document.getElementById('appointmentPatient').value = appointment.patientId || '';
        document.getElementById('appointmentDate').value = appointment.date || '';
        document.getElementById('appointmentTime').value = appointment.time || '';
        document.getElementById('appointmentDuration').value = appointment.duration || 60;
        document.getElementById('appointmentType').value = appointment.type || 'consulta_individual';
        document.getElementById('appointmentNotes').value = appointment.notes || '';
    }

    handleAppointmentSubmit(e) {
        e.preventDefault();
        
        const formData = {
            patientId: document.getElementById('appointmentPatient').value,
            date: document.getElementById('appointmentDate').value,
            time: document.getElementById('appointmentTime').value,
            duration: parseInt(document.getElementById('appointmentDuration').value) || 60,
            type: document.getElementById('appointmentType').value,
            notes: document.getElementById('appointmentNotes').value,
            createdAt: new Date().toISOString()
        };

        if (this.currentEditingId) {
            // Update existing appointment
            const index = this.appointments.findIndex(a => a.id === this.currentEditingId);
            if (index !== -1) {
                this.appointments[index] = { ...this.appointments[index], ...formData };
                this.showMessage('Cita actualizada correctamente', 'success');
            }
        } else {
            // Create new appointment
            const newAppointment = {
                id: Date.now().toString(),
                ...formData
            };
            this.appointments.push(newAppointment);
            this.showMessage('Cita agendada correctamente', 'success');
        }

        this.saveData();
        this.loadAppointments();
        this.generateCalendar();
        this.closeModal('appointmentModal');
    }

    loadAppointments() {
        const container = document.getElementById('appointmentsList');
        
        if (this.appointments.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-check"></i>
                    <h3>No hay citas programadas</h3>
                    <p>Comienza agregando una nueva cita</p>
                </div>
            `;
            return;
        }

        // Sort appointments by date and time
        const sortedAppointments = [...this.appointments].sort((a, b) => {
            const dateA = new Date(a.date + ' ' + a.time);
            const dateB = new Date(b.date + ' ' + b.time);
            return dateA - dateB;
        });

        // Show only upcoming appointments (next 7 days)
        const today = new Date();
        const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
        
        const upcomingAppointments = sortedAppointments.filter(appointment => {
            const appointmentDate = new Date(appointment.date);
            return appointmentDate >= today && appointmentDate <= nextWeek;
        });

        if (upcomingAppointments.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-check"></i>
                    <h3>No hay citas próximas</h3>
                    <p>Las próximas citas aparecerán aquí</p>
                </div>
            `;
            return;
        }

        container.innerHTML = upcomingAppointments.map(appointment => {
            const patient = this.patients.find(p => p.id === appointment.patientId);
            const appointmentDate = new Date(appointment.date + ' ' + appointment.time);
            const formattedDate = appointmentDate.toLocaleDateString('es-ES', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
            });
            const formattedTime = appointmentDate.toLocaleTimeString('es-ES', {
                hour: '2-digit',
                minute: '2-digit'
            });

            return `
                <div class="appointment-item ${appointment.type}">
                    <div class="appointment-header">
                        <div class="appointment-time">${formattedTime} - ${formattedDate}</div>
                        <div class="appointment-actions">
                            <button class="btn btn-primary btn-sm" onclick="psychologySystem.openAppointmentModal('${appointment.id}')" title="Editar cita">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="psychologySystem.deleteAppointment('${appointment.id}')" title="Eliminar cita">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    <div class="appointment-patient">${patient ? patient.name : 'Paciente no encontrado'}</div>
                    <div class="appointment-type ${appointment.type}">${this.capitalizeFirst(appointment.type)}</div>
                    ${appointment.notes ? `<div class="appointment-notes">${appointment.notes}</div>` : ''}
                </div>
            `;
        }).join('');
    }

    // Calendar Management
    generateCalendar() {
        const container = document.getElementById('calendarGrid');
        const monthNames = [
            'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
        ];
        
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        // Update month display
        document.getElementById('currentMonth').textContent = `${monthNames[month]} ${year}`;
        
        // Get first day of month and number of days
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();
        
        // Day headers
        const dayHeaders = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        
        let calendarHTML = dayHeaders.map(day => 
            `<div class="calendar-day-header">${day}</div>`
        ).join('');
        
        // Empty cells for days before month starts
        for (let i = 0; i < startingDayOfWeek; i++) {
            calendarHTML += '<div class="calendar-day other-month"></div>';
        }
        
        // Days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const hasAppointment = this.appointments.some(apt => apt.date === dateStr);
            const hasSession = this.sessions.some(session => session.date === dateStr);
            const isToday = this.isToday(year, month, day);
            
            let dayClasses = 'calendar-day';
            if (isToday) dayClasses += ' today';
            if (hasAppointment) dayClasses += ' has-appointment';
            if (hasSession) dayClasses += ' has-session';
            
            calendarHTML += `
                <div class="${dayClasses}" data-date="${dateStr}">
                    ${day}
                </div>
            `;
        }
        
        container.innerHTML = calendarHTML;
        
        // Add click listeners to calendar days
        container.querySelectorAll('.calendar-day').forEach(day => {
            day.addEventListener('click', (e) => {
                const date = e.target.dataset.date;
                if (date) {
                    this.showAppointmentsForDate(date);
                }
            });
        });
    }

    previousMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.generateCalendar();
    }

    nextMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.generateCalendar();
    }

    isToday(year, month, day) {
        const today = new Date();
        return today.getFullYear() === year && 
               today.getMonth() === month && 
               today.getDate() === day;
    }

    deleteAppointment(appointmentId) {
        if (confirm('¿Estás seguro de que quieres eliminar esta cita?')) {
            this.appointments = this.appointments.filter(a => a.id !== appointmentId);
            this.saveData();
            this.loadAppointments();
            this.generateCalendar();
            this.showMessage('Cita eliminada correctamente', 'success');
        }
    }

    // Export Functions
    exportToExcel() {
        try {
            // Crear hoja de pacientes
            const patientsData = this.patients.map(patient => ({
                'Nombre': patient.name,
                'Edad': patient.age || '',
                'Género': patient.gender || '',
                'Teléfono': patient.phone || '',
                'Email': patient.email || '',
                'Motivo de Consulta': patient.reason ? this.capitalizeFirst(patient.reason.replace('_', ' ')) : '',
                'Fecha de Registro': new Date(patient.createdAt).toLocaleDateString('es-ES')
            }));

            // Crear hoja de sesiones con lista de asistencia
            const sessionsData = this.sessions.map(session => {
                const patient = this.patients.find(p => p.id === session.patientId);
                const sessionDate = new Date(session.date + ' ' + session.time);
                const formattedDate = sessionDate.toLocaleDateString('es-ES');
                const formattedTime = sessionDate.toLocaleTimeString('es-ES', {
                    hour: '2-digit',
                    minute: '2-digit'
                });

                return {
                    'Fecha': formattedDate,
                    'Hora': formattedTime,
                    'Paciente Principal': patient ? patient.name : 'No encontrado',
                    'Tipo de Sesión': this.capitalizeFirst(session.type.replace('_', ' ')),
                    'Duración (min)': session.duration || 60,
                    'Lista de Asistentes': session.attendees || 'No especificada',
                    'Notas': session.notes || '',
                    'Asistencia Confirmada': session.attendees ? 'Sí' : 'No'
                };
            });

            const wb = XLSX.utils.book_new();
            
            // Agregar hoja de pacientes
            const patientsWs = XLSX.utils.json_to_sheet(patientsData);
            XLSX.utils.book_append_sheet(wb, patientsWs, 'Pacientes');
            
            // Agregar hoja de sesiones
            const sessionsWs = XLSX.utils.json_to_sheet(sessionsData);
            XLSX.utils.book_append_sheet(wb, sessionsWs, 'Sesiones y Asistencia');
            
            const fileName = `psico_agenda_${new Date().toISOString().split('T')[0]}.xlsx`;
            XLSX.writeFile(wb, fileName);
            
            this.showMessage('Archivo Excel exportado correctamente', 'success');
        } catch (error) {
            console.error('Error al exportar a Excel:', error);
            this.showMessage('Error al exportar a Excel', 'error');
        }
    }

    exportToWord() {
        try {
            const currentDate = new Date().toLocaleDateString('es-ES');
            
            // Crear contenido RTF (Rich Text Format) que es compatible con Word
            let rtfContent = `{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Times New Roman;}}
            {\\colortbl;\\red0\\green0\\blue0;\\red0\\green0\\blue255;\\red0\\green128\\blue0;}
            \\f0\\fs24
            {\\b\\fs32 Psico-agenda}\\par
            {\\b\\fs28 Lista de Pacientes}\\par\\par
            
            {\\b Fecha de exportación:} ${currentDate}\\par
            {\\b Total de pacientes:} ${this.patients.length}\\par\\par
            
            {\\b\\fs20 Datos de los Pacientes:}\\par\\par`;

            this.patients.forEach((patient, index) => {
                rtfContent += `{\\b Paciente ${index + 1}:}\\par
                Nombre: ${patient.name}\\par
                Edad: ${patient.age || 'No especificada'}\\par
                Género: ${patient.gender || 'No especificado'}\\par
                Teléfono: ${patient.phone || 'No especificado'}\\par
                Email: ${patient.email || 'No especificado'}\\par
                Motivo de Consulta: ${patient.reason ? this.capitalizeFirst(patient.reason.replace('_', ' ')) : 'No especificado'}\\par
                Fecha de Registro: ${new Date(patient.createdAt).toLocaleDateString('es-ES')}\\par\\par`;
            });

            rtfContent += `\\par\\par
            {\\b\\fs20 Lista de Sesiones y Asistencia:}\\par\\par`;

            this.sessions.forEach((session, index) => {
                const patient = this.patients.find(p => p.id === session.patientId);
                const sessionDate = new Date(session.date + ' ' + session.time);
                const formattedDate = sessionDate.toLocaleDateString('es-ES');
                const formattedTime = sessionDate.toLocaleTimeString('es-ES', {
                    hour: '2-digit',
                    minute: '2-digit'
                });

                rtfContent += `{\\b Sesión ${index + 1}:}\\par
                Fecha: ${formattedDate}\\par
                Hora: ${formattedTime}\\par
                Paciente Principal: ${patient ? patient.name : 'No encontrado'}\\par
                Tipo: ${this.capitalizeFirst(session.type.replace('_', ' '))}\\par
                Duración: ${session.duration || 60} minutos\\par
                Asistentes: ${session.attendees || 'No especificada'}\\par
                Asistencia Confirmada: ${session.attendees ? 'Sí' : 'No'}\\par
                Notas: ${session.notes || 'Sin notas'}\\par\\par`;
            });

            rtfContent += `\\par\\par
            {\\b Documento generado por Psico-agenda}\\par
            {\\b Fecha:} ${currentDate}\\par
            }`;

            const fileName = `pacientes_${new Date().toISOString().split('T')[0]}.rtf`;
            
            // Crear blob y descargar
            const blob = new Blob([rtfContent], { type: 'application/rtf' });
            saveAs(blob, fileName);
            
            this.showMessage('Archivo Word exportado correctamente', 'success');
        } catch (error) {
            console.error('Error al exportar a Word:', error);
            this.showMessage('Error al exportar a Word', 'error');
        }
    }

    showAppointmentsForDate(date) {
        const appointmentsForDate = this.appointments.filter(apt => apt.date === date);
        const sessionsForDate = this.sessions.filter(session => session.date === date);
        const allEvents = [...appointmentsForDate, ...sessionsForDate];
        
        if (allEvents.length === 0) {
            // Si no hay eventos, abrir modal para crear una nueva cita
            this.openAppointmentModal(null, null, date);
            return;
        }

        // Mostrar modal con las citas y sesiones del día
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Eventos del ${new Date(date + 'T00:00:00').toLocaleDateString('es-ES', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                    })}</h3>
                    <button class="close-btn" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="appointments-for-date">
                    ${allEvents.map(event => {
                        const patient = this.patients.find(p => p.id === event.patientId);
                        const eventTime = new Date(event.date + ' ' + event.time);
                        const formattedTime = eventTime.toLocaleTimeString('es-ES', {
                            hour: '2-digit',
                            minute: '2-digit'
                        });

                        const isAppointment = this.appointments.some(apt => apt.id === event.id);
                        const isSession = this.sessions.some(session => session.id === event.id);

                        return `
                            <div class="appointment-item ${event.type}">
                                <div class="appointment-header">
                                    <div class="appointment-time">${formattedTime}</div>
                                    <div class="appointment-actions">
                                        ${isAppointment ? 
                                            `<button class="btn btn-primary btn-sm" onclick="psychologySystem.openAppointmentModal('${event.id}'); this.closest('.modal').remove();" title="Editar cita">
                                                <i class="fas fa-edit"></i>
                                            </button>
                                            <button class="btn btn-danger btn-sm" onclick="psychologySystem.deleteAppointment('${event.id}'); this.closest('.modal').remove();" title="Eliminar cita">
                                                <i class="fas fa-trash"></i>
                                            </button>` :
                                            `<button class="btn btn-primary btn-sm" onclick="psychologySystem.openSessionModal('${event.id}'); this.closest('.modal').remove();" title="Editar sesión">
                                                <i class="fas fa-edit"></i>
                                            </button>
                                            <button class="btn btn-danger btn-sm" onclick="psychologySystem.deleteSession('${event.id}'); this.closest('.modal').remove();" title="Eliminar sesión">
                                                <i class="fas fa-trash"></i>
                                            </button>`
                                        }
                                    </div>
                                </div>
                                <div class="appointment-patient">${patient ? patient.name : 'Paciente no encontrado'}</div>
                                <div class="appointment-type ${event.type}">
                                    ${isAppointment ? '📅 Cita' : '👥 Sesión'}: ${this.capitalizeFirst(event.type.replace('_', ' '))}
                                </div>
                                ${isSession && event.attendees ? `<div class="appointment-attendees"><strong>Asistentes:</strong> ${event.attendees}</div>` : ''}
                                ${event.notes ? `<div class="appointment-notes">${event.notes}</div>` : ''}
                            </div>
                        `;
                    }).join('')}
                    <div class="modal-actions">
                        <button class="btn btn-primary" onclick="psychologySystem.openAppointmentModal(null, null, '${date}'); this.closest('.modal').remove();">
                            <i class="fas fa-plus"></i>
                            Nueva Cita
                        </button>
                        <button class="btn btn-success" onclick="psychologySystem.openSessionModal(null, null, '${date}'); this.closest('.modal').remove();">
                            <i class="fas fa-plus"></i>
                            Nueva Sesión
                        </button>
                        <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                            Cerrar
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Cerrar modal al hacer clic fuera
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
}

// Initialize the application
const psychologySystem = new PsychologySystem();
