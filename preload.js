
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('taskAPI', {
    getTasks: () => ipcRenderer.invoke('get-tasks'),
    addTask: (task) => ipcRenderer.invoke('add-task', task),
    getTask: (id) => ipcRenderer.invoke('get-task', id),
    updateTask: (id, task) => ipcRenderer.invoke('update-task', id, task),
    completeTask: (id) => ipcRenderer.invoke('complete-task', id),
    deleteTask: (id) => ipcRenderer.invoke('delete-task', id),

    openAddWindow: () => ipcRenderer.invoke('open-add-window'),
    openEditWindow: (id) => ipcRenderer.invoke('open-edit-window', id),
    openDetailsWindow: (id) => ipcRenderer.invoke('open-details-window', id),

    onTasksUpdated: (callback) => {
        ipcRenderer.on('tasks-updated', callback);
    }
});
