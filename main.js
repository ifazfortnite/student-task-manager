
const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
const childWindows = new Map();

const dataDir = path.join(app.getPath('userData'), 'data');
const dataFile = path.join(dataDir, 'tasks.json');

function loadTasks() {
    try {
        if (!fs.existsSync(dataFile)) {
            fs.mkdirSync(dataDir, { recursive: true });
            fs.writeFileSync(dataFile, '[]');
        }

        return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    } catch (error) {
        console.error('Error loading tasks:', error);
        return [];
    }
}

function saveTasks(tasks) {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify(tasks, null, 2));
}

function refreshDashboard() {
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('tasks-updated');
    }
}

function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1100,
        height: 750,
        minWidth: 800,
        minHeight: 600,
        title: 'Student Task Manager',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'renderer/index.html'));

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

function createChildWindow(type, taskId = null) {
    const key = type === 'add' ? 'add' : `${type}-${taskId}`;

    if (childWindows.has(key)) {
        const existingWindow = childWindows.get(key);

        if (!existingWindow.isDestroyed()) {
            existingWindow.focus();
            return;
        }
    }

    const windowOptions = {
        width: type === 'details' ? 600 : 650,
        height: type === 'details' ? 600 : 700,
        parent: mainWindow || undefined,
        modal: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
        }
    };

    const childWindow = new BrowserWindow(windowOptions);

    childWindows.set(key, childWindow);

    const filePath = path.join(
        __dirname,
        'renderer',
        'windows',
        `${type}.html`
    );

    const options = taskId ? { query: { id: taskId } } : {};

    childWindow.loadFile(filePath, options);

    childWindow.on('closed', () => {
        childWindows.delete(key);
    });
}

// Application menu
function createMenu() {
    const menu = Menu.buildFromTemplate([
        {
            label: 'File',
            submenu: [
                {
                    label: 'Add Task',
                    click: () => createChildWindow('add')
                },
                { type: 'separator' },
                { role: 'quit' }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'toggleDevTools' }
            ]
        }
    ]);

    Menu.setApplicationMenu(menu);
}

// IPC HANDLERS

ipcMain.handle('get-tasks', () => {
    return loadTasks();
});

ipcMain.handle('add-task', (event, task) => {
    if (!task || !task.title?.trim() || !task.dueDate) {
        throw new Error('Title and due date are required.');
    }

    const tasks = loadTasks();

    const newTask = {
        id: Date.now().toString(),
        title: task.title.trim(),
        description: task.description || '',
        category: task.category || '',
        dueDate: task.dueDate,
        priority: task.priority || 'Medium',
        status: 'Pending',
        createdAt: new Date().toISOString()
    };

    tasks.push(newTask);
    saveTasks(tasks);
    refreshDashboard();

    return newTask;
});

ipcMain.handle('get-task', (event, id) => {
    return loadTasks().find(task => task.id === id) || null;
});

ipcMain.handle('update-task', (event, id, updatedTask) => {
    const tasks = loadTasks();
    const index = tasks.findIndex(task => task.id === id);

    if (index === -1) {
        throw new Error('Task not found.');
    }

    if (!updatedTask || !updatedTask.title?.trim() || !updatedTask.dueDate) {
        throw new Error('Title and due date are required.');
    }

    tasks[index] = {
        ...tasks[index],
        ...updatedTask,
        id,
        title: updatedTask.title.trim()
    };

    saveTasks(tasks);
    refreshDashboard();

    return tasks[index];
});

ipcMain.handle('complete-task', (event, id) => {
    const tasks = loadTasks();
    const task = tasks.find(task => task.id === id);

    if (!task) {
        throw new Error('Task not found.');
    }

    task.status = 'Completed';

    saveTasks(tasks);
    refreshDashboard();

    return task;
});

ipcMain.handle('delete-task', (event, id) => {
    const tasks = loadTasks();
    const updatedTasks = tasks.filter(task => task.id !== id);

    if (tasks.length === updatedTasks.length) {
        throw new Error('Task not found.');
    }

    saveTasks(updatedTasks);
    refreshDashboard();

    return true;
});

// Window management IPC

ipcMain.handle('open-add-window', () => {
    createChildWindow('add');
});

ipcMain.handle('open-edit-window', (event, id) => {
    createChildWindow('edit', id);
});

ipcMain.handle('open-details-window', (event, id) => {
    createChildWindow('details', id);
});

// Application lifecycle

app.whenReady().then(() => {
    createMenu();
    createMainWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createMainWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
