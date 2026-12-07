
const taskList = document.getElementById('taskList');

const totalTasks = document.getElementById('totalTasks');
const pendingTasks = document.getElementById('pendingTasks');
const completedTasks = document.getElementById('completedTasks');

const addTaskBtn = document.getElementById('addTaskBtn');

const allTasksBtn = document.getElementById('allTasksBtn');
const pendingBtn = document.getElementById('pendingBtn');
const completedBtn = document.getElementById('completedBtn');

const sortTasks = document.getElementById('sortTasks');

let tasks = [];
let currentFilter = 'All';

// Load tasks from main process
async function loadTasks() {
    try {
        tasks = await window.taskAPI.getTasks();
        updateDashboard();
    } catch (error) {
        console.error('Error loading tasks:', error);
        taskList.innerHTML = '<div class="empty-state"><h3>Unable to load tasks</h3></div>';
    }
}

// Update dashboard
function updateDashboard() {
    totalTasks.textContent = tasks.length;

    pendingTasks.textContent =
        tasks.filter(task => task.status === 'Pending').length;

    completedTasks.textContent =
        tasks.filter(task => task.status === 'Completed').length;

    displayTasks();
}

// Filter tasks
function filterTasks() {
    if (currentFilter === 'All') {
        return [...tasks];
    }

    return tasks.filter(task => task.status === currentFilter);
}

// Display tasks
function displayTasks() {
    let filteredTasks = filterTasks();

    const sortValue = sortTasks.value;

    if (sortValue === 'newest') {
        filteredTasks.sort((a, b) => b.id.localeCompare(a.id));
    } else if (sortValue === 'oldest') {
        filteredTasks.sort((a, b) => a.id.localeCompare(b.id));
    } else if (sortValue === 'dueDate') {
        filteredTasks.sort((a, b) =>
            new Date(a.dueDate) - new Date(b.dueDate)
        );
    }

    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <h3>No tasks found</h3>
                <p>There are no tasks in this section.</p>
            </div>
        `;
        return;
    }

    taskList.innerHTML = filteredTasks.map(task => `
        <div class="task-row">

            <div>
                <div class="task-title">${escapeHTML(task.title)}</div>
                <div class="task-description">
                    ${escapeHTML(task.description || '')}
                </div>
            </div>

            <div>${escapeHTML(task.category || 'General')}</div>

            <div>${formatDate(task.dueDate)}</div>

            <div>
                <span class="priority ${task.priority}">
                    ${escapeHTML(task.priority)}
                </span>
            </div>

            <div>
                <span class="status ${task.status}">
                    ${escapeHTML(task.status)}
                </span>
            </div>

            <div class="action-buttons">

                <button class="view-btn"
                    data-action="view" data-id="${task.id}">
                    View
                </button>

                <button class="edit-btn"
                    data-action="edit" data-id="${task.id}">
                    Edit
                </button>

                ${task.status === 'Pending' ? `
                    <button class="complete-btn"
                        data-action="complete" data-id="${task.id}">
                        Done
                    </button>
                ` : ''}

                <button class="delete-btn"
                    data-action="delete" data-id="${task.id}">
                    Delete
                </button>

            </div>

        </div>
    `).join('');
}

// Format date
function formatDate(date) {
    return new Date(date + 'T00:00:00').toLocaleDateString();
}

// Escape HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

// Add task window
addTaskBtn.addEventListener('click', () => {
    window.taskAPI.openAddWindow();
});

// Filter buttons
function setFilter(filter) {
    currentFilter = filter;

    document.querySelectorAll('.nav-item').forEach(button => {
        button.classList.remove('active');
    });

    if (filter === 'All') {
        allTasksBtn.classList.add('active');
    } else if (filter === 'Pending') {
        pendingBtn.classList.add('active');
    } else {
        completedBtn.classList.add('active');
    }

    displayTasks();
}

allTasksBtn.addEventListener('click', () => setFilter('All'));

pendingBtn.addEventListener('click', () => setFilter('Pending'));

completedBtn.addEventListener('click', () => setFilter('Completed'));

// Sorting
sortTasks.addEventListener('change', displayTasks);

// Task actions
taskList.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    try {
        if (action === 'view') {
            await window.taskAPI.openDetailsWindow(id);
        }

        if (action === 'edit') {
            await window.taskAPI.openEditWindow(id);
        }

        if (action === 'complete') {
            await window.taskAPI.completeTask(id);
            await loadTasks();
        }

        if (action === 'delete') {
            const confirmed = confirm(
                'Are you sure you want to delete this task?'
            );

            if (confirmed) {
                await window.taskAPI.deleteTask(id);
                await loadTasks();
            }
        }
    } catch (error) {
        alert(error.message || 'Something went wrong.');
    }
});

// Listen for changes from other windows
window.taskAPI.onTasksUpdated(() => {
    loadTasks();
});

// Initial load
loadTasks();
