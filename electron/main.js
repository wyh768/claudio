const { app, BrowserWindow } = require('electron')
const path = require('path')
const http = require('http')

let mainWindow = null

function checkServerReady(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}/api/health`, (res) => {
      resolve(res.statusCode === 200)
    })
    req.on('error', () => resolve(false))
    req.setTimeout(2000, () => { req.destroy(); resolve(false) })
  })
}

async function loadApp(win) {
  const maxRetries = 30
  let retries = 0

  const tryLoad = async () => {
    const ready = await checkServerReady(3000)
    if (ready) {
      win.loadURL('http://localhost:3000')
    } else {
      retries++
      if (retries < maxRetries) {
        setTimeout(tryLoad, 1000)
      } else {
        win.loadURL(`data:text/html,<h2 style='color:white;background:black;padding:20px'>Server not found. Please run launch.bat first.</h2>`)
      }
    }
  }

  tryLoad()
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 800,
    minWidth: 360,
    minHeight: 600,
    title: 'Claudio',
    icon: path.join(__dirname, 'frontend', 'public', 'icon-192.png'),
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  // Wait for server to be ready, then load the app
  loadApp(mainWindow)

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
