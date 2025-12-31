const { contextBridge, ipcRenderer } = require('electron')

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    // Platform info
    platform: process.platform,
    isElectron: true,

    // Menu event listeners
    onNewProject: (callback) => ipcRenderer.on('menu-new-project', callback),
    onOpenProject: (callback) => ipcRenderer.on('menu-open-project', callback),
    onSave: (callback) => ipcRenderer.on('menu-save', callback),
    onExport: (callback) => ipcRenderer.on('menu-export', callback),
    onShortcuts: (callback) => ipcRenderer.on('menu-shortcuts', callback),

    // File system operations (for future use)
    // Note: Implement these when adding local file saving
    // saveFile: (data) => ipcRenderer.invoke('save-file', data),
    // openFile: () => ipcRenderer.invoke('open-file'),

    // Remove event listeners
    removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),
})

// Notify that we're in Electron
window.addEventListener('DOMContentLoaded', () => {
    console.log('Running in Electron')
})
