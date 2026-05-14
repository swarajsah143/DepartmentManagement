let currentUser = null;

// Initialize Student Dashboard
document.addEventListener('DOMContentLoaded', async function() {
    // Check if user is authenticated and has student role
    if (!api.token) {
        window.location.href = '/';
        return;
    }

    try {
        const response = await api.getMe();
        currentUser = response.data;

        if (currentUser.role !== 'student') {
            UI.toast('Access denied. Student privileges required.', 'error');
            api.clearToken();
            window.location.href = '/';
            return;
        }
    } catch (error) {
        console.error('Authentication error:', error);
        api.clearToken();
        window.location.href = '/';
        return;
    }

    try {
        initializeStudentDashboard();
    } catch (error) {
        console.error('Dashboard init error (staying on page):', error);
        UI.toast('Dashboard failed to initialize — see console.', 'error');
    }
});

function initializeStudentDashboard() {
    // Display student info
    const studentName = currentUser.name;
    const semester = currentUser.semester ? `Semester ${currentUser.semester}` : '';
    const usn = currentUser.usn || currentUser.tempUSN || '';
    
    document.getElementById('studentInfo').textContent = 
        `${studentName} ${semester ? '| ' + semester : ''} ${usn ? '| ' + usn : ''}`;
    
    // Load dashboard data
    loadDashboardStats();
    loadRecentNotifications();
    loadUpcomingEvents();
    loadProfileInfo();
    
    // Setup event listeners
    setupEventListeners();
}

function setupEventListeners() {
    // Navigation links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', handleNavigation);
    });
    
    // Tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', handleTabSwitch);
    });
    
    // Action buttons
    document.getElementById('editProfileBtn').addEventListener('click', showEditProfileModal);
    document.getElementById('addProjectBtn').addEventListener('click', showAddProjectModal);
    document.getElementById('uploadCertificateBtn').addEventListener('click', showUploadCertificateModal);
    document.getElementById('addInternshipBtn').addEventListener('click', showAddInternshipModal);
    document.getElementById('addEventBtn').addEventListener('click', showAddEventModal);
    
    // Modal close buttons
    document.getElementById('closeProfileModal').addEventListener('click', closeEditProfileModal);
    document.getElementById('cancelProfileBtn').addEventListener('click', closeEditProfileModal);
    document.getElementById('closeCertificateModal').addEventListener('click', closeCertificateModal);
    document.getElementById('cancelCertificateBtn').addEventListener('click', closeCertificateModal);
    document.getElementById('closeInternshipModal').addEventListener('click', closeInternshipModal);
    document.getElementById('cancelInternshipBtn').addEventListener('click', closeInternshipModal);
    document.getElementById('closeProjectModal').addEventListener('click', closeProjectModal);
    document.getElementById('cancelProjectBtn').addEventListener('click', closeProjectModal);
    document.getElementById('closeEventModal').addEventListener('click', closeEventModal);
    document.getElementById('cancelEventBtn').addEventListener('click', closeEventModal);
    
    // Form submissions
    document.getElementById('editProfileForm').addEventListener('submit', handleProfileUpdate);
    document.getElementById('uploadCertificateForm').addEventListener('submit', handleCertificateUpload);
    document.getElementById('addInternshipForm').addEventListener('submit', handleInternshipAdd);
    document.getElementById('addProjectForm').addEventListener('submit', handleProjectAdd);
    document.getElementById('addEventForm').addEventListener('submit', handleEventAdd);
    
    // File input handlers
    document.getElementById('profileImage').addEventListener('change', handleImagePreview);
    document.getElementById('currentlyWorking').addEventListener('change', handleCurrentlyWorkingChange);
    
    // Modal-specific handlers
    setupModalHandlers();
    
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
}

function handleNavigation(e) {
    e.preventDefault();
    const target = e.target.getAttribute('href').substring(1);
    
    // Update active nav
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    e.target.classList.add('active');
    
    // Show corresponding section
    document.querySelectorAll('.section').forEach(section => section.classList.remove('active'));
    document.getElementById(target + 'Section').classList.add('active');
    
    // Load section data
    switch(target) {
        case 'dashboard':
            loadDashboardStats();
            loadRecentNotifications();
            loadUpcomingEvents();
            break;
        case 'profile':
            loadProfileInfo();
            break;
        case 'clubs':
            loadMyClubs();
            break;
        case 'events':
            loadUpcomingEventsList();
            break;
        case 'projects':
            loadMyProjects();
            break;
        case 'certificates':
            loadMyCertificates();
            break;
        case 'internships':
            loadMyInternships();
            break;
    }
}

function handleTabSwitch(e) {
    const tabName = e.target.getAttribute('data-tab');
    const tabContainer = e.target.closest('.section');
    
    // Update active tab
    tabContainer.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    
    // Show corresponding content
    tabContainer.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    // Handle different tab types
    if (tabContainer.id === 'clubsSection') {
        document.getElementById(`${tabName}ClubsTab`).classList.add('active');
        switch(tabName) {
            case 'my': loadMyClubs(); break;
            case 'available': loadAvailableClubs(); break;
            case 'pending': loadPendingClubs(); break;
        }
    } else if (tabContainer.id === 'eventsSection') {
        document.getElementById(`${tabName}EventsTab`).classList.add('active');
        switch(tabName) {
            case 'upcoming': loadUpcomingEventsList(); break;
            case 'my': loadMyEventParticipations(); break;
        }
    }
}

function setupModalHandlers() {
    // Show/hide team details based on participation type
    const participationTypeSelect = document.getElementById('participationType');
    if (participationTypeSelect) {
        participationTypeSelect.addEventListener('change', function() {
            const teamSection = document.getElementById('teamDetailsSection');
            if (this.value === 'team') {
                teamSection.style.display = 'block';
                document.getElementById('teamName').required = true;
                document.getElementById('teamSize').required = true;
            } else {
                teamSection.style.display = 'none';
                document.getElementById('teamName').required = false;
                document.getElementById('teamSize').required = false;
            }
        });
    }

    // Handle project type changes for mentor requirement
    const projectTypeSelect = document.getElementById('projectType');
    if (projectTypeSelect) {
        projectTypeSelect.addEventListener('change', handleProjectTypeChange);
    }

    // Handle teacher involvement checkbox for personal projects
    const hasTeacherMentorCheckbox = document.getElementById('hasTeacherMentor');
    if (hasTeacherMentorCheckbox) {
        hasTeacherMentorCheckbox.addEventListener('change', function() {
            const mentorSection = document.getElementById('mentorSection');
            if (this.checked) {
                mentorSection.style.display = 'block';
                loadTeachersForMentor(); // Load teachers when needed
            } else {
                mentorSection.style.display = 'none';
                document.getElementById('teacherMentor').required = false;
            }
        });
    }
    
    // Handle team choice radio buttons for mini/major projects
    const teamChoiceRadios = document.querySelectorAll('input[name="teamChoice"]');
    teamChoiceRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            const teamMembersList = document.getElementById('teamMembersList');
            if (this.value === 'team') {
                teamMembersList.style.display = 'block';
            } else {
                teamMembersList.style.display = 'none';
                // Clear selected team members when switching to solo
                selectedTeamMembers = [];
                updateSelectedTeamMembersDisplay();
                updateTeamSize();
            }
        });
    });
    
    // Handle add team member button
    const addTeamMemberBtn = document.getElementById('addTeamMemberBtn');
    if (addTeamMemberBtn) {
        addTeamMemberBtn.addEventListener('click', addTeamMember);
    }
    
    // Handle budget request checkbox
    const requestBudgetCheckbox = document.getElementById('requestBudget');
    if (requestBudgetCheckbox) {
        requestBudgetCheckbox.addEventListener('change', function() {
            const budgetSection = document.getElementById('budgetRequestSection');
            if (this.checked) {
                budgetSection.style.display = 'block';
                // Make budget fields required when requesting budget
                document.getElementById('budgetAmount').required = true;
                document.getElementById('budgetCategory').required = true;
                document.getElementById('budgetJustification').required = true;
                document.getElementById('budgetDocument').required = true;
            } else {
                budgetSection.style.display = 'none';
                // Remove required when not requesting budget
                document.getElementById('budgetAmount').required = false;
                document.getElementById('budgetCategory').required = false;
                document.getElementById('budgetJustification').required = false;
                document.getElementById('budgetDocument').required = false;
            }
        });
    }
}

function handleProjectTypeChange() {
    const projectType = document.getElementById('projectType').value;
    const mentorSection = document.getElementById('mentorSection');
    const teacherInvolvementSection = document.getElementById('teacherInvolvementSection');
    const teamMembersSection = document.getElementById('teamMembersSection');
    const teacherMentor = document.getElementById('teacherMentor');
    const hasTeacherMentorCheckbox = document.getElementById('hasTeacherMentor');
    
    if (projectType === 'mini' || projectType === 'major') {
        // Mini/Major projects can have mentor and team members
        teacherInvolvementSection.style.display = 'none';
        mentorSection.style.display = 'block';
        teamMembersSection.style.display = 'block';
        teacherMentor.required = false; // Mentor is optional
        hasTeacherMentorCheckbox.checked = false; // Reset checkbox
        loadTeachersForMentor();
        loadStudentsForTeam();
    } else if (projectType === 'personal') {
        // Personal projects - can have optional mentor and team members
        teacherInvolvementSection.style.display = 'block';
        mentorSection.style.display = 'none';
        teamMembersSection.style.display = 'block'; // Allow teams for personal projects too
        teacherMentor.required = false;
        hasTeacherMentorCheckbox.checked = false; // Reset checkbox
        loadStudentsForTeam(); // Load students for team selection
    } else {
        // No project type selected
        teacherInvolvementSection.style.display = 'none';
        mentorSection.style.display = 'none';
        mentorRequired.style.display = 'none';
        teacherMentor.required = false;
    }
}

async function loadTeachersForMentor() {
    const teacherSelect = document.getElementById('teacherMentor');
    if (!teacherSelect) return;
    
    try {
        // Show loading state
        teacherSelect.innerHTML = '<option value="">Loading teachers...</option>';
        
        // Remove any existing notes
        let existingNote = teacherSelect.parentElement.querySelector('.teacher-note');
        if (existingNote) existingNote.remove();
        
        // Load real teachers from college (any department can be mentor)
        const response = await api.getAllTeachers();
        const teachers = response.data || [];
        
        if (teachers.length === 0) {
            teacherSelect.innerHTML = '<option value="">No teachers found in college</option>';
            
            const noteElement = document.createElement('small');
            noteElement.className = 'text-warning teacher-note';
            noteElement.textContent = 'No teachers found in college. Please contact admin.';
            teacherSelect.parentElement.appendChild(noteElement);
            return;
        }
        
        // Build options with real teacher data
        let optionsHTML = '<option value="">Select a Teacher Mentor</option>';
        teachers.forEach(teacher => {
            const designation = teacher.designation?.title || 'Teacher';
            const department = teacher.department ? ` (${teacher.department.code})` : '';
            optionsHTML += `<option value="${teacher._id}">${teacher.name} - ${designation}${department}</option>`;
        });
        
        teacherSelect.innerHTML = optionsHTML;
        
        // Add success note
        const noteElement = document.createElement('small');
        noteElement.className = 'text-success teacher-note';
        noteElement.textContent = `Found ${teachers.length} teacher(s) in your department.`;
        teacherSelect.parentElement.appendChild(noteElement);
        
        console.log('✅ Loaded teachers successfully:', teachers);
        
    } catch (error) {
        console.error('❌ Error loading teachers:', error);
        
        // Fallback to placeholder data
        teacherSelect.innerHTML = '<option value="">Select a Teacher Mentor</option>';
        
        // Show fallback teachers if API fails
        const placeholderTeachers = [
            { _id: 'temp-teacher-1', name: 'Dr. Rajesh Kumar', designation: 'Professor' },
            { _id: 'temp-teacher-2', name: 'Prof. Priya Sharma', designation: 'Associate Professor' },
            { _id: 'temp-teacher-3', name: 'Dr. Amit Singh', designation: 'Assistant Professor' },
            { _id: 'temp-teacher-4', name: 'Ms. Kavitha Rao', designation: 'Lecturer' }
        ];
        
        let optionsHTML = '<option value="">Select a Teacher Mentor</option>';
        placeholderTeachers.forEach(teacher => {
            optionsHTML += `<option value="${teacher._id}">${teacher.name} - ${teacher.designation}</option>`;
        });
        
        teacherSelect.innerHTML = optionsHTML;
        
        // Add error note
        let existingNote = teacherSelect.parentElement.querySelector('.teacher-note');
        if (existingNote) existingNote.remove();
        
        const noteElement = document.createElement('small');
        noteElement.className = 'text-warning teacher-note';
        noteElement.textContent = `API Error: Showing placeholder teachers. (${error.message})`;
        teacherSelect.parentElement.appendChild(noteElement);
    }
}

// Team member management functions
async function loadStudentsForTeam() {
    try {
        const response = await api.getAllStudents();
        const studentSelect = document.getElementById('teamMemberSelect');
        
        studentSelect.innerHTML = '<option value="">Select a team member...</option>';
        
        response.data.forEach(student => {
            const option = document.createElement('option');
            option.value = student._id;
            const department = student.department ? ` (${student.department.code})` : '';
            const semester = student.semester ? ` - Sem ${student.semester}` : '';
            option.textContent = `${student.name}${department}${semester}`;
            option.dataset.name = student.name;
            option.dataset.usn = student.usn || student.rollNumber || '';
            studentSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading students:', error);
        document.getElementById('teamMemberSelect').innerHTML = '<option value="">Error loading students</option>';
    }
}

let selectedTeamMembers = [];

function addTeamMember() {
    const select = document.getElementById('teamMemberSelect');
    const selectedOption = select.options[select.selectedIndex];
    
    if (!selectedOption.value) return;
    
    const memberId = selectedOption.value;
    const memberName = selectedOption.dataset.name;
    const memberUSN = selectedOption.dataset.usn;
    
    // Check if already added
    if (selectedTeamMembers.find(member => member.id === memberId)) {
        showNotification('This student is already added to the team', 'warning');
        return;
    }
    
    // Add to selected members
    selectedTeamMembers.push({
        id: memberId,
        name: memberName,
        usn: memberUSN
    });
    
    // Update UI
    updateSelectedTeamMembersDisplay();
    updateTeamSize();
    
    // Reset select
    select.selectedIndex = 0;
}

function removeTeamMember(memberId) {
    selectedTeamMembers = selectedTeamMembers.filter(member => member.id !== memberId);
    updateSelectedTeamMembersDisplay();
    updateTeamSize();
}

function updateSelectedTeamMembersDisplay() {
    const container = document.getElementById('selectedTeamMembers');
    
    if (selectedTeamMembers.length === 0) {
        container.innerHTML = '<p style="color: #666;">No team members added yet</p>';
        return;
    }
    
    container.innerHTML = selectedTeamMembers.map(member => `
        <div class="team-member-tag">
            <span>${member.name} ${member.usn ? `(${member.usn})` : ''}</span>
            <button type="button" data-member-id="${member.id}" class="remove-member-btn">&times;</button>
        </div>
    `).join('');
    
    // Add event listeners for remove buttons
    container.querySelectorAll('.remove-member-btn').forEach(button => {
        button.addEventListener('click', function() {
            const memberId = this.dataset.memberId;
            removeTeamMember(memberId);
        });
    });
}

function updateTeamSize() {
    // Team size = 1 (current student) + selected team members
    const teamSize = 1 + selectedTeamMembers.length;
    document.getElementById('projectTeamSize').value = teamSize;
}

// Dashboard Statistics — fetches real counts from all APIs
async function loadDashboardStats() {
    try {
        const [clubsRes, projectsRes, certsRes, internshipsRes, eventsRes] = await Promise.all([
            api.getClubs().catch(() => ({ data: [] })),
            api.getProjects().catch(() => ({ data: [] })),
            api.getCertificates().catch(() => ({ data: [] })),
            api.getInternships().catch(() => ({ data: [] })),
            api.getEventParticipations().catch(() => ({ data: [] }))
        ]);

        const clubs = (clubsRes.data || []).filter(c =>
            c.status === 'approved' &&
            c.members?.some(m => m.student === currentUser._id || m.student?._id === currentUser._id)
        );
        const projects = projectsRes.data || [];
        const certs = certsRes.data || [];
        const internships = internshipsRes.data || [];
        const events = eventsRes.data || [];

        document.getElementById('myClubs').textContent = clubs.length;
        document.getElementById('myEvents').textContent = events.length;
        document.getElementById('myProjects').textContent = projects.length;
        document.getElementById('myCertificates').textContent = certs.length;
        const internshipsEl = document.getElementById('myInternships');
        if (internshipsEl) internshipsEl.textContent = internships.length;

        // Cache for notifications
        window.__studentStatsCache = { clubs, projects, certs, internships, events };
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

async function loadRecentNotifications() {
    const list = document.getElementById('recentNotifications');

    // Wait briefly for stats cache
    await new Promise(r => setTimeout(r, 200));
    const cache = window.__studentStatsCache || {};
    const items = [];

    // Recently approved / rejected projects
    (cache.projects || []).forEach(p => {
        if (p.approvalStatus === 'approved') items.push({ icon: 'check-circle', color: '#15803d', title: `Project "${p.title}" approved`, time: p.updatedAt });
        if (p.approvalStatus === 'rejected') items.push({ icon: 'times-circle', color: '#b91c1c', title: `Project "${p.title}" rejected`, time: p.updatedAt });
        if (p.approvalStatus === 'pending-approval') items.push({ icon: 'hourglass-half', color: '#a16207', title: `Project "${p.title}" pending approval`, time: p.createdAt });
    });

    // Certificates
    (cache.certs || []).forEach(c => {
        if (c.status === 'approved') items.push({ icon: 'certificate', color: '#047857', title: `Certificate "${c.title}" approved`, time: c.updatedAt });
        if (c.status === 'pending') items.push({ icon: 'clock', color: '#a16207', title: `Certificate "${c.title}" pending`, time: c.createdAt });
        if (c.status === 'rejected') items.push({ icon: 'times-circle', color: '#b91c1c', title: `Certificate "${c.title}" rejected`, time: c.updatedAt });
    });

    // Internships
    (cache.internships || []).forEach(i => {
        const label = i.position || i.companyName || 'Internship';
        if (i.status === 'approved') items.push({ icon: 'briefcase', color: '#047857', title: `${label} approved`, time: i.updatedAt });
        if (i.status === 'pending') items.push({ icon: 'clock', color: '#a16207', title: `${label} pending approval`, time: i.createdAt });
        if (i.status === 'rejected') items.push({ icon: 'times-circle', color: '#b91c1c', title: `${label} rejected`, time: i.updatedAt });
    });

    // Event participations
    (cache.events || []).forEach(e => {
        if (e.status === 'approved') items.push({ icon: 'calendar-check', color: '#047857', title: `"${e.eventName}" participation approved`, time: e.updatedAt });
        if (e.status === 'pending') items.push({ icon: 'clock', color: '#a16207', title: `"${e.eventName}" pending approval`, time: e.createdAt });
    });

    // Sort by time descending, take top 8
    items.sort((a, b) => new Date(b.time) - new Date(a.time));
    const recent = items.slice(0, 8);

    if (recent.length === 0) {
        list.innerHTML = '<div class="notification-item"><h5>Welcome!</h5><p>Start adding projects, certificates, and internships to see activity here.</p></div>';
        return;
    }

    list.innerHTML = recent.map(n => `
        <div class="notification-item">
            <h5><i class="fas fa-${n.icon}" style="color:${n.color};margin-right:0.4rem"></i>${n.title}</h5>
            <p>${new Date(n.time).toLocaleDateString()}</p>
        </div>
    `).join('');
}

async function loadUpcomingEvents() {
    const eventsList = document.getElementById('upcomingEvents');
    if (!eventsList) return;
    try {
        const response = await api.getEvents({ status: 'approved' });
        const events = (response.data || [])
            .filter(e => new Date(e.eventDate) >= new Date())
            .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate))
            .slice(0, 4);
        if (!events.length) {
            eventsList.innerHTML = '<p class="t-text-muted">No upcoming events.</p>';
            return;
        }
        eventsList.innerHTML = events.map(e => `
            <div class="event-item">
                <h5>${UI.escapeHtml(e.title)}</h5>
                <p>${UI.fmtDate(e.eventDate)} · ${UI.escapeHtml(e.venue || '')}</p>
            </div>
        `).join('');
    } catch (err) {
        eventsList.innerHTML = '<p class="form-error">Could not load events.</p>';
    }
}

async function loadProfileInfo() {
    const profileInfo = document.getElementById('profileInfo');
    const profileAvatar = document.getElementById('profileAvatar');

    // Show profile image if uploaded, otherwise show default icon
    if (currentUser.profileImage) {
        profileAvatar.innerHTML = `<img src="/uploads/profiles/${currentUser.profileImage}" alt="${currentUser.name}" class="profile-avatar-img">`;
    } else {
        profileAvatar.innerHTML = '<i class="fas fa-user-graduate"></i>';
    }

    profileInfo.innerHTML = `
        <h3>${currentUser.name}</h3>
        <div class="profile-details">
            <p><i class="fas fa-envelope"></i> <strong>Email:</strong> ${currentUser.email}</p>
            <p><i class="fas fa-id-card"></i> <strong>USN:</strong> ${currentUser.usn || currentUser.tempUSN || 'Not provided'}</p>
            <p><i class="fas fa-building"></i> <strong>Department:</strong> ${currentUser.department?.name || 'Not assigned'}</p>
            <p><i class="fas fa-calendar"></i> <strong>Semester:</strong> ${currentUser.semester || 'Not specified'}</p>
            ${currentUser.rollNumber ? `<p><i class="fas fa-hashtag"></i> <strong>Roll Number:</strong> ${currentUser.rollNumber}</p>` : ''}
            ${currentUser.contactNumber ? `<p><i class="fas fa-phone"></i> <strong>Contact:</strong> ${currentUser.contactNumber}</p>` : ''}
            ${currentUser.proctor ? `<p><i class="fas fa-user-tie"></i> <strong>Proctor:</strong> ${currentUser.proctor.name}</p>` : '<p><i class="fas fa-user-tie"></i> <strong>Proctor:</strong> <span class="text-muted">Not assigned</span></p>'}
            ${currentUser.classTeacher ? `<p><i class="fas fa-chalkboard-teacher"></i> <strong>Class Teacher:</strong> ${currentUser.classTeacher.name}</p>` : '<p><i class="fas fa-chalkboard-teacher"></i> <strong>Class Teacher:</strong> <span class="text-muted">Not assigned</span></p>'}
            <p><i class="fas fa-calendar-plus"></i> <strong>Joined:</strong> ${new Date(currentUser.createdAt).toLocaleDateString()}</p>
        </div>
    `;
}

async function loadMyClubs() {
    try {
        const response = await api.getClubs();
        const clubs = response.data || [];
        const myClubs = clubs.filter(club =>
            club.status === 'approved' &&
            club.members.some(m => m.student === currentUser._id || m.student?._id === currentUser._id)
        );

        if (myClubs.length === 0) {
            document.getElementById('myClubsList').innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="fas fa-users"></i></div><div>No clubs joined yet. Join some clubs to see them here!</div></div>';
            return;
        }

        document.getElementById('myClubsList').innerHTML = myClubs.map(club => {
            const myMembership = club.members.find(m => m.student === currentUser._id || m.student?._id === currentUser._id);
            return `
            <div class="card">
                <div class="card-header">
                    <h5 class="card-title">${UI.escapeHtml(club.name)}</h5>
                    <span class="badge badge-primary">${UI.escapeHtml(myMembership?.role || 'Member')}</span>
                </div>
                <p>${UI.escapeHtml(club.purpose || '')}</p>
                <p class="t-text-muted" style="font-size:.85rem"><i class="fas fa-users"></i> ${club.members.length} member${club.members.length !== 1 ? 's' : ''}</p>
            </div>`;
        }).join('');
    } catch (error) {
        console.error('Error loading my clubs:', error);
        document.getElementById('myClubsList').innerHTML = '<p>Error loading clubs.</p>';
    }
}

async function loadAvailableClubs() {
    try {
        const response = await api.getClubs();
        const clubs = response.data || [];
        const availableClubs = clubs.filter(club =>
            club.status === 'approved' &&
            !club.members.some(m => m.student === currentUser._id || m.student?._id === currentUser._id)
        );

        if (availableClubs.length === 0) {
            document.getElementById('availableClubsList').innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="fas fa-users"></i></div><div>No clubs available to join at the moment.</div></div>';
            return;
        }

        document.getElementById('availableClubsList').innerHTML = availableClubs.map(club => `
            <div class="card">
                <div class="card-header">
                    <h5 class="card-title">${UI.escapeHtml(club.name)}</h5>
                    ${UI.statusBadge(club.status)}
                </div>
                <p>${UI.escapeHtml(club.purpose || '')}</p>
                <p class="t-text-muted" style="font-size:.85rem"><i class="fas fa-users"></i> ${club.members.length} member${club.members.length !== 1 ? 's' : ''}</p>
                <button class="btn btn-primary btn-sm" onclick="joinClub('${club._id}')"><i class="fas fa-sign-in-alt"></i> Join Club</button>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading available clubs:', error);
        document.getElementById('availableClubsList').innerHTML = '<p>Error loading clubs.</p>';
    }
}

async function joinClub(clubId) {
    try {
        const response = await api.joinClub(clubId);
        if (response.success) {
            UI.showSuccess('Club join request sent successfully!');
            loadMyClubs();
            loadAvailableClubs();
            loadPendingClubs();
        } else {
            UI.showError(response.message || 'Failed to join club');
        }
    } catch (error) {
        console.error('Error joining club:', error);
        UI.showError('Error joining club');
    }
}

async function loadPendingClubs() {
    try {
        const response = await api.getClubs();
        const clubs = response.data || [];
        const pendingClubs = clubs.filter(club =>
            club.status === 'pending' &&
            club.members.some(m => m.student === currentUser._id || m.student?._id === currentUser._id)
        );

        if (pendingClubs.length === 0) {
            document.getElementById('pendingClubsList').innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="fas fa-clock"></i></div><div>No pending club requests.</div></div>';
            return;
        }

        document.getElementById('pendingClubsList').innerHTML = pendingClubs.map(club => `
            <div class="card">
                <div class="card-header">
                    <h5 class="card-title">${UI.escapeHtml(club.name)}</h5>
                    ${UI.statusBadge('pending')}
                </div>
                <p>${UI.escapeHtml(club.purpose || '')}</p>
                <p class="t-text-muted" style="font-size:.85rem">Waiting for approval</p>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading pending clubs:', error);
        document.getElementById('pendingClubsList').innerHTML = '<p>Error loading pending clubs.</p>';
    }
}

async function loadUpcomingEventsList() {
    try {
        const response = await api.getEvents({ status: 'approved' });
        const events = response.data || [];
        const upcomingEvents = events
            .filter(event => new Date(event.eventDate) >= new Date())
            .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

        if (upcomingEvents.length === 0) {
            document.getElementById('upcomingEventsList').innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="fas fa-calendar"></i></div><div>No upcoming college events.</div></div>';
            return;
        }

        document.getElementById('upcomingEventsList').innerHTML = upcomingEvents.map(event => {
            const typeLabel = UI.escapeHtml((event.eventType || '').replace(/-/g, ' ')).replace(/\b\w/g, l => l.toUpperCase());
            return `
            <div class="se-card">
                <div class="se-card-top">
                    <span class="se-badge se-type">${typeLabel}</span>
                    ${UI.statusBadge(event.status)}
                </div>
                <h4 class="se-card-title">${UI.escapeHtml(event.title)}</h4>
                <div class="se-card-grid">
                    <div class="se-field"><i class="fas fa-calendar-alt"></i> ${UI.fmtDate(event.eventDate)}</div>
                    <div class="se-field"><i class="fas fa-clock"></i> ${UI.escapeHtml(event.startTime || '')}–${UI.escapeHtml(event.endTime || '')}</div>
                    <div class="se-field"><i class="fas fa-map-marker-alt"></i> ${UI.escapeHtml(event.venue || 'TBD')}</div>
                    ${event.eventCategory ? `<div class="se-field"><i class="fas fa-tag"></i> ${UI.escapeHtml(event.eventCategory)}</div>` : ''}
                    ${event.expectedParticipants ? `<div class="se-field"><i class="fas fa-users"></i> ${event.expectedParticipants} expected</div>` : ''}
                </div>
                ${event.description ? `<p class="se-desc">${UI.escapeHtml(event.description.length > 150 ? event.description.substring(0, 150) + '...' : event.description)}</p>` : ''}
            </div>`;
        }).join('');
        
        // Add event listeners for college event actions
        document.querySelectorAll('#upcomingEventsList .event-actions button').forEach(button => {
            button.addEventListener('click', function() {
                const action = this.dataset.action;
                const eventId = this.dataset.eventId;
                
                if (action === 'register') {
                    registerForEvent(eventId);
                }
            });
        });
        
    } catch (error) {
        console.error('Error loading college events:', error);
        document.getElementById('upcomingEventsList').innerHTML = '<p>Error loading events.</p>';
    }
}

async function loadMyEvents() {
    document.getElementById('registeredEventsList').innerHTML = '<p>No events registered yet.</p>';
}

async function loadPastEvents() {
    document.getElementById('pastEventsList').innerHTML = '<p>No past events to show.</p>';
}

async function loadMyProjects() {
    try {
        const response = await api.getProjects();
        const projects = response.data || [];
        
        if (projects.length === 0) {
            document.getElementById('projectsList').innerHTML = '<p>No projects added yet. Add your first project!</p>';
            return;
        }
        
        document.getElementById('projectsList').innerHTML = projects.map(project => `
            <div class="project-card">
                <div class="project-header">
                    <div class="project-title-section">
                        <h4 class="project-title">${project.title}</h4>
                        <div class="project-badges">
                            <span class="project-type-badge ${project.projectType || 'unknown'}">${(project.projectType || 'project').toUpperCase()}</span>
                            ${!project.isCreator ? '<span class="team-project-badge">Team Project</span>' : ''}
                        </div>
                    </div>
                    <div class="project-status-section">
                        <span class="project-status status-${project.approvalStatus}">${(project.approvalStatus || 'pending').replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
                        ${project.progress ? `<div class="progress-bar"><div class="progress-fill" style="width: ${project.progress.percentage || 0}%"></div></div>` : ''}
                    </div>
                </div>
                
                <div class="project-content">
                    <div class="project-details">
                        <div class="detail-row">
                            <span class="detail-label">Domain:</span>
                            <span class="detail-value">${project.domain}</span>
                        </div>
                        ${project.description ? `
                            <div class="detail-row description">
                                <span class="detail-label">Description:</span>
                                <span class="detail-value">${project.description}</span>
                            </div>
                        ` : ''}
                        
                        ${project.technicalDetails && project.technicalDetails.technologies && project.technicalDetails.technologies.length > 0 ? `
                            <div class="detail-row">
                                <span class="detail-label">Technologies:</span>
                                <div class="tech-tags">
                                    ${project.technicalDetails.technologies.map(tech => `<span class="tech-tag">${tech}</span>`).join('')}
                                </div>
                            </div>
                        ` : ''}
                        
                        ${project.teamMembers && project.teamMembers.length > 1 ? `
                            <div class="detail-row">
                                <span class="detail-label">Team Members:</span>
                                <div class="team-members-display">
                                    ${project.teamMembers.map(member => `
                                        <div class="team-member-card ${member.role === 'leader' ? 'leader' : 'member'}">
                                            <span class="member-name">${member.user.name}</span>
                                            <span class="member-role">${member.role === 'leader' ? 'Team Leader' : 'Member'}</span>
                                            ${member.user.usn ? `<span class="member-usn">${member.user.usn}</span>` : ''}
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        ` : ''}
                        
                        ${project.mentor ? `
                            <div class="detail-row mentor">
                                <span class="detail-label">Mentor:</span>
                                <div class="mentor-info">
                                    <span class="mentor-name">${project.mentor.name}</span>
                                    <span class="mentor-designation">${project.mentor.designation?.title || 'Teacher'}</span>
                                </div>
                            </div>
                        ` : ''}
                        
                        ${project.approvalStatus && project.approvalStatus !== 'none' ? `
                            <div class="detail-row approval-status">
                                <span class="detail-label">Approval Status:</span>
                                <div class="approval-info">
                                    <span class="approval-status-badge status-${project.approvalStatus}">${project.approvalStatus.toUpperCase()}</span>
                                    ${project.approverName ? `<span class="approver-name">by ${project.approverName}</span>` : ''}
                                    ${project.approvalComments ? `<p class="approval-comments">${project.approvalComments}</p>` : ''}
                                </div>
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="project-timeline">
                        <div class="timeline-item">
                            <i class="fas fa-play-circle"></i>
                            <span>Started: ${project.startDate ? new Date(project.startDate).toLocaleDateString() : 'Not set'}</span>
                        </div>
                        ${project.expectedEndDate ? `
                            <div class="timeline-item">
                                <i class="fas fa-flag-checkered"></i>
                                <span>Expected: ${new Date(project.expectedEndDate).toLocaleDateString()}</span>
                            </div>
                        ` : ''}
                        ${project.actualEndDate ? `
                            <div class="timeline-item completed">
                                <i class="fas fa-check-circle"></i>
                                <span>Completed: ${new Date(project.actualEndDate).toLocaleDateString()}</span>
                            </div>
                        ` : ''}
                    </div>
                    
                    ${project.githubUrl || project.liveUrl ? `
                        <div class="project-links">
                            ${project.githubUrl ? `<a href="${project.githubUrl}" target="_blank" class="project-link github"><i class="fab fa-github"></i> Repository</a>` : ''}
                            ${project.liveUrl ? `<a href="${project.liveUrl}" target="_blank" class="project-link demo"><i class="fas fa-external-link-alt"></i> Live Demo</a>` : ''}
                        </div>
                    ` : ''}
                </div>
                
                <div class="project-footer">
                    <div class="project-meta">
                        ${!project.isCreator ? `<span class="created-by">Created by ${project.createdBy.name}</span>` : ''}
                        <span class="created-date">Created ${new Date(project.createdAt).toLocaleDateString()}</span>
                        ${project.updatedAt !== project.createdAt ? `<span class="updated-date">Updated ${new Date(project.updatedAt).toLocaleDateString()}</span>` : ''}
                    </div>
                    
                    <div class="project-actions">
                        <button data-action="view" data-project-id="${project._id}" class="btn btn-view">
                            <i class="fas fa-eye"></i> View Details
                        </button>
                        ${(project.isCreator && (project.approvalStatus === 'pending-approval' || project.approvalStatus === 'rejected')) ? `
                            <button data-action="edit" data-project-id="${project._id}" class="btn btn-edit">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                        ` : ''}
                        ${(project.isCreator && (project.approvalStatus === 'pending-approval' || project.approvalStatus === 'rejected')) ? `
                            <button data-action="delete" data-project-id="${project._id}" class="btn btn-delete">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `).join('');
        
        // Add event listeners for project actions
        document.querySelectorAll('.project-actions button').forEach(button => {
            button.addEventListener('click', function() {
                const action = this.dataset.action;
                const projectId = this.dataset.projectId;
                
                switch(action) {
                    case 'view':
                        viewProject(projectId);
                        break;
                    case 'edit':
                        editProject(projectId);
                        break;
                    case 'delete':
                        deleteProject(projectId);
                        break;
                }
            });
        });
        
        // Update dashboard count
        document.getElementById('myProjects').textContent = projects.length;
    } catch (error) {
        console.error('Error loading projects:', error);
        document.getElementById('projectsList').innerHTML = '<p>Error loading projects.</p>';
    }
}

async function loadMyCertificates() {
    try {
        const response = await api.getCertificates();
        const certificates = response.data || [];
        
        if (certificates.length === 0) {
            document.getElementById('certificatesList').innerHTML = '<p>No certificates uploaded yet.</p>';
            return;
        }
        
        document.getElementById('certificatesList').innerHTML = certificates.map(cert => `
            <div class="certificate-item">
                <h5>${cert.title}</h5>
                <p><strong>Status:</strong> <span class="status-${cert.status}">${cert.status.charAt(0).toUpperCase() + cert.status.slice(1)}</span></p>
                <p><strong>Issuer:</strong> ${cert.issuer?.name || cert.issuer}</p>
                ${cert.organization ? `<p><strong>Organization:</strong> ${cert.organization}</p>` : ''}
                ${cert.platform ? `<p><strong>Platform:</strong> ${cert.platform}</p>` : ''}
                ${cert.category ? `<p><strong>Category:</strong> ${cert.category}</p>` : ''}
                ${cert.startDate ? `<p><strong>Started:</strong> ${new Date(cert.startDate).toLocaleDateString()}</p>` : ''}
                ${cert.completionDate ? `<p><strong>Completed:</strong> ${new Date(cert.completionDate).toLocaleDateString()}</p>` : ''}
                <p><strong>Issue Date:</strong> ${new Date(cert.issueDate).toLocaleDateString()}</p>
                ${cert.expiryDate ? `<p><strong>Expiry Date:</strong> ${new Date(cert.expiryDate).toLocaleDateString()}</p>` : ''}
                ${cert.description ? `<p><strong>Description:</strong> ${cert.description}</p>` : ''}
                ${cert.rejectionReason && cert.status === 'rejected' ? `<p class="rejection-reason"><strong>Rejection Reason:</strong> ${cert.rejectionReason}</p>` : ''}
                <div class="certificate-actions">
                    ${cert.certificateUrl ? `<a href="${cert.certificateUrl}" target="_blank" class="btn-view">View Online</a>` : ''}
                    ${cert.files && cert.files.length > 0 ? `<a href="${cert.files[0].fileUrl}" target="_blank" class="btn-view">View File</a>` : ''}
                    ${cert.status === 'pending' || cert.status === 'rejected' ? `<button data-action="delete" data-cert-id="${cert._id}" class="btn-delete cert-delete">Delete</button>` : ''}
                </div>
            </div>
        `).join('');
        
        // Add event listeners for certificate actions
        document.querySelectorAll('.cert-delete').forEach(button => {
            button.addEventListener('click', function() {
                const certId = this.dataset.certId;
                deleteCertificate(certId);
            });
        });
        
        // Update dashboard count
        document.getElementById('myCertificates').textContent = certificates.length;
    } catch (error) {
        console.error('Error loading certificates:', error);
        document.getElementById('certificatesList').innerHTML = '<p>Error loading certificates.</p>';
    }
}

async function loadMyInternships() {
    try {
        const response = await api.getInternships();
        const internships = response.data || [];

        if (internships.length === 0) {
            document.getElementById('internshipsList').innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon"><i class="fas fa-briefcase"></i></div>
                    <div>No internships recorded yet. Add your first internship!</div>
                </div>`;
            return;
        }

        document.getElementById('internshipsList').innerHTML = internships.map(intern => {
            const statusLabel = (intern.status || 'pending').charAt(0).toUpperCase() + (intern.status || 'pending').slice(1);
            const startStr = intern.startDate ? new Date(intern.startDate).toLocaleDateString() : 'N/A';
            const endStr = intern.currentlyWorking ? 'Present' : (intern.endDate ? new Date(intern.endDate).toLocaleDateString() : 'N/A');
            const skillsList = intern.skills ? intern.skills.split(',').map(s => s.trim()).filter(Boolean) : [];
            const canEdit = intern.status === 'pending' || intern.status === 'rejected';

            return `
            <div class="si-card">
                <div class="si-card-top">
                    <span class="si-badge si-status-${intern.status}">${statusLabel}</span>
                </div>
                <h4 class="si-card-title">${intern.position || 'Internship'}</h4>
                <div class="si-card-grid">
                    <div class="si-field"><i class="fas fa-building"></i> ${intern.companyName || 'N/A'}</div>
                    <div class="si-field"><i class="fas fa-calendar-alt"></i> ${startStr} — ${endStr}</div>
                    ${intern.location ? `<div class="si-field"><i class="fas fa-map-marker-alt"></i> ${intern.location}</div>` : ''}
                </div>
                ${intern.description ? `<p class="si-desc">${intern.description.length > 150 ? intern.description.substring(0, 150) + '...' : intern.description}</p>` : ''}
                ${skillsList.length > 0 ? `
                <div class="si-tags">
                    ${skillsList.map(s => `<span class="si-tag">${s}</span>`).join('')}
                </div>` : ''}
                ${intern.rejectionReason && intern.status === 'rejected' ? `
                <div class="si-rejection"><i class="fas fa-exclamation-circle"></i> ${intern.rejectionReason}</div>` : ''}
                ${intern.files ? `
                <div class="si-docs">
                    ${intern.files.offerLetter?.fileUrl ? `<a href="${intern.files.offerLetter.fileUrl}" target="_blank" class="si-doc-link"><i class="fas fa-file-alt"></i> Offer Letter</a>` : ''}
                    ${intern.files.joiningLetter?.fileUrl ? `<a href="${intern.files.joiningLetter.fileUrl}" target="_blank" class="si-doc-link"><i class="fas fa-file-alt"></i> Joining Letter</a>` : ''}
                </div>` : ''}
                <div class="si-actions">
                    <button data-internship-id="${intern._id}" class="btn btn-view internship-view"><i class="fas fa-eye"></i> View</button>
                    ${canEdit ? `<button data-internship-id="${intern._id}" class="btn btn-edit internship-edit"><i class="fas fa-edit"></i> Edit</button>` : ''}
                    ${canEdit ? `<button data-internship-id="${intern._id}" class="btn btn-delete internship-delete"><i class="fas fa-trash"></i> Delete</button>` : ''}
                </div>
            </div>`;
        }).join('');

        // Event listeners
        document.querySelectorAll('.internship-view').forEach(btn => {
            btn.addEventListener('click', function() { viewInternship(this.dataset.internshipId); });
        });
        document.querySelectorAll('.internship-edit').forEach(btn => {
            btn.addEventListener('click', function() { editInternship(this.dataset.internshipId); });
        });
        document.querySelectorAll('.internship-delete').forEach(btn => {
            btn.addEventListener('click', function() { deleteInternship(this.dataset.internshipId); });
        });

    } catch (error) {
        console.error('Error loading internships:', error);
        document.getElementById('internshipsList').innerHTML = '<p>Error loading internships.</p>';
    }
}

// Profile Modal Functions
async function showEditProfileModal() {
    // Populate form with current user data
    document.getElementById('profileName').value = currentUser.name || '';
    document.getElementById('profileEmail').value = currentUser.email || '';
    document.getElementById('profileContact').value = currentUser.contactNumber || '';
    document.getElementById('profileSemester').value = currentUser.semester || '';
    
    // Load teachers for proctor and class teacher dropdowns
    try {
        const response = await api.getDepartmentTeachers();
        
        if (response.success) {
            const proctorSelect = document.getElementById('profileProctor');
            const classTeacherSelect = document.getElementById('profileClassTeacher');
            
            // Clear existing options (keep the default "Select" option)
            proctorSelect.innerHTML = '<option value="">Select Proctor</option>';
            classTeacherSelect.innerHTML = '<option value="">Select Class Teacher</option>';
            
            // Populate with teachers
            response.data.forEach(teacher => {
                const teacherLabel = `${teacher.name} (${teacher.department?.name || 'Unknown Dept'})`;
                const proctorOption = new Option(teacherLabel, teacher._id);
                const classTeacherOption = new Option(teacherLabel, teacher._id);
                
                proctorSelect.add(proctorOption);
                classTeacherSelect.add(classTeacherOption);
            });
            
            // Set current values if they exist
            if (currentUser.proctor) {
                proctorSelect.value = currentUser.proctor._id;
            }
            if (currentUser.classTeacher) {
                classTeacherSelect.value = currentUser.classTeacher._id;
            }
        }
    } catch (error) {
        console.error('Error loading teachers:', error);
    }
    
    // Show current profile image if exists
    const imagePreview = document.getElementById('imagePreview');
    if (currentUser.profileImage) {
        imagePreview.innerHTML = `<img src="/uploads/profiles/${currentUser.profileImage}" alt="Current profile">`;
        imagePreview.classList.add('has-image');
    } else {
        imagePreview.innerHTML = '<p>No image uploaded</p>';
        imagePreview.classList.remove('has-image');
    }
    
    document.getElementById('editProfileModal').style.display = 'block';
}

function closeEditProfileModal() {
    document.getElementById('editProfileModal').style.display = 'none';
    document.getElementById('editProfileForm').reset();
    document.getElementById('imagePreview').innerHTML = '<p>No image selected</p>';
    document.getElementById('imagePreview').classList.remove('has-image');
}

async function handleProfileUpdate(e) {
    e.preventDefault();
    
    try {
        const formData = new FormData(e.target);
        
        // Only include fields that have values
        const updateData = {};
        const name = formData.get('name');
        const email = formData.get('email');
        const contactNumber = formData.get('contactNumber');
        const semester = formData.get('semester');
        const proctor = formData.get('proctor');
        const classTeacher = formData.get('classTeacher');
        
        if (name) updateData.name = name;
        if (email) updateData.email = email;
        if (contactNumber) updateData.contactNumber = contactNumber;
        if (semester) updateData.semester = parseInt(semester);
        if (proctor) updateData.proctor = proctor;
        if (classTeacher) updateData.classTeacher = classTeacher;
        
        // Handle profile image upload
        const profileImage = formData.get('profileImage');
        if (profileImage && profileImage.size > 0) {
            const imageFormData = new FormData();
            imageFormData.append('profileImage', profileImage);
            
            // Upload image first
            const imageResponse = await api.uploadProfileImage(imageFormData);
            if (imageResponse.success) {
                updateData.profileImage = imageResponse.filename;
            }
        }
        
        // Update profile
        await api.updateProfile(updateData);
        
        // Refresh user data
        const response = await api.getMe();
        currentUser = response.data;
        
        closeEditProfileModal();
        loadProfileInfo();
        showNotification('Profile updated successfully!', 'success');
        
        // Update header info
        const studentName = currentUser.name;
        const semesterText = currentUser.semester ? `Semester ${currentUser.semester}` : '';
        const usn = currentUser.usn || currentUser.tempUSN || '';
        
        document.getElementById('studentInfo').textContent = 
            `${studentName} ${semesterText ? '| ' + semesterText : ''} ${usn ? '| ' + usn : ''}`;
            
    } catch (error) {
        console.error('Error updating profile:', error);
        showNotification('Error updating profile: ' + error.message, 'error');
    }
}

function handleImagePreview(e) {
    const file = e.target.files[0];
    const preview = document.getElementById('imagePreview');
    
    if (file) {
        if (file.size > 5 * 1024 * 1024) { // 5MB limit
            showNotification('Image size must be less than 5MB', 'error');
            e.target.value = '';
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
            preview.classList.add('has-image');
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = '<p>No image selected</p>';
        preview.classList.remove('has-image');
    }
}

// Certificate Modal Functions
function showUploadCertificateModal() {
    document.getElementById('uploadCertificateModal').style.display = 'block';
}

function closeCertificateModal() {
    document.getElementById('uploadCertificateModal').style.display = 'none';
    document.getElementById('uploadCertificateForm').reset();
}

async function handleCertificateUpload(e) {
    e.preventDefault();
    
    try {
        const formData = new FormData(e.target);
        const certificateFile = formData.get('certificateFile');
        const certificateUrl = formData.get('certificateUrl');
        
        // Check if either URL or file is provided
        if ((!certificateFile || certificateFile.size === 0) && !certificateUrl) {
            showNotification('Please provide either a certificate URL or upload a file', 'error');
            return;
        }
        
        // Validate file if provided
        if (certificateFile && certificateFile.size > 0) {
            if (certificateFile.size > 5 * 1024 * 1024) { // 5MB limit
                showNotification('File size must be less than 5MB', 'error');
                return;
            }
        }
        
        const response = await api.uploadCertificate(formData);
        
        closeCertificateModal();
        loadMyCertificates();
        loadDashboardStats();
        showNotification('Certificate uploaded successfully!', 'success');
        
    } catch (error) {
        console.error('Error uploading certificate:', error);
        showNotification('Error uploading certificate: ' + error.message, 'error');
    }
}

// Internship Modal Functions
function showAddInternshipModal() {
    document.getElementById('addInternshipModal').style.display = 'block';
}

function closeInternshipModal() {
    const modal = document.getElementById('addInternshipModal');
    modal.style.display = 'none';
    document.getElementById('addInternshipForm').reset();
    document.getElementById('endDate').disabled = false;
    document.getElementById('offerLetter').required = true;

    // Reset edit state
    editingInternshipId = null;
    modal.querySelector('h3').textContent = 'Add Internship';
    modal.querySelector('.form-actions .btn-primary').textContent = 'Add Internship';
}

function handleCurrentlyWorkingChange(e) {
    const endDateField = document.getElementById('endDate');
    if (e.target.checked) {
        endDateField.disabled = true;
        endDateField.value = '';
    } else {
        endDateField.disabled = false;
    }
}

async function handleInternshipAdd(e) {
    e.preventDefault();

    try {
        const formData = new FormData(e.target);

        // Validate required fields
        if (!formData.get('companyName')?.trim()) {
            showNotification('Please enter the company name', 'error');
            return;
        }
        if (!formData.get('position')?.trim()) {
            showNotification('Please enter your position', 'error');
            return;
        }
        if (!formData.get('startDate')) {
            showNotification('Please enter the start date', 'error');
            return;
        }

        // Fix currentlyWorking — checkbox sends "on", model expects boolean
        if (formData.get('currentlyWorking') === 'on') {
            formData.set('currentlyWorking', 'true');
        } else {
            formData.set('currentlyWorking', 'false');
        }

        // EDIT flow
        if (editingInternshipId) {
            const updateData = {
                companyName: formData.get('companyName').trim(),
                position: formData.get('position').trim(),
                startDate: formData.get('startDate'),
                endDate: formData.get('endDate') || null,
                currentlyWorking: formData.get('currentlyWorking') === 'true',
                location: formData.get('location')?.trim() || '',
                description: formData.get('description')?.trim() || '',
                skills: formData.get('skills')?.trim() || ''
            };

            await api.request(`/internships/${editingInternshipId}`, {
                method: 'PUT',
                body: updateData
            });

            closeInternshipModal();
            loadMyInternships();
            showNotification('Internship updated successfully!', 'success');
            return;
        }

        // CREATE flow — require offer letter only for new internships
        const offerLetter = formData.get('offerLetter');
        if (!offerLetter || offerLetter.size === 0) {
            showNotification('Please upload an offer letter', 'error');
            return;
        }

        // Validate file sizes
        if (offerLetter.size > 5 * 1024 * 1024) {
            showNotification('Offer letter file size must be less than 5MB', 'error');
            return;
        }
        const joiningLetter = formData.get('joiningLetter');
        if (joiningLetter && joiningLetter.size > 5 * 1024 * 1024) {
            showNotification('Joining letter file size must be less than 5MB', 'error');
            return;
        }

        await api.addInternship(formData);

        closeInternshipModal();
        loadMyInternships();
        loadDashboardStats();
        showNotification('Internship added successfully!', 'success');

    } catch (error) {
        console.error('Error saving internship:', error);
        showNotification('Error saving internship: ' + error.message, 'error');
    }
}

// External Event Participation Modal
function showAddEventModal() {
    document.getElementById('addEventModal').style.display = 'block';
}

function closeEventModal() {
    const modal = document.getElementById('addEventModal');
    modal.style.display = 'none';
    document.getElementById('addEventForm').reset();
    document.getElementById('teamDetailsSection').style.display = 'none';

    // Reset edit state
    editingEventParticipationId = null;
    modal.querySelector('h3').textContent = 'Add External Event Participation';
    modal.querySelector('.form-actions .btn-primary').textContent = 'Add Event Participation';
}

async function handleEventAdd(e) {
    e.preventDefault();
    
    try {
        const formData = new FormData(e.target);

        // Convert FormData to JSON object with proper nested structure
        const eventData = {};
        
        // Basic fields
        eventData.eventName = formData.get('eventName');
        eventData.eventType = formData.get('eventType');
        eventData.startDate = formData.get('startDate');
        eventData.endDate = formData.get('endDate') || null;
        eventData.durationDays = parseInt(formData.get('durationDays')) || 1;
        eventData.participationType = formData.get('participationType');
        eventData.description = formData.get('description') || '';
        
        // Nested organizer object
        eventData.organizer = {
            name: formData.get('organizer[name]') || ''
        };
        
        // Nested location object
        eventData.location = {
            venue: formData.get('location[venue]') || ''
        };
        
        // Team details if team participation
        if (eventData.participationType === 'team') {
            eventData.teamDetails = {
                teamName: formData.get('teamDetails[teamName]') || '',
                teamSize: parseInt(formData.get('teamDetails[teamSize]')) || 2,
                teamRole: formData.get('teamDetails[teamRole]') || ''
            };
        }
        
        // Outcome details
        const achievement = formData.get('outcome[achievement]');
        const rank = formData.get('outcome[rank]');
        if (achievement || rank) {
            eventData.outcome = {};
            if (achievement) eventData.outcome.achievement = achievement;
            if (rank) eventData.outcome.rank = parseInt(rank);
        }
        
        // Validate required fields
        if (!eventData.eventName || !eventData.eventType || !eventData.startDate) {
            showNotification('Please fill all required fields (name, type, date)', 'error');
            return;
        }
        
        if (!eventData.organizer.name) {
            showNotification('Please enter organizer name', 'error');
            return;
        }
        
        if (!eventData.participationType) {
            showNotification('Please select participation type', 'error');
            return;
        }
        
        // EDIT flow
        if (editingEventParticipationId) {
            await api.request(`/event-participations/${editingEventParticipationId}`, {
                method: 'PUT',
                body: eventData
            });
            closeEventModal();
            loadMyEventParticipations();
            loadDashboardStats();
            showNotification('Event participation updated successfully!', 'success');
            return;
        }

        // CREATE flow
        await api.addEventParticipationJSON(eventData);

        closeEventModal();
        loadMyEventParticipations();
        loadDashboardStats();
        showNotification('Event participation added successfully!', 'success');
        
    } catch (error) {
        console.error('❌ Error adding event participation:', error);
        
        // Try to extract validation errors if they exist
        if (error.message === 'Validation failed' && error.errors) {
            console.error('❌ Validation errors:', error.errors);
        }
        
        showNotification('Error adding event participation: ' + error.message, 'error');
    }
}

// Project Modal Functions
function showAddProjectModal() {
    document.getElementById('addProjectModal').style.display = 'block';
}

function closeProjectModal() {
    const modal = document.getElementById('addProjectModal');
    modal.style.display = 'none';
    document.getElementById('addProjectForm').reset();

    // Reset edit state
    editingProjectId = null;
    modal.querySelector('h3').textContent = 'Add Project';
    modal.querySelector('.form-actions .btn-primary').textContent = 'Add Project';

    // Hide conditional sections
    document.getElementById('mentorSection').style.display = 'none';
    document.getElementById('teacherInvolvementSection').style.display = 'none';
    document.getElementById('teamMembersSection').style.display = 'none';
    document.getElementById('budgetRequestSection').style.display = 'none';
}

async function handleProjectAdd(e) {
    e.preventDefault();

    try {
        const formData = new FormData(e.target);

        // Validate required fields
        const title = formData.get('title');
        const projectType = formData.get('projectType');
        const domain = formData.get('domain');

        if (!title || !projectType || !domain) {
            showNotification('Please fill all required fields', 'error');
            return;
        }

        // If editing, build update payload using model field names
        if (editingProjectId) {
            const updateData = {
                title: title.trim(),
                studentProjectType: projectType,
                domain: domain.trim(),
                description: (formData.get('description') || title).trim(),
                abstract: (formData.get('description') || title).trim(),
                technicalDetails: {
                    technologies: formData.get('technologies') ? formData.get('technologies').split(',').map(t => t.trim()) : [],
                    githubUrl: formData.get('githubUrl') || null,
                    liveUrl: formData.get('liveUrl') || null,
                    driveLink: formData.get('driveLink') || null,
                    youtubeLink: formData.get('youtubeLink') || null,
                    documentationUrl: formData.get('documentationUrl') || null
                },
                timeline: {
                    startDate: formData.get('startDate') ? new Date(formData.get('startDate')) : new Date(),
                    expectedEndDate: formData.get('endDate') ? new Date(formData.get('endDate')) : undefined
                }
            };

            const teacherMentor = formData.get('teacherMentor');
            if (teacherMentor) {
                updateData.primaryMentor = teacherMentor;
            }

            // Team members
            const teamMembersArray = [{ user: currentUser._id, role: 'leader' }];
            if (selectedTeamMembers.length > 0) {
                selectedTeamMembers.forEach(m => {
                    if (m.id !== currentUser._id) {
                        teamMembersArray.push({ user: m.id, role: 'member' });
                    }
                });
            }
            updateData.teamMembers = teamMembersArray;

            await api.updateProject(editingProjectId, updateData);

            closeProjectModal();
            resetProjectForm();
            editingProjectId = null;
            loadMyProjects();
            loadDashboardStats();
            showNotification('Project updated successfully!', 'success');
            return;
        }

        // --- CREATE flow (unchanged) ---

        // Build project data object
        const projectData = {};

        // Basic project fields - only include non-empty string values
        for (let [key, value] of formData.entries()) {
            if (typeof value === 'string' && value.trim() !== '') {
                projectData[key] = value.trim();
            }
        }

        // Add team member data for all project types
        if (selectedTeamMembers.length > 0) {
            projectData.teamMembers = selectedTeamMembers.map(member => member.id);
            projectData.teamSize = 1 + selectedTeamMembers.length;
        } else {
            projectData.teamSize = 1;
        }

        // Handle files if any
        const projectFiles = formData.getAll('projectFiles');
        const hasFiles = projectFiles && projectFiles.length > 0 && projectFiles[0].size > 0;

        if (hasFiles) {
            Object.keys(projectData).forEach(key => {
                if (key === 'teamMembers') {
                    formData.set('teamMembers', JSON.stringify(projectData[key]));
                } else if (typeof projectData[key] === 'object') {
                    formData.set(key, JSON.stringify(projectData[key]));
                } else {
                    formData.set(key, projectData[key]);
                }
            });

            await api.addProject(formData);
        } else {
            await api.createProject(projectData);
        }

        closeProjectModal();
        resetProjectForm();
        loadMyProjects();
        loadDashboardStats();
        showNotification('Project added successfully!', 'success');

    } catch (error) {
        console.error('Error saving project:', error);
        showNotification('Error saving project: ' + error.message, 'error');
    }
}

function resetProjectForm() {
    // Clear selected team members
    selectedTeamMembers = [];
    updateSelectedTeamMembersDisplay();
    updateTeamSize();
    
    // Reset radio buttons
    const soloRadio = document.querySelector('input[name="teamChoice"][value="solo"]');
    if (soloRadio) soloRadio.checked = true;
    
    // Hide team list
    const teamMembersList = document.getElementById('teamMembersList');
    if (teamMembersList) teamMembersList.style.display = 'none';
}

// Utility functions
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        api.clearToken();
        window.location.href = '/';
    }
}

async function deleteCertificate(id) {
    if (confirm('Are you sure you want to delete this certificate?')) {
        try {
            await api.request(`/certificates/${id}`, { method: 'DELETE' });
            loadMyCertificates();
            loadDashboardStats();
            showNotification('Certificate deleted successfully!', 'success');
        } catch (error) {
            console.error('Error deleting certificate:', error);
            showNotification('Error deleting certificate: ' + error.message, 'error');
        }
    }
}

async function deleteInternship(id) {
    if (confirm('Are you sure you want to delete this internship record?')) {
        try {
            await api.request(`/internships/${id}`, { method: 'DELETE' });
            loadMyInternships();
            loadDashboardStats();
            showNotification('Internship deleted successfully!', 'success');
        } catch (error) {
            console.error('Error deleting internship:', error);
            showNotification('Error deleting internship: ' + error.message, 'error');
        }
    }
}

let editingInternshipId = null;

async function editInternship(id) {
    try {
        const response = await api.request(`/internships/${id}`);
        const intern = response.data;

        editingInternshipId = id;

        // Change modal title and button
        const modal = document.getElementById('addInternshipModal');
        modal.querySelector('h3').textContent = 'Edit Internship';
        modal.querySelector('.form-actions .btn-primary').textContent = 'Update Internship';

        // Fill fields
        document.getElementById('companyName').value = intern.companyName || '';
        document.getElementById('position').value = intern.position || '';
        document.getElementById('startDate').value = intern.startDate ? intern.startDate.substring(0, 10) : '';
        document.getElementById('endDate').value = intern.endDate ? intern.endDate.substring(0, 10) : '';
        document.getElementById('location').value = intern.location || '';
        document.getElementById('description').value = intern.description || '';
        document.getElementById('skills').value = intern.skills || '';

        // Currently working checkbox
        const cwCheckbox = document.getElementById('currentlyWorking');
        cwCheckbox.checked = !!intern.currentlyWorking;
        document.getElementById('endDate').disabled = !!intern.currentlyWorking;

        // Make offer letter not required when editing (already uploaded)
        document.getElementById('offerLetter').required = false;

        modal.style.display = 'block';
    } catch (error) {
        console.error('Error loading internship for edit:', error);
        showNotification('Error loading internship: ' + error.message, 'error');
    }
}

function viewInternship(id) {
    // Find the internship from the already-loaded list
    api.request(`/internships/${id}`).then(response => {
        const intern = response.data;
        const startStr = intern.startDate ? new Date(intern.startDate).toLocaleDateString() : 'N/A';
        const endStr = intern.currentlyWorking ? 'Present' : (intern.endDate ? new Date(intern.endDate).toLocaleDateString() : 'N/A');
        const statusLabel = (intern.status || 'pending').charAt(0).toUpperCase() + (intern.status || 'pending').slice(1);
        const skillsList = intern.skills ? intern.skills.split(',').map(s => s.trim()).filter(Boolean) : [];

        const modal = document.createElement('div');
        modal.className = 'pd-modal';
        modal.innerHTML = `
            <div class="pd-dialog">
                <button class="pd-close" title="Close">&times;</button>
                <div class="pd-header">
                    <h2 class="pd-title">${intern.position || 'Internship'}</h2>
                    <div class="pd-badges">
                        <span class="pd-badge status-${intern.status}">${statusLabel}</span>
                    </div>
                </div>
                <div class="pd-body">
                    <div class="pd-section">
                        <h4 class="pd-section-title"><i class="fas fa-building"></i> Company Details</h4>
                        <div class="pd-info-grid">
                            <div class="pd-info-item">
                                <span class="pd-label">Company</span>
                                <span class="pd-value">${intern.companyName || 'N/A'}</span>
                            </div>
                            <div class="pd-info-item">
                                <span class="pd-label">Position</span>
                                <span class="pd-value">${intern.position || 'N/A'}</span>
                            </div>
                            <div class="pd-info-item">
                                <span class="pd-label">Duration</span>
                                <span class="pd-value">${startStr} — ${endStr}</span>
                            </div>
                            ${intern.location ? `<div class="pd-info-item">
                                <span class="pd-label">Location</span>
                                <span class="pd-value">${intern.location}</span>
                            </div>` : ''}
                            ${intern.description ? `<div class="pd-info-item full">
                                <span class="pd-label">Description</span>
                                <p class="pd-value">${intern.description}</p>
                            </div>` : ''}
                            ${skillsList.length > 0 ? `<div class="pd-info-item full">
                                <span class="pd-label">Skills</span>
                                <div class="pd-tags">${skillsList.map(s => `<span class="pd-tag">${s}</span>`).join('')}</div>
                            </div>` : ''}
                        </div>
                    </div>
                    ${intern.files?.offerLetter?.fileUrl || intern.files?.joiningLetter?.fileUrl ? `
                    <div class="pd-section">
                        <h4 class="pd-section-title"><i class="fas fa-file-alt"></i> Documents</h4>
                        <div class="pd-links">
                            ${intern.files.offerLetter?.fileUrl ? `<a href="${intern.files.offerLetter.fileUrl}" target="_blank" class="pd-link document"><i class="fas fa-file-pdf"></i> Offer Letter</a>` : ''}
                            ${intern.files.joiningLetter?.fileUrl ? `<a href="${intern.files.joiningLetter.fileUrl}" target="_blank" class="pd-link document"><i class="fas fa-file-pdf"></i> Joining Letter</a>` : ''}
                        </div>
                    </div>` : ''}
                    ${intern.rejectionReason && intern.status === 'rejected' ? `
                    <div class="pd-section" style="background:#fef2f2;border-color:#fecaca">
                        <h4 class="pd-section-title" style="color:#b91c1c;border-color:#fecaca"><i class="fas fa-exclamation-circle"></i> Rejection Reason</h4>
                        <p class="pd-value">${intern.rejectionReason}</p>
                    </div>` : ''}
                </div>
                <div class="pd-footer">
                    <span class="pd-meta">Added ${new Date(intern.createdAt).toLocaleDateString()}</span>
                    <button class="btn btn-primary pd-close-btn">Close</button>
                </div>
            </div>`;

        document.body.appendChild(modal);
        modal.style.display = 'block';

        const closeModal = () => modal.remove();
        modal.querySelector('.pd-close').addEventListener('click', closeModal);
        modal.querySelector('.pd-close-btn').addEventListener('click', closeModal);
        modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    }).catch(error => {
        console.error('Error loading internship:', error);
        showNotification('Error loading internship details', 'error');
    });
}

async function deleteProject(id) {
    if (confirm('Are you sure you want to delete this project?')) {
        try {
            await api.request(`/projects/${id}`, { method: 'DELETE' });
            loadMyProjects();
            loadDashboardStats();
            showNotification('Project deleted successfully!', 'success');
        } catch (error) {
            console.error('Error deleting project:', error);
            showNotification('Error deleting project: ' + error.message, 'error');
        }
    }
}

function viewProject(id) {
    // Show detailed project view modal
    showProjectDetails(id);
}

let editingProjectId = null;

async function editProject(id) {
    try {
        const response = await api.getProject(id);
        const project = response.data;

        editingProjectId = id;

        // Change modal title and button
        const modal = document.getElementById('addProjectModal');
        modal.querySelector('h3').textContent = 'Edit Project';
        modal.querySelector('.form-actions .btn-primary').textContent = 'Update Project';

        // Fill basic fields
        document.getElementById('projectTitle').value = project.title || '';
        document.getElementById('projectType').value = project.studentProjectType || '';
        document.getElementById('projectDomain').value = project.domain || '';
        document.getElementById('projectDescription').value = project.abstract || project.description || '';
        document.getElementById('projectStatus').value = project.status || 'ongoing';

        // Technologies
        if (project.technicalDetails?.technologies?.length) {
            document.getElementById('projectTechnologies').value = project.technicalDetails.technologies.join(', ');
        }

        // Dates
        if (project.timeline?.startDate) {
            document.getElementById('projectStartDate').value = project.timeline.startDate.substring(0, 10);
        }
        if (project.timeline?.expectedEndDate) {
            document.getElementById('projectEndDate').value = project.timeline.expectedEndDate.substring(0, 10);
        }

        // URLs
        if (project.technicalDetails?.githubUrl) document.getElementById('projectGithub').value = project.technicalDetails.githubUrl;
        if (project.technicalDetails?.liveUrl) document.getElementById('projectLive').value = project.technicalDetails.liveUrl;
        if (project.technicalDetails?.driveLink) document.getElementById('driveLink').value = project.technicalDetails.driveLink;
        if (project.technicalDetails?.youtubeLink) document.getElementById('youtubeLink').value = project.technicalDetails.youtubeLink;
        if (project.technicalDetails?.documentationUrl) document.getElementById('documentationUrl').value = project.technicalDetails.documentationUrl;

        // Trigger project type change to show/hide sections
        handleProjectTypeChange();

        // Set mentor if exists
        if (project.primaryMentor) {
            await loadTeachersForMentor();
            document.getElementById('teacherMentor').value = project.primaryMentor._id || project.primaryMentor;
            // For personal projects, check the mentor checkbox
            if (project.studentProjectType === 'personal') {
                const checkbox = document.getElementById('hasTeacherMentor');
                if (checkbox) {
                    checkbox.checked = true;
                    document.getElementById('mentorSection').style.display = 'block';
                }
            }
        }

        // Set team members (exclude the creator/leader)
        if (project.teamMembers?.length > 1) {
            await loadStudentsForTeam();
            const teamRadio = document.querySelector('input[name="teamChoice"][value="team"]');
            if (teamRadio) {
                teamRadio.checked = true;
                document.getElementById('teamMembersList').style.display = 'block';
            }
            selectedTeamMembers = project.teamMembers
                .filter(m => m.role !== 'leader')
                .map(m => ({
                    id: m.user._id || m.user,
                    name: m.user.name || 'Team Member',
                    usn: m.user.usn || ''
                }));
            updateSelectedTeamMembersDisplay();
            updateTeamSize();
        }

        modal.style.display = 'block';

    } catch (error) {
        console.error('Error loading project for edit:', error);
        showNotification('Error loading project: ' + error.message, 'error');
    }
}

async function showProjectDetails(projectId) {
    try {
        const response = await api.getProject(projectId);
        const project = response.data;

        const startDate = project.timeline?.startDate || project.startDate;
        const expectedEnd = project.timeline?.expectedEndDate || project.expectedEndDate;
        const actualEnd = project.timeline?.actualEndDate || project.actualEndDate;
        const approvalLabel = (project.approvalStatus || 'pending').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

        // Build links array
        const links = [];
        if (project.technicalDetails?.githubUrl) links.push(`<a href="${project.technicalDetails.githubUrl}" target="_blank" class="pd-link github"><i class="fab fa-github"></i> GitHub</a>`);
        if (project.technicalDetails?.liveUrl) links.push(`<a href="${project.technicalDetails.liveUrl}" target="_blank" class="pd-link demo"><i class="fas fa-external-link-alt"></i> Live Demo</a>`);
        if (project.technicalDetails?.driveLink) links.push(`<a href="${project.technicalDetails.driveLink}" target="_blank" class="pd-link drive"><i class="fab fa-google-drive"></i> Drive</a>`);
        if (project.technicalDetails?.youtubeLink) links.push(`<a href="${project.technicalDetails.youtubeLink}" target="_blank" class="pd-link youtube"><i class="fab fa-youtube"></i> YouTube</a>`);
        if (project.technicalDetails?.documentationUrl) links.push(`<a href="${project.technicalDetails.documentationUrl}" target="_blank" class="pd-link docs"><i class="fas fa-book"></i> Docs</a>`);

        // Build file items from outcomes
        const fileItems = (project.outcomes || []).flatMap(o =>
            (o.evidenceFiles || []).map(f =>
                `<a href="${f.fileUrl}" target="_blank" class="pd-link document"><i class="fas fa-file-${getFileIcon(f.fileName)}"></i> ${f.fileName}</a>`
            )
        );

        const modal = document.createElement('div');
        modal.className = 'modal pd-modal';
        modal.innerHTML = `
            <div class="pd-dialog">
                <button class="pd-close" title="Close">&times;</button>

                <!-- Header -->
                <div class="pd-header">
                    <h2 class="pd-title">${project.title}</h2>
                    <div class="pd-badges">
                        <span class="pd-badge type-${project.studentProjectType}">${(project.studentProjectType || 'project').toUpperCase()}</span>
                        <span class="pd-badge status-${project.approvalStatus}">${approvalLabel}</span>
                    </div>
                </div>

                <!-- Body -->
                <div class="pd-body">

                    <!-- Info section -->
                    <div class="pd-section">
                        <h4 class="pd-section-title"><i class="fas fa-info-circle"></i> Project Information</h4>
                        <div class="pd-info-grid">
                            <div class="pd-info-item">
                                <span class="pd-label">Domain</span>
                                <span class="pd-value">${project.domain}</span>
                            </div>
                            <div class="pd-info-item">
                                <span class="pd-label">Status</span>
                                <span class="pd-value">${project.status || 'ongoing'}</span>
                            </div>
                            ${project.abstract ? `
                            <div class="pd-info-item full">
                                <span class="pd-label">Description</span>
                                <p class="pd-value">${project.abstract}</p>
                            </div>` : ''}
                            ${project.technicalDetails?.technologies?.length > 0 ? `
                            <div class="pd-info-item full">
                                <span class="pd-label">Technologies</span>
                                <div class="pd-tags">${project.technicalDetails.technologies.map(t => `<span class="pd-tag">${t}</span>`).join('')}</div>
                            </div>` : ''}
                        </div>
                    </div>

                    <!-- Team -->
                    ${project.teamMembers?.length > 0 ? `
                    <div class="pd-section">
                        <h4 class="pd-section-title"><i class="fas fa-users"></i> Team Members</h4>
                        <div class="pd-team-grid">
                            ${project.teamMembers.map(m => `
                            <div class="pd-team-card ${m.role === 'leader' ? 'leader' : ''}">
                                <div class="pd-team-avatar"><i class="fas fa-user${m.role === 'leader' ? '-shield' : ''}"></i></div>
                                <div class="pd-team-info">
                                    <strong>${m.user.name}</strong>
                                    <span class="pd-team-role">${m.role === 'leader' ? 'Team Leader' : 'Member'}</span>
                                    ${m.user.usn ? `<span class="pd-team-sub">${m.user.usn}</span>` : ''}
                                    <span class="pd-team-sub">${m.user.email}</span>
                                </div>
                            </div>`).join('')}
                        </div>
                    </div>` : ''}

                    <!-- Mentor -->
                    ${project.primaryMentor ? `
                    <div class="pd-section">
                        <h4 class="pd-section-title"><i class="fas fa-chalkboard-teacher"></i> Mentor</h4>
                        <div class="pd-mentor-card">
                            <div class="pd-team-avatar mentor"><i class="fas fa-user-tie"></i></div>
                            <div class="pd-team-info">
                                <strong>${project.primaryMentor.name}</strong>
                                <span class="pd-team-role">${project.primaryMentor.designation?.title || 'Teacher'}</span>
                                <span class="pd-team-sub">${project.primaryMentor.email}</span>
                            </div>
                        </div>
                    </div>` : ''}

                    <!-- Timeline -->
                    <div class="pd-section">
                        <h4 class="pd-section-title"><i class="fas fa-clock"></i> Timeline</h4>
                        <div class="pd-timeline">
                            ${startDate ? `<div class="pd-tl-item"><i class="fas fa-play-circle"></i> <span>Started: ${new Date(startDate).toLocaleDateString()}</span></div>` : ''}
                            ${expectedEnd ? `<div class="pd-tl-item"><i class="fas fa-flag-checkered"></i> <span>Expected: ${new Date(expectedEnd).toLocaleDateString()}</span></div>` : ''}
                            ${actualEnd ? `<div class="pd-tl-item done"><i class="fas fa-check-circle"></i> <span>Completed: ${new Date(actualEnd).toLocaleDateString()}</span></div>` : ''}
                        </div>
                        ${project.progress ? `
                        <div class="pd-progress">
                            <span class="pd-progress-label">Progress: ${project.progress.percentage || 0}%</span>
                            <div class="pd-progress-bar"><div class="pd-progress-fill" style="width:${project.progress.percentage || 0}%"></div></div>
                        </div>` : ''}
                    </div>

                    <!-- Budget -->
                    ${project.budget && project.budget.totalRequested > 0 ? `
                    <div class="pd-section">
                        <h4 class="pd-section-title"><i class="fas fa-wallet"></i> Budget</h4>
                        <div class="pd-budget-grid">
                            <div class="pd-budget-card">
                                <span class="pd-budget-amount">&#8377;${project.budget.totalRequested.toLocaleString()}</span>
                                <span class="pd-budget-label">Requested</span>
                            </div>
                            <div class="pd-budget-card">
                                <span class="pd-budget-amount">&#8377;${project.budget.totalApproved.toLocaleString()}</span>
                                <span class="pd-budget-label">Approved</span>
                            </div>
                            <div class="pd-budget-card">
                                <span class="pd-badge status-${project.budget.totalApproved > 0 ? 'approved' : 'pending-approval'}">${project.budget.totalApproved > 0 ? 'Approved' : 'Pending'}</span>
                                <span class="pd-budget-label">Status</span>
                            </div>
                        </div>
                    </div>` : ''}

                    <!-- Links & Files -->
                    ${links.length > 0 || fileItems.length > 0 ? `
                    <div class="pd-section">
                        <h4 class="pd-section-title"><i class="fas fa-link"></i> Links & Files</h4>
                        <div class="pd-links">${[...links, ...fileItems].join('')}</div>
                    </div>` : ''}
                </div>

                <!-- Footer -->
                <div class="pd-footer">
                    <span class="pd-meta">Created ${new Date(project.createdAt).toLocaleDateString()}</span>
                    <button class="btn btn-primary pd-close-btn">Close</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        modal.style.display = 'block';

        // Close handlers
        const closeModal = () => modal.remove();
        modal.querySelector('.pd-close').addEventListener('click', closeModal);
        modal.querySelector('.pd-close-btn').addEventListener('click', closeModal);
        modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

    } catch (error) {
        console.error('Error loading project details:', error);
        showNotification('Error loading project details: ' + error.message, 'error');
    }
}

function getFileIcon(fileName) {
    const extension = fileName.split('.').pop().toLowerCase();
    
    const iconMap = {
        // Documents
        'pdf': 'pdf',
        'doc': 'word',
        'docx': 'word',
        'ppt': 'powerpoint',
        'pptx': 'powerpoint',
        
        // Images
        'jpg': 'image',
        'jpeg': 'image',
        'png': 'image',
        'gif': 'image',
        
        // Videos
        'mp4': 'video',
        'avi': 'video',
        'mov': 'video',
        
        // Archives
        'zip': 'archive',
        'rar': 'archive',
        
        // Code
        'html': 'code',
        'css': 'code',
        'js': 'code',
        'py': 'code',
        'java': 'code'
    };
    
    return iconMap[extension] || 'alt';
}

// Event participation functions - loads ALL events student participated in
async function loadMyEventParticipations() {
    try {
        // For now, only load external event participations since college event system isn't ready
        const externalEventsResponse = await api.getEventParticipations();
        const externalEvents = externalEventsResponse.data || [];
        
        // Placeholder for college events until teacher system is ready
        const collegeEvents = [];
        
        // Combine and format all events
        const allEvents = [
            // External events (hackathons, conferences, etc.)
            ...externalEvents.map(event => ({
                ...event,
                eventSource: 'external',
                displayTitle: event.eventName,
                displayType: `External ${event.eventType.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}`,
                displayDate: new Date(event.startDate).toLocaleDateString() + (event.endDate ? ` - ${new Date(event.endDate).toLocaleDateString()}` : ''),
                displayLocation: event.location?.venue || 'Online',
                displayOrganizer: event.organizer?.name || 'Unknown',
                hasApprovalStatus: true
            })),
            // College events (where student is participant)
            ...collegeEvents.map(event => ({
                ...event,
                eventSource: 'college',
                displayTitle: event.title,
                displayType: `College ${event.eventType?.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Event'}`,
                displayDate: new Date(event.startDate).toLocaleDateString() + (event.endDate ? ` - ${new Date(event.endDate).toLocaleDateString()}` : ''),
                displayLocation: event.venue || event.location || 'TBD',
                displayOrganizer: event.organizerType?.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'College',
                hasApprovalStatus: false, // College events don't need approval status for participants
                participationStatus: event.participationStatus || 'registered' // registered, attended, completed, etc.
            }))
        ];
        
        // Sort by date (newest first)
        allEvents.sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
        
        if (allEvents.length === 0) {
            document.getElementById('myEventsList').innerHTML = `
                <div class="empty-state">
                    <h4>No Event Participations Yet</h4>
                    <p>Submit your external event participations to track your achievements!</p>
                    <p><strong>What you can add:</strong></p>
                    <ul>
                        <li>Hackathons you participated in</li>
                        <li>Coding competitions</li>
                        <li>Conferences and workshops attended</li>
                        <li>Webinars and online events</li>
                    </ul>
                    <p><small><strong>Note:</strong> All submissions require teacher approval to verify authenticity.</small></p>
                </div>
            `;
            return;
        }
        
        document.getElementById('myEventsList').innerHTML = allEvents.map(event => {
            const statusLabel = event.hasApprovalStatus
                ? (event.status || 'pending').charAt(0).toUpperCase() + (event.status || 'pending').slice(1)
                : (event.participationStatus || 'registered').charAt(0).toUpperCase() + (event.participationStatus || 'registered').slice(1);
            const statusClass = event.hasApprovalStatus ? event.status : event.participationStatus;
            const achievementLabel = event.outcome?.achievement ? event.outcome.achievement.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : '';
            const canDelete = event.eventSource === 'external' && (event.status === 'pending' || event.status === 'rejected');
            const descTrunc = event.description ? (event.description.length > 130 ? event.description.substring(0, 130) + '...' : event.description) : '';

            return `
            <div class="se-card">
                <div class="se-card-top">
                    <span class="se-badge se-src-${event.eventSource}">${event.eventSource === 'external' ? 'External' : 'College'}</span>
                    <span class="se-badge se-status-${statusClass}">${statusLabel}</span>
                </div>

                <h4 class="se-card-title">${event.displayTitle}</h4>

                <div class="se-card-grid">
                    <div class="se-field"><i class="fas fa-tag"></i> ${event.displayType}</div>
                    <div class="se-field"><i class="fas fa-calendar-alt"></i> ${event.displayDate}</div>
                    <div class="se-field"><i class="fas fa-map-marker-alt"></i> ${event.displayLocation}</div>
                    <div class="se-field"><i class="fas fa-building"></i> ${event.displayOrganizer}</div>
                    ${event.durationDays ? `<div class="se-field"><i class="fas fa-hourglass-half"></i> ${event.durationDays} day(s)</div>` : ''}
                    ${event.participationType ? `<div class="se-field"><i class="fas fa-user${event.participationType === 'team' ? 's' : ''}"></i> ${event.participationType === 'team' ? 'Team' : 'Individual'}</div>` : ''}
                </div>

                ${achievementLabel ? `
                <div class="se-achievement">
                    <i class="fas fa-trophy"></i> ${achievementLabel}${event.outcome?.rank ? ` — Rank #${event.outcome.rank}` : ''}
                </div>` : ''}

                ${descTrunc ? `<p class="se-desc">${descTrunc}</p>` : ''}

                ${event.rejectionReason && event.status === 'rejected' ? `
                <div class="se-rejection"><i class="fas fa-exclamation-circle"></i> ${event.rejectionReason}</div>` : ''}

                ${canDelete || event.eventSource === 'external' ? `
                <div class="se-actions">
                    ${canDelete ? `<button data-event-id="${event._id}" class="btn btn-edit event-participation-edit"><i class="fas fa-edit"></i> Edit</button>` : ''}
                    ${canDelete ? `<button data-event-id="${event._id}" class="btn btn-delete event-participation-delete"><i class="fas fa-trash"></i> Delete</button>` : ''}
                </div>` : ''}
            </div>`;
        }).join('');

        // Event listeners
        document.querySelectorAll('.event-participation-edit').forEach(btn => {
            btn.addEventListener('click', function() { editEventParticipation(this.dataset.eventId); });
        });
        document.querySelectorAll('.event-participation-delete').forEach(btn => {
            btn.addEventListener('click', function() { deleteEventParticipation(this.dataset.eventId); });
        });
        
    } catch (error) {
        console.error('Error loading event participations:', error);
        document.getElementById('myEventsList').innerHTML = '<p>Error loading events.</p>';
    }
}

async function deleteEventParticipation(id) {
    if (confirm('Are you sure you want to delete this event participation?')) {
        try {
            await api.request(`/event-participations/${id}`, { method: 'DELETE' });
            loadMyEventParticipations();
            showNotification('Event participation deleted successfully!', 'success');
        } catch (error) {
            console.error('Error deleting event participation:', error);
            showNotification('Error deleting event participation: ' + error.message, 'error');
        }
    }
}

let editingEventParticipationId = null;

async function editEventParticipation(id) {
    try {
        const response = await api.request(`/event-participations/${id}`);
        const ep = response.data;

        editingEventParticipationId = id;

        const modal = document.getElementById('addEventModal');
        modal.querySelector('h3').textContent = 'Edit Event Participation';
        modal.querySelector('.form-actions .btn-primary').textContent = 'Update Participation';

        // Fill fields
        document.getElementById('eventName').value = ep.eventName || '';
        document.getElementById('eventType').value = ep.eventType || '';
        document.getElementById('organizerName').value = ep.organizer?.name || '';
        document.getElementById('participationType').value = ep.participationType || '';
        document.getElementById('eventStartDate').value = ep.startDate ? ep.startDate.substring(0, 10) : '';
        document.getElementById('eventEndDate').value = ep.endDate ? ep.endDate.substring(0, 10) : '';
        document.getElementById('durationDays').value = ep.durationDays || 1;
        document.getElementById('eventLocation').value = ep.location?.venue || '';
        document.getElementById('eventDescription').value = ep.description || '';
        document.getElementById('eventAchievement').value = ep.outcome?.achievement || '';
        document.getElementById('eventRank').value = ep.outcome?.rank || '';

        // Show team section if team
        if (ep.participationType === 'team') {
            document.getElementById('teamDetailsSection').style.display = 'block';
            document.getElementById('teamName').value = ep.teamDetails?.teamName || '';
            document.getElementById('teamSize').value = ep.teamDetails?.teamSize || '';
            document.getElementById('teamRole').value = ep.teamDetails?.teamRole || '';
        }

        modal.style.display = 'block';
    } catch (error) {
        console.error('Error loading event participation:', error);
        showNotification('Error loading event: ' + error.message, 'error');
    }
}

function registerForEvent(eventId) {
    UI.toast('Event registration functionality will be implemented when teacher system is ready!', 'info');
}

function viewCollegeEventDetails(eventId) {
    UI.toast('View college event details functionality will be implemented when teacher system is ready!', 'info');
    // TODO: Implement when teacher/event management is ready
}

function showNotification(message, type = 'info') {
    if (window.UI && window.UI.toast) return UI.toast(message, type);
    const n = document.createElement('div');
    n.textContent = message;
    n.style.cssText = 'position:fixed;top:20px;right:20px;padding:1rem;background:#333;color:#fff;border-radius:8px;z-index:99999';
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 3000);
}